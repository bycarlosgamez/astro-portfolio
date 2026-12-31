# Motion experiment in two columns: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put the task, the code and every button on the left, and only the two switches with their measures on the right.

**Architecture:** The page has three blocks in this order: `.coach` (level, title, why), `.stage` (switches), `.work` (what to do, code, buttons, answer, links). In two columns, `.coach` and `.work` share the left and `.stage` fills the right. In one column they follow the page order, so no CSS `order` is needed. The logic in `lesson.ts` doesn't change.

**Tech stack:** Astro 5, plain TypeScript and CSS. Browser tests drive headless Chrome through `tests/canvas/chrome.mjs`.

**Spec:** `docs/superpowers/specs/2026-12-30-motion-two-columns-design.md`

## Global constraints

- Work in `astro-portfolio-redesign`, on `feat/motion-two-columns`. Never push without Carlos's yes.
- No new packages. The level texts, answers and address don't change.
- WCAG 2.1 AA. Nothing wider than the screen at 320 px. Works by keyboard, with large text and with less motion.
- At most one `.solid` button visible at a time.
- Only existing colour variables. Teal (`--accent`) stays where it is now.
- Commit as `bycarlosgamez`. Everything written is public: no private names.

## Review focus

1. A short laptop window (1280 x 600): both switches stay on screen while you write in level 5.
2. Text at 200% in a wide window: nothing is cut in either column.
3. A long wrong value in the box: the box stays inside its column.
4. Moving with Tab: focus goes down the left column in the order you see.
5. A right answer near the bottom of the screen: the sentence that explains it is visible, not only the next button.

---

### Task 1: The new layout

**Files:**
- Modify: `src/experiments/demos/how-motion-works-in-css.astro` (markup and styles)
- Modify: `src/experiments/how-motion-works-in-css/main.ts` (`renderCoach`, `renderDoing`, `run`)
- Test: `tests/how-motion-works-in-css/page.mjs`

**Interfaces:**
- Keeps every `data-*` hook the tests use: `data-play`, `data-slow`, `data-start`, `data-next`, `data-try`, `data-answer`, `data-copy`, `data-return`, `data-back`, `data-again`, `data-finished`, `data-code`, `data-hint`, `data-words`, `data-saw`, `data-verdict`, `data-title`, `data-count`, `data-list`, `data-measured`.
- Replaces `data-watch` and `data-ask` with one heading, `data-step`, and `data-change` stays on the form.

- [ ] **Step 1: Write the failing tests** in `page.mjs`

  A `use:` check, "the right side only shows the switches", at 1280 x 780. On the start page, in each level before and after watching, and at the end:

  ```js
  const { extra, right } = await inPage(() => {
    const stage = document.querySelector('.stage');
    return {
      extra: [...stage.querySelectorAll('button, a, input, p:not(.sr-only), h3')].filter((el) => el.checkVisibility()).length,
      right: stage.getBoundingClientRect().left >= document.querySelector('.work').getBoundingClientRect().right - 1,
    };
  });
  assert.deepEqual([extra, right], [0, true]);
  ```

  A `more:` check, "focus goes down the left column", in level 1 after a wrong try: collect the visible buttons and the input inside `.work` in page order, and assert that each one's `top` is at least the previous one's `top` minus 8 px (buttons in one row may differ a little).

  A `write:` check, "a long value stays in its column": type 60 letters, press Try it, and assert that the input's `right` is at most the right edge of `.work`.

  In the width checks:
  - Add `[1280, 600]` as its own part, `1280short`, and `[1440, 900, true]` as `1440large`.
  - The "writing" assertion runs from 1024 up, and also asks for `[data-side='yours'] .track`.
  - After a match, `fits` checks `'[data-next], [data-verdict]'`.

- [ ] **Step 2: Run them and see them fail**

  Run: `npm run build && node tests/how-motion-works-in-css/page.mjs use`
  Expected: FAIL on "the right side only shows the switches" (`.stage` doesn't exist yet).

- [ ] **Step 3: Change the markup**

  - `.coach`: the title bar holds the `h1`, `data-count` and the `data-list` boxes. Below it, `data-title`, `data-why`, `data-recap`.
  - `.stage`, `aria-label='The switches'`: only `.lanes`, as they are now.
  - `.work`, `aria-label='Do it here'`: a `form[data-change]` that is always shown, with, in this order:
    1. the heading: `data-number` and `data-step`
    2. `data-saw`, the `.calm` sentence, `data-dots-help`
    3. `data-help` (hint and words)
    4. `data-code`
    5. one `.actions` row: `data-start`, `data-next`, `data-return`, `data-copy`, `data-try`, `data-play`, `data-slow`, `data-status`
    6. `data-verdict`, then `data-answer`

    After the form comes the row of links: Back, Start again, See the finished code.
  - Every button except `data-try` is `type='button'`.

- [ ] **Step 4: Change `main.ts`**

  - `data-count` says `Five short levels` on the start page and `Level N of 5` in a level. It's hidden at the end, like the boxes.
  - In each box, the level's name is `sr-only`; `aria-current` and ", done" stay.
  - `data-step` says `Try it` on the start page, `Watch both switches` (number 1) before watching, `Change what’s in the box until yours matches the goal` (number 2) after, and `The code` at the end.
  - The hint, words, code and Try it show only after watching. At the end, the code shows without hint, words or Try it.
  - `data-saw` keeps its rule: it goes away once you try a value, because it would no longer be true.
  - Submitting before the code shows does nothing.
  - When `run` ends on a match, bring `data-verdict` into view, then `data-next`.

- [ ] **Step 5: Change the styles**

  - Grid: `minmax(0, 30rem) minmax(26rem, 1fr)`, rows `auto 1fr`. `.stage` is column 2 across both rows, with the `--surface` background and the line on its left.
  - `.lanes` is `position: sticky; top: 1.25rem`.
  - The boxes are 16 px, in one row with a 0.375rem gap.
  - One media query, `max-width: 60rem`, makes one column. It replaces the ones at 70rem and 52rem. The one at 40rem keeps its rules, on the new names.
  - Delete the styles nothing uses any more: `.doing`, `.watch`, `.beside`, `.edit`, `.write`, `.answer` areas, `.levels`.

- [ ] **Step 6: Run everything for this experiment**

  Run: `npm run build`, then `node tests/how-motion-works-in-css/page.mjs <part>` for `use`, `write`, `more`, `1440`, `1920`, `1280`, `1280short`, `1024`, `768`, `390`, `320`, `390large`, `1440large`, at most two at once.
  Expected: each one ends with `all passed`.

- [ ] **Step 7: Commit**

  `git commit -m "feat: put the motion experiment's code on the left, and only the switches on the right"`

### Task 2: Review it, and show Carlos

**Files:**
- Modify: the same three, for whatever the review finds
- Modify: `docs/superpowers/specs/2026-12-30-motion-two-columns-design.md`, only if a decision changes

- [ ] **Step 1: Look at it.** Screenshots at 1440, 1280, 768, 390 and 320, light and dark: start, level 1 before and after watching, level 5, the end.
- [ ] **Step 2: Review with `/impeccable:impeccable`.** Fix what makes it harder to understand, use or read. Anything that changes the approved design goes to Carlos first.
- [ ] **Step 3: Check the whole site.** `npm run build`, `npm test`, `node tests/pages/pages.mjs`, `node_modules/.bin/tsc --noEmit | grep '^src/'` (expected: no lines), and all the parts from Task 1, Step 6. Run axe on the page; expected: no violations. If the USB with axe isn't in, say it wasn't run.
- [ ] **Step 4: Commit** with `fix:` and what the review changed.
- [ ] **Step 5: Show Carlos** the preview at http://localhost:4328/experiments/how-motion-works-in-css. Don't push.
