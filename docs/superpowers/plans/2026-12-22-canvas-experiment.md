# Canvas v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a small, fast design canvas as a full-page experiment at `/experiments/canvas`.

**Architecture:** Pure modules (geometry, snapping, history, store) hold all the logic and are tested in Node. A view draws the store into the DOM once per frame, and input modules turn pointer and key events into store actions. One Astro demo file wires them together.

**Tech Stack:** Astro 5, TypeScript, DOM, `node --test` (Node 24 runs TypeScript directly), headless Chrome over its debugging protocol.

**Spec:** `docs/superpowers/specs/2026-12-22-canvas-experiment-design.md`

## Global Constraints

- No new packages, including dev packages.
- Relative imports in `src/experiments/canvas/` end in `.ts`, and only erasable TypeScript is used (no enums, no parameter properties), so Node can run the files.
- Zoom 0.1 to 8. Snap 6 screen px. Minimum size 8 units. History 100 steps. Key-repeat grouping 500 ms. Frame budget 8.3 ms.
- WCAG 2.1 AA; `prefers-reduced-motion` respected; no page overflow at 320px.
- White and slate only; teal only on the 1px snap line; no shadows (`DESIGN.md`).
- Work on `feat/canvas`, branched from `main`, in its own worktree: the `case-study` branch has uncommitted work. Move the spec and this plan there.
- Commits are local, made under Carlos's personal git identity (`.cursor/rules/personal-github-identity.mdc`), once Carlos has approved this plan. Never push or merge without his say-so.

## Review Focus

1. The system interrupts a drag (`pointercancel`, window loses focus): objects return to where they started, and nothing stays stuck to the pointer. *(Task 4)*
2. The window is resized or the phone rotated, then something is dragged: it still follows the pointer exactly. *(Task 4)*
3. Undo is pressed in the middle of a drag: the drag is cancelled first, and history isn't corrupted. *(Task 4)*
4. The active object is deleted: keyboard focus stays on the canvas, and N still works. *(Task 5)*
5. Firefox reports wheel movement in lines, not pixels: panning isn't 16 times too slow. *(Task 2)*

## Files

| File in `src/experiments/canvas/` | Responsibility |
| --- | --- |
| `settings.ts` | Every tunable number |
| `geometry.ts` | Types, camera and rectangle maths |
| `snap.ts` | Snap targets and matches |
| `store.ts` | Objects, selection, camera, undo |
| `scene.ts` | The chair, and the 500 extra objects |
| `view.ts` | Draws the store into the DOM |
| `frame-meter.ts` | Measures work per frame |
| `pointer.ts`, `keyboard.ts` | Input to store actions |
| `main.ts` | Wires everything, returns a cleanup function |

Also `src/experiments/demos/canvas.astro`, `src/content/experiments/canvas.md`, `public/images/canvas.webp`, tests in `tests/canvas/`, and a `test` script in `package.json`.

---

### Task 1: Geometry and snapping

**Files:** Create `settings.ts`, `geometry.ts`, `snap.ts`, `tests/canvas/geometry.test.ts`, `tests/canvas/snap.test.ts`. Modify `package.json`: `"test": "node --test 'tests/**/*.test.ts'"`.

**Interfaces (produces):**
```ts
// settings.ts
export const SETTINGS: { minZoom: 0.1; maxZoom: 8; snapPx: 6; minSize: 8; historyLimit: 100;
  groupMs: 500; wheelZoomSpeed: number; handlePx: number; touchHandlePx: number; panStepPx: 40 };
// geometry.ts
export type Point = { x: number; y: number };
export type Rect = { x: number; y: number; w: number; h: number };
export type Camera = { x: number; y: number; zoom: number };
export type Handle = 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw';
export function screenToWorld(p: Point, c: Camera): Point;
export function worldToScreen(p: Point, c: Camera): Point;
export function zoomAt(c: Camera, screen: Point, zoom: number): Camera; // clamps zoom
export function fitRect(r: Rect, view: { w: number; h: number }, padding: number): Camera;
export function unionRects(rs: readonly Rect[]): Rect | null;
export function intersects(a: Rect, b: Rect): boolean;
export function rectFromPoints(a: Point, b: Point): Rect;
export function resizeRect(r: Rect, h: Handle, dx: number, dy: number): Rect;
// snap.ts
export type SnapTargets = { xs: readonly number[]; ys: readonly number[] }; // sorted
export type SnapResult = { dx: number; dy: number; guideX: number | null; guideY: number | null };
export function buildTargets(rects: readonly Rect[]): SnapTargets;
export function snapMove(r: Rect, t: SnapTargets, distance: number): SnapResult;
export function snapResize(r: Rect, h: Handle, t: SnapTargets, distance: number): SnapResult;
```

- [ ] **Step 1: Write failing tests**
```ts
test('zoomAt keeps the point under the pointer still', () => {
  const cam = { x: 30, y: -20, zoom: 1.5 }, p = { x: 400, y: 250 };
  const a = screenToWorld(p, cam), b = screenToWorld(p, zoomAt(cam, p, 3));
  assert.ok(Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9);
});
test('zoom is clamped', () => {
  assert.equal(zoomAt({ x: 0, y: 0, zoom: 1 }, { x: 0, y: 0 }, 99).zoom, 8);
  assert.equal(zoomAt({ x: 0, y: 0, zoom: 1 }, { x: 0, y: 0 }, 0).zoom, 0.1);
});
test('resizing past the minimum keeps the opposite edge fixed', () =>
  assert.deepEqual(resizeRect({ x: 10, y: 10, w: 50, h: 50 }, 'w', 100, 0), { x: 52, y: 10, w: 8, h: 50 }));
test('a box drawn backwards is still a valid box', () =>
  assert.deepEqual(rectFromPoints({ x: 9, y: 8 }, { x: 1, y: 2 }), { x: 1, y: 2, w: 8, h: 6 }));
test('snaps to the nearest edge or centre in range', () => {
  const t = buildTargets([{ x: 100, y: 0, w: 40, h: 40 }]); // xs: 100, 120, 140
  assert.deepEqual(snapMove({ x: 96, y: 500, w: 200, h: 10 }, t, 6), { dx: 4, dy: 0, guideX: 100, guideY: null });
  assert.equal(snapMove({ x: 80, y: 500, w: 10, h: 10 }, t, 6).guideX, null);
});
test('resizing snaps only the edge being dragged', () => {
  const t = buildTargets([{ x: 100, y: 0, w: 40, h: 40 }]);
  assert.equal(snapResize({ x: 98, y: 500, w: 30, h: 10 }, 'e', t, 6).guideX, null);
});
```
- [ ] **Step 2:** Run `npm test`. Expected: FAIL, modules not found.
- [ ] **Step 3:** Implement the three files. Find snap targets by binary search. When two matches are equally close, the lower coordinate wins.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(canvas): add geometry and snapping`.

### Task 2: Store, undo and scene

**Files:** Create `store.ts`, `scene.ts`, `tests/canvas/store.test.ts`. Modify `geometry.ts` for `wheelPixels`.

**Interfaces (consumes):** Task 1. **(Produces):**
```ts
export type CanvasObject = Readonly<Rect & { id: string; label: string }>;
export type State = Readonly<{ objects: readonly CanvasObject[]; selection: ReadonlySet<string>;
  activeId: string | null; camera: Camera; guides: { x: number | null; y: number | null }; box: Rect | null }>;
export type Store = {
  get(): State;
  subscribe(fn: () => void): () => void;
  setCamera(c: Camera): void;
  select(ids: Iterable<string>, activeId?: string | null): void;
  setOverlay(o: Partial<Pick<State, 'guides' | 'box'>>): void;
  begin(): void;                                   // start a gesture
  update(rects: ReadonlyMap<string, Rect>): void;  // live change, not in history
  end(): void;                                     // one history step, if anything changed
  cancel(): void;                                  // restore the state at begin()
  edit(change: (o: readonly CanvasObject[]) => readonly CanvasObject[], groupKey?: string, now?: number): void;
  undo(): boolean; redo(): boolean; canUndo(): boolean; canRedo(): boolean; gestureActive(): boolean;
};
export function createStore(objects: readonly CanvasObject[]): Store;
// scene.ts
export const CHAIR: readonly CanvasObject[];       // the spec's ten parts, in its order
export function extraObjects(count: number): CanvasObject[]; // same result every time, ids `extra-0`…
// geometry.ts
export function wheelPixels(delta: number, mode: 0 | 1 | 2, pageHeight: number): number;
```
History stores the `objects` array and selection before and after each step. Unchanged objects keep the same reference: the view depends on it.

- [ ] **Step 1: Write failing tests**, each using `createStore(CHAIR)`:
  - `a long drag is one undo step`: `begin`, 50 `update`s, `end`, `undo` gives objects deep-equal to `CHAIR`, and `canUndo()` is `false`.
  - `a gesture that changes nothing adds no step`: `begin`, `end`, `canUndo()` is `false`.
  - `cancel restores the start`: `get().objects === CHAIR` after `begin`, `update`, `cancel`.
  - `undo during a gesture cancels it first`: after `begin`, `update`, `undo()`, objects deep-equal `CHAIR`, and `gestureActive()` is `false`.
  - `quick nudges group, slow ones don't`: edits with key `nudge` at `now` 0, 400 and 1000 give two undo steps.
  - `undoing a delete restores order and selection`.
  - `a new edit clears redo`.
  - `history keeps 100 steps`: after 120 edits, `undo()` returns `true` exactly 100 times.
  - `untouched objects keep their reference` after moving only `seat`.
  - `wheelPixels(3, 1, 800) === 48` (line mode is 16px a line) and `wheelPixels(1, 2, 800) === 800`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement. Part ids are the kebab-case labels, such as `left-post`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(canvas): add store, undo and chair scene`.

### Task 3: Drawing, and the speed decision

**Files:** Create `view.ts`, `frame-meter.ts`, `main.ts`, `demos/canvas.astro`, `src/content/experiments/canvas.md`, `public/images/canvas.webp` (640 × 360), `tests/canvas/browser.mjs`.

**Interfaces (produces):**
```ts
export function createView(stage: HTMLElement, store: Store): { size(): { w: number; h: number }; toLocal(e: { clientX: number; clientY: number }): Point; destroy(): void };
export function createFrameMeter(onReading: (p95ms: number) => void): { frame(): void; destroy(): void };
export function mountCanvas(root: HTMLElement): () => void;
```
- `view.ts` creates `[data-layer]` for objects and `[data-overlay]` for outlines, handles and guides. It keeps an id-to-element map and compares object references to find changes.
- The stage position is cached, and refreshed by `ResizeObserver`, window `resize` and `scroll`. It is never read during a gesture.
- `frame()` is called at the start of a drawn frame and stops timing in a `MessageChannel` message, so style, layout and paint are included. It reports the 95th percentile of the last 60 drawn frames.
- The demo has a visually hidden `<h1>Canvas</h1>`, fills the width of `.experiment-detail__stage`, and has a `<noscript>` message.
- `canvas.md`: title `Canvas`, category `develop`, display `full-page`, thumbnail `/images/canvas.webp`. It stays `published: true` on the branch, because unpublished entries have no page to test.
- `browser.mjs` starts headless Chrome with a temporary profile, tests `astro preview`, prints one line per check, exits 1 on failure, and always closes what it started. It should finish in about a minute.

- [ ] **Step 1: Write failing browser checks:** `ten objects drawn`, `chair fits the view at 1440, 390 and 320 wide`, `no page overflow`, `no console errors`.
- [ ] **Step 2:** Run `npm run build && node tests/canvas/browser.mjs`. Expected: FAIL, page missing.
- [ ] **Step 3:** Implement drawing, with wheel panning and zoom as the only input.
- [ ] **Step 4:** Run the checks again. Expected: PASS.
- [ ] **Step 5: Measure.** Add 500 objects. Record a Chrome trace of 5 seconds of panning, and of 5 seconds moving one object with `begin`/`update`. Run each three times and report the 95th percentile of main-thread work per frame, with the machine and browser.
- [ ] **Step 6: STOP and show Carlos.** Under 8.3 ms: continue. Over: name the slowest part, try fixing it, then choose an approach with him. Don't start Task 4 without his answer.
- [ ] **Step 7:** Commit `feat(canvas): draw the scene and measure frame work`.

### Task 4: Pointer and touch

**Files:** Create `pointer.ts`. Modify `main.ts`, `view.ts`, `browser.mjs`.

**Interfaces (produces):** `export function attachPointer(stage: HTMLElement, store: Store, view: ReturnType<typeof createView>): () => void;`

- Use Pointer Events with `setPointerCapture`, and `touch-action: none` on the stage. A drag starts after 3px of movement (8px for touch).
- Handles show only for a single selected object. Their touch target is at least 24px.
- Snap targets are built once, at the start of a gesture, from unselected objects.
- Safari reports a trackpad pinch through `gesturestart` and `gesturechange`; other browsers send `wheel` with `ctrlKey`.

- [ ] **Step 1: Write failing browser checks**, using real input events:
  - `drag at 200% zoom moves the seat by half the screen distance`
  - `shift-click adds and removes`
  - `box selects what it touches`
  - `corner handle resizes, never below 8 units`
  - `snap line appears within 6px, and not with Alt held`
  - `pinch keeps its midpoint still, within 1px`
  - `pointercancel and window blur put the object back`
  - `Escape during a drag puts the object back`
  - `after resizing the window, a dragged object stays under the pointer, within 1px`
  - `Ctrl+Z during a drag cancels it and adds no history step`
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement. Handle Escape and undo during a drag here; Task 5 owns every other key.
- [ ] **Step 4:** Run `npm test` and the browser checks. Expected: PASS.
- [ ] **Step 5:** Commit `feat(canvas): add pointer, touch and snapping`.

### Task 5: Keyboard, announcements and controls

**Files:** Create `keyboard.ts`, `tests/canvas/keyboard.test.ts`. Modify `main.ts`, `canvas.astro`, `browser.mjs`.

**Interfaces (produces):**
```ts
export type Command = { type: 'cycle'; step: 1 | -1; add: boolean } | { type: 'arrow'; dx: number; dy: number; resize: boolean }
  | { type: 'delete' | 'selectAll' | 'undo' | 'redo' | 'zoomIn' | 'zoomOut' | 'zoomReset' | 'fit' | 'clear' };
export function commandFor(e: Pick<KeyboardEvent, 'key' | 'shiftKey' | 'altKey' | 'ctrlKey' | 'metaKey'>): Command | null;
export function attachKeyboard(stage: HTMLElement, store: Store, view: ReturnType<typeof createView>, announce: (text: string) => void): () => void;
```
- The stage has `tabindex="0"`, `role="application"`, the label "Design canvas", and a description pointing to Help. `aria-activedescendant` follows `activeId`; each object is `role="img"` with its label.
- Call `preventDefault` only when `commandFor` returns a command.
- Announcement copy: `Seat selected`, `3 objects selected`, `Seat, x 12, y 220`, `Seat, 264 by 28`, `Seat deleted`, `Undone`, `Redone`, `Nothing to undo`. Movement is announced 500 ms after the last key press.

- [ ] **Step 1: Write failing tests.** In Node: every key in the spec's table maps to its command; `Ctrl+N`, `Cmd+R`, `Cmd++` and `Tab` return `null`. In the browser:
  - `Tab enters the canvas once, then leaves it`
  - `N selects the next object and brings it into view`
  - `after deleting the active object, focus is still on the canvas and N selects another`
  - `arrow keys move by 1, and by 10 with Shift`
  - `the live region says "Seat selected"`
  - `Help opens, Escape closes it, and focus returns to its button`
  - `Undo and Redo are disabled when there is nothing to undo or redo, without losing focus` (use `aria-disabled`)
  - `every control is at least 44px on a touch screen, and all fit at 320px`
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement the keyboard, live region, toolbar, status line and Help dialog.
- [ ] **Step 4:** Run everything. Expected: PASS.
- [ ] **Step 5:** Commit `feat(canvas): add keyboard control and toolbar`.

### Task 6: Polish, proof and write-up

**Files:** Modify `settings.ts`, `canvas.astro`, `view.ts`, `canvas.md`, `public/images/canvas.webp`.

- [ ] **Step 1:** Add cursors for each handle and state, a hover outline, and an eased Fit and 100% zoom (150 ms, instant with reduced motion). Add a browser check: `with reduced motion, Fit finishes in one frame`.
- [ ] **Step 2: Feel session with Carlos.** He tunes `snapPx`, `wheelZoomSpeed` and `handlePx`, and decides on the hover outline. Record his reasons; they belong in the write-up.
- [ ] **Step 3:** Repeat the Task 3 measurement on the finished version. Expected: 95th percentile under 8.3 ms with 500 added objects. If it isn't, report it and fix it before going on.
- [ ] **Step 4:** Run `npm test`, the build, the browser checks and a Lighthouse accessibility run (target 100).
- [ ] **Step 5:** Carlos tries it in Safari and Firefox, and on a real phone. Fix what he finds.
- [ ] **Step 6:** Replace the thumbnail with a real capture. Draft the write-up from the recorded measurements and his reasons, for him to correct.
- [ ] **Step 7:** Commit `feat(canvas): polish and document the canvas`. Merging and publishing wait for Carlos.
