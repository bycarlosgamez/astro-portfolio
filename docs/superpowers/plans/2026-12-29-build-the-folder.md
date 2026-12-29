# Build the folder: plan

**Goal:** six steps in which a visitor builds a design system folder an AI can follow, then watches an AI walk through it.

**Architecture:** the steps are data (`steps.ts`). A few pure functions say what is in the folder, what was read and which view shows (`state.ts`). The page renders every view on the server and `main.ts` shows one at a time and draws the line.

**Spec:** `../specs/2026-12-29-build-the-folder-design.md`

## Global constraints

- No new packages. Teal only for the line and its numbers. Best and wrong choices are never green and red.
- Text separate from controls; labels below what they name; no points, badges or timers.
- Mistakes are likely, never certain. The page says it's a prepared example.
- Local commits only. Publishing needs a separate yes.

## Review focus

- Going back to a finished step and choosing something worse: later steps close until it's put right.
- Choosing quickly, or the same thing twice: folder, line, result and words agree.
- 200% text on a phone, and long file names: nothing is cut.
- Reduced motion, keyboard only, and no JavaScript.
- After a choice on a phone, the new result is on screen.

## Task 1: steps 1 and 2

Files: `src/experiments/design-system-files/{steps,state,main}.ts`, `View.astro`, `src/experiments/demos/design-system-files.astro`, `tests/design-system-files/{steps.test.ts,page.mjs}`. The earlier version's files go; they are at `41ddd05`.

Produces: `STEPS: Step[]`, `ROWS`, `State = { at: number; picks: (string | null)[] }`, `choose(state, id)`, `go(state, at)`, `isOpen(state, at)`, `viewOf(state): { key, rows, extra, read, done }`.

- [x] Tests for the data and the state, failing first
- [x] Browser test, failing first: choosing, wrong then right, next, back, start again, keyboard, widths, phone
- [x] Page, captures in light, dark and phone, axe
- [x] Commit. **Stop for Carlos.**

## Task 1b: the editor window, and placing

Files: the same, with `state.ts` keeping where each piece is.
Produces: `State = { at; picks: (Placed | null)[] }`, `Placed = { piece, place }`, `placesFor(state, piece)`, `put(state, piece, place)`, `viewOf(state): { key, rows, read, lines, done }`, `textOf(state, row)`.

- [x] State tests, failing first: every piece in every place it can go has one outcome
- [x] Browser test: drag, select and put, keyboard, Escape, a drop outside, folders that close, reading a file
- [x] Page, captures, axe, commit. **Stop for Carlos.**

## Task 2: steps 3 to 6

Same data shape. `components/` closes to one row once its step is done, so the pieces stay on screen.
- [x] The Task 1 tests cover the new steps; a playthrough reaches the end

## Task 3: the ending

Brings back the reading order and "take it away" from `41ddd05`.
- [x] The walk reads the files in the order the design gives; each file taken out says where it gets stuck
- [x] "Show me the finished folder" goes straight there

## Task 4: the download and the two notes

`starter/` holds the real files; `zip(files: { path: string; text: string }[]): Uint8Array`.
- [x] Every link inside the files leads to a file; the zip opens with `unzip -t`

**Decided while building:** the question and its pieces sit under the open file, so the folder has the full height. The tree is made in the browser from the list of paths. `DESIGN.md` is a simplified example, not Google's token format, so its linter doesn't apply and the page doesn't claim it does.

## Task 5: around it

- [x] Drawing and text on Home and Experiments, above the spacing checker, which stays
- [x] All page checks and Lighthouse (light theme, local preview)
- [ ] Final look, then publish only after a clear yes
