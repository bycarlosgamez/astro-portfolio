# Spacing Checker v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a full-page experiment at `/experiments/spacing` where you paste a component, see which padding and gap values are off your scale, drag them into line and copy the CSS changes.

**Architecture:** The component is live in a script-free iframe. `trace.ts` finds the declaration behind each value by changing declarations and watching the page. Pure modules handle the scale, shorthand edits, gap areas and output; a thin interface layer draws the overlay and list from one state object, once per frame.

**Tech Stack:** Astro 5, TypeScript, DOM and CSSOM, `node --test`, headless Chrome and Firefox over their debugging protocols.

**Spec:** `docs/superpowers/specs/2026-12-22-spacing-checker-design.md`

## Global Constraints

- No new packages, including dev packages. Bootstrap test CSS is a trimmed fixture with its licence comment kept, never shipped by the site.
- Relative imports in `src/experiments/spacing/` end in `.ts`; only erasable TypeScript.
- The frame is `sandbox="allow-same-origin"`. `allow-scripts` never appears in the code.
- Zero is always on the scale. A match is within 0.05px. Ties go to the smaller token. History is 100 steps. Frame budget is 8.3 ms.
- WCAG 2.1 AA; reduced motion respected; no page overflow at 320px. Off-scale is shown by label and pattern, not only colour.
- Look: `DESIGN.md`. Slate and white; no shadows; teal only as a 1px line.
- Pasted code is never sent or saved.
- Work on `feat/spacing`, cut from `feat/canvas`, in its own worktree. Commits are local, under Carlos's personal git identity. Never push or merge without his say-so.
- No private details in code, samples or commits. Run the leak checker before handing over, when the USB is connected.

## Review Focus

1. Someone pastes JSX with `className=`: no styles match, so say "This looks like JSX. Change className to class." *(Task 5)*
2. Someone pastes a whole HTML file with its own `<style>` block: those rules are traced and edited too. *(Task 2)*
3. A side of `padding: var(--p)` is changed: the other three sides keep their values, on the page and in the copied CSS. *(Task 3)*
4. New code is applied, or the width changes, in the middle of a drag: the drag is cancelled first, and history isn't corrupted. *(Task 4)*
5. The scale is empty or has a typo: name the bad entry, keep the last good scale, and never turn a value into `NaN`. *(Task 3)*

## Files

| File in `src/experiments/spacing/` | Responsibility |
| --- | --- |
| `frame.ts` | Build the safe frame, block clicks and submits, report its size |
| `trace.ts` | Find the declaration behind each value |
| `scale.ts` | Read a scale; nearest, next and matching tokens |
| `shorthand.ts` | Rewrite one part of a padding or gap value |
| `edits.ts` | Preview, commit, cancel, undo, redo |
| `output.ts` | Changed rules as CSS |
| `areas.ts` | Rectangles for padding and gaps |
| `overlay.ts` | Draw areas and labels; dragging |
| `panel.ts` | Scale field, list, changes, buttons, code dialog |
| `sample.ts` | The sample card and its scale |
| `main.ts` | Wire everything; test hook |

The spec has one `ui.ts`. This plan splits it into `overlay.ts`, `panel.ts` and `main.ts`, and gives shorthands their own file.

Also: `src/experiments/demos/spacing.astro`, `src/content/experiments/spacing.md`, `public/images/spacing.webp`, `tests/spacing/`. Reused as it is: `canvas/geometry.ts`, `canvas/frame-meter.ts`.

---

### Task 1: Try the drag (throwaway, then stop)

The biggest unknown is whether dragging a gap feels right. This task answers that and keeps nothing except the decision.

**Files:** scratch folder only: one HTML page with a sample card in a sandboxed frame, scaled by a CSS transform. Nothing is committed.

- [x] **Step 1: Build the page.** Three layouts: a column with `gap: 14px`, a wrapping row with `gap: 14px 10px`, and a three-column grid. Draw each gap and padding area over the frame, and let each be dragged. Values move through `4 8 12 16 24`.

  Starting rules to try: change = pointer distance / zoom from the start of the drag. Right and down make a value bigger, except right padding, where left does.

- [x] **Step 2: Check positions with a script.** At zoom 0.5, 1 and 2, each drawn area is within 1 screen px of the space between the real elements.

- [x] **Step 3: Try it in Chrome, Firefox and Safari.** Carlos opens Safari and tries all three.

- [x] **Step 4: Stop and ask Carlos.** Does the gap follow the hand well enough when several gaps grow at once? Is the direction right for each side? Do the jumps between tokens feel clear or abrupt?

  Record his answers and reasons in the spec under "Drag test". If it feels wrong after one round of changes, stop and choose again before Task 2.

### Task 2: Safe frame and tracing

**Files:**
- Create: `src/experiments/spacing/frame.ts`, `trace.ts`, `main.ts` (test hook only), `src/experiments/demos/spacing.astro` (bare stage), `src/content/experiments/spacing.md`
- Create: `tests/spacing/trace-cases.mjs`, `browser.mjs`, `firefox.mjs`, `fixtures/bootstrap-sample.{html,css}`
- Modify: `tests/canvas/chrome.mjs`: `withPage(run, { limitMs, path = '/experiments/canvas#test', ready = '[data-canvas-ready]' })`

**Interfaces, produces:**

```ts
// frame.ts
type Frame = { element: HTMLIFrameElement; doc: Document; setWidth(px: number): void; destroy(): void };
function createFrame(host: HTMLElement, html: string, css: string): Promise<Frame>;

// trace.ts
type SpacingProp = 'padding-top' | 'padding-right' | 'padding-bottom' | 'padding-left' | 'row-gap' | 'column-gap';
type Source = {
  style: CSSStyleDeclaration;
  prop: string;            // as declared, e.g. 'padding-inline-start'
  context: string[];       // outermost first: '@media (…)', parent selectors
  selector: string | null; // null for an inline style
};
type Kind = 'plain' | 'variable' | 'relative' | 'untraced';
type Value = {
  id: string; element: Element; prop: SpacingProp; px: number;
  kind: Kind; source: Source | null;
  shared: Element[];       // other elements the same declaration sets
  variables: string[];     // custom properties that feed it
};
function traceSpacing(doc: Document, options?: { signal?: AbortSignal; onProgress?: (done: number, total: number) => void }): Promise<Value[]>;
```

With `#test` in the URL, `window.spacing` exposes these functions, as `canvasStore` does today.

- [ ] **Step 1: Add the entry.** `spacing.md`: title, description, `category: develop`, `display: full-page`, `published: true` (or the page isn't built). The site requires a thumbnail for full-page entries, so use `/images/canvas.webp` until Task 6. Leave `featured` off for now.

- [ ] **Step 2: Write the failing trace tests.** `trace-cases.mjs` exports `{ name, html, css, selector, prop, px, context? }[]`: plain, specificity beats order, later rule wins, `!important`, inline style, longhand over shorthand, shorthand with a variable, a variable inside another, layers, media query, container query, native nesting, declaration after a nested rule, logical properties, `em`, `:where`/`:is`, gap shorthand, transition with `!important`, same value set twice. Add: rules in a `<style>` block inside the pasted HTML.

  For each case, assert the source's selector, declared property and context, then the proof: set that declaration to 16px and the element's computed value is `'16px'`. After tracing, every stylesheet's text and every computed value is the same as before.

- [ ] **Step 3: Write the failing safety tests**, with a local server counting requests. Pasted scripts, `onerror`, `onload`, `javascript:` links, remote image, frame, stylesheet, `@import`, page refresh, form and ordinary link: no script runs and no request arrives. A control with click blocking off **must** record the link request.

- [ ] **Step 4: Write `firefox.mjs`** to run the trace cases in Firefox over WebDriver BiDi: `--remote-debugging-port`, then `session.new`, `browsingContext.navigate`, `script.evaluate` at `ws://127.0.0.1:<port>/session`. `FIREFOX_PATH` overrides the default path. "Declaration after a nested rule" must come back as `untraced`; if it starts to pass, the test says the limit is gone.

- [ ] **Step 5: Run both and see them fail.** `npm run build`, then `node tests/spacing/browser.mjs` and `node tests/spacing/firefox.mjs` in parallel. Expected: FAIL, `window.spacing` is undefined.

- [ ] **Step 6: Implement `createFrame`.** Content policy first in the head: `default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:`. Our sheet comes next, all inside `@layer tool`, with transitions and animations off. Pasted CSS is set with `textContent` in its own `<style>`. Click, auxclick and submit are cancelled from our side in the capture phase.

- [ ] **Step 7: Implement `traceSpacing`.**
  1. Read all six values for every element.
  2. For each rule that matches something, and each inline style, set each spacing declaration to `7.25px`, keeping its priority. Every element value that becomes `7.25px` belongs to it. Restore `style.cssText` before doing anything else.
  3. Do the same for custom properties holding a single length, adding 0.25px, to fill `variables`.
  4. Return only values above zero. No declaration found means `untraced`.

  `kind` comes from the declared text: the longhand, or its shorthand when the longhand is empty. Contains `var(` → `variable`; a plain px or rem number → `plain`; anything else → `relative`. Skip our own sheet with `'tool' in dataset`, because an empty `data-tool` is false. Pause every 50 ms, only between probes, so the page can respond and `signal` can stop it.

- [ ] **Step 8: Run both again.** Expected: all cases pass in Chrome; Firefox passes all but the known one. The Bootstrap fixture traces every value except those on `<option>`. The canvas checks still pass.

- [ ] **Step 9: Commit** `feat(spacing): safe frame and tracing`

### Task 3: Scale, edits and output

**Files:** Create `scale.ts`, `shorthand.ts`, `edits.ts`, `output.ts`; tests `tests/spacing/{scale,shorthand}.test.ts`, more checks in `browser.mjs`.

**Interfaces**
- Consumes: `Value`, `Source` from Task 2.
- Produces:

```ts
// scale.ts
type Token = { name: string | null; px: number; text: string }; // text: as typed, '12px' or '0.75rem'
function parseScale(text: string, rootPx: number): { tokens: Token[]; errors: string[] };
function isOnScale(px: number, tokens: readonly Token[]): boolean;
function nearest(px: number, tokens: readonly Token[]): Token;
function step(px: number, tokens: readonly Token[], direction: 1 | -1): Token;
function format(px: number, token: Token | null, unit: 'px' | 'rem', rootPx: number): string;

// shorthand.ts
type Edit = { prop: string; value: string; sides: string[] };
/** The declaration to write so that `prop` becomes `next`, or null if it can't be done safely. */
function editFor(prop: string, read: (prop: string) => string, computed: Record<string, number>, next: string): Edit | null;

// edits.ts
type Edits = {
  preview(value: Value, next: string): boolean; commit(): void; cancel(): void;
  fixAll(values: readonly Value[], tokens: readonly Token[]): { fixed: number; skipped: Value[] };
  undo(): boolean; redo(): boolean; reset(): void;
  changes(): Change[]; subscribe(fn: () => void): () => void;
};
type Change = { source: Source; prop: string; before: string; after: string };

// output.ts
function changedCss(changes: readonly Change[]): string;
```

- [ ] **Step 1: Write the failing pure tests.**

```ts
assert.deepEqual(parseScale('4 8 12', 16).tokens.map((t) => t.px), [0, 4, 8, 12]);
assert.equal(parseScale('--space-3: 0.75rem;', 16).tokens[1]!.name, '--space-3');
assert.deepEqual(parseScale('4 8 twelve', 16).errors, ['twelve']);
assert.equal(nearest(14, tokens).px, 12);      // tie goes to the smaller one
assert.equal(nearest(18, tokens).px, 16);
assert.equal(isOnScale(12.04, tokens), true);
assert.equal(isOnScale(12.06, tokens), false);
assert.equal(step(14, tokens, 1).px, 16);
assert.equal(step(24, tokens, 1).px, 24);      // stops at the end

// read() returns what the browser returns for each declared property, or ''
edit('padding-top', { padding: '18px' }, '16px');             // padding: 16px
edit('padding-top', { padding: '18px 12px' }, '16px');        // padding: 16px 12px
edit('padding-left', { padding: '1px 2px 3px' }, '4px');      // padding: 1px 4px 3px
edit('padding-top', { padding: 'var(--p)' }, 'var(--s-3)');   // padding: var(--s-3)
edit('padding-top', { 'padding-top': 'var(--p)' }, '16px');   // padding-top: 16px
edit('padding-inline-start', { 'padding-inline': '18px' }, '16px'); // padding-inline: 16px
edit('row-gap', { gap: '14px 10px' }, '12px');                // gap: 12px 10px
```

  Also: `calc(1px + 2px) 8px` splits into two parts, not four. When one part sets sides that compute to *different* sizes (`padding: var(--p)` with `--p: 8px 16px`), the result is `null`.

- [ ] **Step 2: Run `npm test`.** Expected: FAIL, modules not found.

- [ ] **Step 3: Implement `scale.ts` and `shorthand.ts`.** Always edit the shorthand when the browser returns one. Setting a longhand over `padding: var(--p)` leaves the other sides empty in the CSS; both browsers' behaviour is covered by Step 4.

- [ ] **Step 4: Write the failing browser checks for edits and output.**
  - Changing one side of `padding: var(--p)` changes all four on the page, and the copied CSS has no empty values.
  - Preview then cancel leaves every stylesheet's text exactly as before. Preview ten times then commit is one undo step.
  - Fix all on `padding: 18px; gap: 14px` gives 16px and 12px in one step. Values of kind `variable`, `relative` and `untraced` are skipped and returned.
  - A declaration used by three elements is changed once.
  - `changedCss` wraps rules in their media query, layer, container and parent selectors. It includes only changed declarations and keeps `!important`. A declaration changed back to its original value disappears.
  - Inline changes come out under a comment naming the element.
  - Pasting the output after the original gives the same computed spacing, for the sample card and the Bootstrap fixture.
  - Named tokens work even when the pasted CSS doesn't define them: they're declared on `:root` in `@layer tool`, so a pasted definition still wins.

- [ ] **Step 5: Implement `edits.ts` and `output.ts`.** A step stores `style.cssText` before and after for each style it touched. The output starts with `/* Replace these declarations where they are now. */`, because adding a rule at the end can beat a more specific variant that used to win. Add that sentence to the spec's Copy CSS section.

- [ ] **Step 6: Run `npm run build`, `npm test` and both browsers.** Expected: PASS.

- [ ] **Step 7: Commit** `feat(spacing): scale, edits and CSS output`

### Task 4: Areas and dragging

**Files:** Create `areas.ts`, `overlay.ts`, `sample.ts`; modify `main.ts`, `spacing.astro`; tests `tests/spacing/areas.test.ts`, more checks in `browser.mjs`.

**Interfaces**
- Consumes: `Edits`, `Token`, `Value`; `Camera`, `Rect`, `screenToWorld`, `worldToScreen`, `zoomAt`, `fitRect`, `wheelPixels` from `canvas/geometry.ts`; the drag rules recorded in Task 1.
- Produces:

```ts
// areas.ts
type Area = { valueId: string; rect: Rect; axis: 'x' | 'y'; order: number }; // order: 1 for the first gap on its axis
function gapStrips(children: readonly Rect[], rowGap: number, columnGap: number): { prop: 'row-gap' | 'column-gap'; rect: Rect; order: number }[];
function areasFor(values: readonly Value[]): Area[];

// overlay.ts
function createOverlay(stage: HTMLElement, state: AppState): { destroy(): void };
// main.ts
type AppState = { get(): { values: Value[]; tokens: Token[]; camera: Camera; activeId: string | null; width: number }; set(patch): void; subscribe(fn): () => void };
```

- [ ] **Step 1: Write the failing `gapStrips` tests.** Column of three → two `row-gap` strips. Row of three → two `column-gap` strips. Wrapped row, two lines → strips within each line, one between lines. Children further apart than the gap (`space-between`) → a strip exactly one gap wide, centred. One child, or none → no strips. Zero-size children are ignored.

- [ ] **Step 2: Run `npm test`.** Expected: FAIL. **Step 3: Implement.** Group children into lines by vertical overlap, then look at neighbours. Leave out children with `position: absolute` or `fixed`.

- [ ] **Step 4: Write the failing drag checks** with real pointer events, mouse and touch:
  - Dragging the sample's first gap moves the real elements and passes only through scale values. With Alt held, it reaches a whole pixel off the scale.
  - The change is pointer distance / zoom / `order`, so the dragged gap stays under the pointer at zoom 0.5, 1 and 2. Padding has order 1, and so does a grid's column gap, because its columns shrink to make room.
  - Values glide for 120 ms and the areas follow on every frame. With reduced motion there's no glide.
  - Escape, `pointercancel`, window blur, applying new code and changing the width during a drag all restore the original value and add no undo step.
  - Undo in the middle of a drag cancels the drag first.
  - Hovering a shared value outlines the other elements and says "Also changes 3 others".
  - `untraced` values, and those where `editFor` returns null, have a label but no handle.
  - Wheel pans, pinch and Ctrl/Cmd + wheel zoom towards the pointer, and a two-finger pinch cancels a drag.
  - After a drag, areas are within 1 screen px of the elements.

- [ ] **Step 5: Implement `overlay.ts` and `sample.ts`.** The glide is a rule in our own `@layer tool`, switched on only during a drag, because that layer turns off every pasted transition. The frame has `pointer-events: none`. One draw per animation frame. A drag changes one declaration, then reads only the rectangles for areas on screen, once per frame. Grab size is at least 24px, or 28px for touch, however thin the gap.

  Sample card: padding 18px, gap 14px, buttons 10px apart, one value that comes from a variable and one already on the scale. Scale: `4 8 12 16 24`.

- [ ] **Step 6: Run everything.** Expected: PASS. **Step 7: Commit** `feat(spacing): drag gaps and padding`

- [ ] **Step 8: Checkpoint.** Carlos tries it and gives notes on feel, with reasons.

### Task 5: Panel, keyboard and phone

**Files:** Create `panel.ts`; modify `main.ts`, `spacing.astro`; more checks in `browser.mjs`.

**Interfaces:** Consumes everything above. Produces `createPanel(root: HTMLElement, state: AppState, edits: Edits): { destroy(): void }`.

- [ ] **Step 1: Write the failing checks.**
  - The first view shows the sample, a count of off-scale values that matches the list, Fix all and Copy CSS.
  - Each value is a `role="slider"` in one tab stop per row. Arrow keys move one token, Home and End go to the ends, and the element is outlined. `aria-valuetext` reads "18 pixels, off the scale"; the name reads "Card, padding top". Values with no handle are plain text with the reason.
  - The sample goes from off to fully fixed, undone, redone and copied using only the keyboard.
  - The live region announces a change 500 ms after the last key press, and Fix all as "Fixed 3. Skipped 1: --card-gap."
  - A bad scale entry is named beside the field, and the last good scale stays active.
  - JSX shows the `className` hint. Empty code, and code with no padding or gap, each get a clear message.
  - Applying new code with changes outstanding first says how many will be lost, inside the dialog.
  - Tailwind-looking code (rules inside `@layer utilities`, or selectors with escaped brackets) shows the note about classes, and Copy CSS stays available.
  - Tracing that takes over one second shows progress and Stop. Stop leaves the stylesheets as they were.
  - Clipboard refused: the CSS is selected and the message says to copy it.
  - At 320, 390 and 768px there's no page overflow, the panel is below the stage, and targets are at least 44px. Off-scale marks are visible in forced colours.

- [ ] **Step 2: Run, see them fail. Step 3: Implement.** Use a native `<dialog>` for Edit code, with labelled HTML and CSS fields. Shortcuts: Ctrl/Cmd + Z, with Shift to redo; they don't fire inside text fields. Width is a number field, 240 to 1440, starting at 360.

- [ ] **Step 4: Run everything.** Expected: PASS, and no console errors. **Step 5: Commit** `feat(spacing): panel, keyboard and phone layout`

### Task 6: Measure and finish

**Files:** Create `tests/spacing/measure.mjs`, `public/images/spacing.webp`; modify `spacing.md`, `spacing.astro`.

- [ ] **Step 1: Measure.** Same method as `tests/canvas/measure.mjs`: drag the sample's gap, pan and zoom, three runs of four seconds, slowest 95th percentile. Goal: under 8.3 ms. Also time tracing for the sample and the Bootstrap fixture. If the drag misses, profile and make one improvement; then record the result either way.
- [ ] **Step 2: Look** at 1440, 768, 390 and 320px. Fix what one look shows, then check again.
- [ ] **Step 3: Thumbnail and order.** Replace the temporary thumbnail with a real one. Set `featured: true` and a `sidebarOrder` after Canvas.
- [ ] **Step 4: Full run.** `npm run build`, `npm test`, both canvas and spacing browser checks, Firefox, Lighthouse, leak checker. Expected: all pass, 95 or higher in each Lighthouse category.
- [ ] **Step 5: Commit** `feat(spacing): measurements and entry`
- [ ] **Step 6: Final review** of the whole branch by one fresh reviewer, then a fix pass.
- [ ] **Step 7: Hand over to Carlos:** Safari, a real phone and a screen reader, plus his reasons for the write-up. The write-up waits for those, and nothing is published until he says so.
