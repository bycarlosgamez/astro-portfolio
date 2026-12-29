# Spacing checker v1: design

**Status:** approved by Carlos on 2026-12-22, with Tailwind class changes left for later. "Spacing checker" is a working title.

## Intent

Paste a component and a spacing scale. See which values are off the scale, drag them back into line, and copy the CSS changes.

The part to remember: you grab the gap itself. The real layout moves with you and clicks from one token to the next.

It's for people who build interfaces and care about the system behind them. Linters can already flag values in source files. This shows the problem on the rendered component and lets you fix it there.

## Risk test: can a value be traced to the CSS that sets it?

**Yes, well enough to build on.** Tested on 2026-12-22 with throwaway code, before writing this design.

Several rules can set the same padding. Rather than re-creating the browser's rules for which one wins, the test asks the browser: change one declaration to an unusual value (7.25px), see which elements change, then put it back.

| Test | Chrome 150 | Firefox 140 |
| --- | --- | --- |
| Hand-written cases with a known answer | 19 of 19 | 18 of 19 |
| Bootstrap 5 sample | 38 of 38 | 38 of 38 |
| Pico 2 sample | 42 of 42 | 42 of 42 |
| Tailwind 4 sample | 20 of 20 | 20 of 20 |
| Bootstrap sample, ten copies | 380 of 380, 816 ms | 380 of 380, 362 ms |

The library rows count padding and gap values above zero that come from the CSS. For each one, changing the declaration it found gave the element exactly the new value. Browser defaults on `<option>` (4 or 5 per Bootstrap sample) are left out, because no pasted rule sets them. Times are single runs on a busy laptop.

The hand-written cases cover specificity, order, `!important`, inline styles, shorthands, variables (including one inside another), layers, media and container queries, nesting, logical properties, `em`, `:is` and `:where`, and transitions.

**What it taught us**

1. **Firefox misses one case.** It ignores edits to declarations written *after* a nested rule. The value comes back as "not found", never as a wrong answer. Putting such a rule back also blanks it there, so a rule that ignores an edit is left alone.
2. **One declaration often sets several elements.** The interface has to say so before you change it.
3. **Variables need care.** In the Tailwind sample, one `--spacing` variable feeds many values. Changing it to fix one gap would move the rest.
4. **Tailwind needs a different fix.** Tracing works, but the right change is a class in the HTML, not the CSS behind `.p-[18px]`.
5. **Pasted `!important` rules beat ours** unless ours sit in a cascade layer. A pasted transition broke the first run this way.

**Not tested:** Safari, pseudo-elements, `:hover` and other states, and shadow DOM.

## Drag test: does dragging a gap feel right?

**Yes.** Tried on 2026-12-22 with a throwaway page: a column, a wrapping row and a grid, at 50%, 100% and 200% zoom. In Chrome, the drawn areas matched the real gaps exactly.

Carlos compared two options for each question and chose what "feels more natural":

| Question | Chosen | Not chosen |
| --- | --- | --- |
| Speed | The gap stays under the pointer | The same distance always gives the same change |
| Steps | Values glide to the next token | Values jump |

When several gaps grow at once, the third one moves three times as far as the first. So the pointer's distance is divided by the gap's position in its row or column. The cost: later gaps need a longer drag for the same change.

He had no complaint about direction, so the starting rule stands: right and down make a value bigger, except right padding, where left does. He didn't say which browsers he used, so Safari still needs a check.

## Goals

- Useful within a minute: it opens on a sample card with mistakes ready to fix.
- Never guess. If a value can't be traced, say so and don't offer to change it.
- While dragging on the sample card, the page's own work stays under **8.3 ms per frame** (95th percentile), measured as in the canvas experiment.
- Everything works by keyboard, and the main path works on a phone.

## Not in v1

Margins, type, colour and radius. Tailwind class changes. Token file import. React components, whole pages, Figma, and sharing or saving.

It would be a failure if it changed the wrong rule, or if fixing one value moved others without warning.

## Approaches

| Approach | Trade-off |
| --- | --- |
| **Ask the browser (chosen)** | Correct wherever the browser is, including new CSS. Work grows with the number of declarations and elements. |
| Work out the winning rule in code | Faster on big pages, but it means rebuilding specificity, layers, queries and nesting, and it can be wrong without anyone noticing. |
| Add inline styles and ignore the source | Simple, but the result isn't a change you can use in your code. |

## What people see

```
┌───────────────────────────┬──────────────────────┐
│  ┌─────────────────────┐  │ Scale: 4 8 12 16 24  │
│  │▒▒ padding 18 ▒▒▒▒▒▒▒│  │                      │
│  │  Card title         │  │ .card                │
│  │  ↕ gap 14           │  │ - padding: 18px      │
│  │  Some text          │  │ + padding: 16px      │
│  │  ↕ gap 14           │  │ - gap: 14px          │
│  │  [ Save ]           │  │ + gap: 12px          │
│  └─────────────────────┘  │                      │
│  2 values off the scale   │ [Fix all] [Copy CSS] │
└───────────────────────────┴──────────────────────┘
```

Left: the component on a canvas you can pan and zoom. Right: the scale, the list of values and the changes. An **Edit code** button opens the HTML and CSS fields. On narrow screens the panel sits below the canvas.

The look follows `DESIGN.md`. Off-scale values are marked with a label and a pattern, not only colour.

## Behaviour

**The scale**
- Type plain numbers (`4 8 12 16 24`) or named tokens (`--space-3: 12px`), in px or rem.
- Zero is always allowed. A value within 0.05px of a token counts as a match.

**Changing a value**
- The dragged gap stays under the pointer, and values glide between tokens in about 120 ms. With reduced motion they change at once.
- Dragging moves through the scale only. Holding Alt/Option allows any whole pixel.
- A named token is written as `var(--space-3)`. Otherwise the original px or rem unit is kept.
- Dragging one side of `padding: 18px` changes all four, because the source says it once. `padding: 18px 12px` changes the matching pair.
- If a declaration sets other elements too, they're outlined and counted before and during the drag: "Also changes 3 others".
- Each drag is one undo step. Escape cancels it.

**Fix all**
- Moves every plain px or rem value to the nearest token, as one undo step. Ties go to the smaller one, so 14 becomes 12.
- Skips values that come from a variable, a percentage, `em` or `calc()`, and says how many it skipped and why. A skipped variable is named, so you know where to look.

**Copy CSS**
- Gives only the rules that changed, with their selectors and any media query, layer or container around them. Changes to inline styles are listed separately.
- Starts with a note to replace the original declarations. Added at the end of a file, a rule can beat a more specific variant that used to win.

**Keyboard and screen readers**
- Each value in the list is a slider. Arrow keys move to the next token, and the element is outlined on the canvas.
- It reads like this: "Card, padding top, 18 pixels, off the scale."
- Undo, redo, Fix all and Copy CSS are buttons as well as shortcuts.

**When something can't work**

| Situation | What it says or does |
| --- | --- |
| Value can't be traced | "Can't find the rule that sets this", with no handle |
| Images or `@import` from other sites | Not loaded, with a short note |
| Code looks like Tailwind | Checks it, but explains that the fix belongs in the HTML classes |
| Nothing off the scale | Says so, and dragging still works |
| Component is too big | Shows progress and a Stop button after one second |

## How it works

1. **Frame.** The component is live in an iframe with `sandbox="allow-same-origin"`. **Never add `allow-scripts`:** together, the two would let pasted code reach our page.
2. **Trace.** Runs after a paste or a change of frame width. Rules that match nothing are skipped, and every declaration is put back exactly as it was.
3. **Edit.** A drag changes only the one declaration it found, and reads only the positions it needs to draw. It doesn't trace again.
4. **Overlay.** Gap and padding areas are drawn on our page, above the frame, in screen units. The frame ignores the pointer, so our page handles every gesture.

Results apply to the current width. A different width can bring in different rules, so the tool shows the width it checked.

### Safety of pasted code

Tested with scripts, `onerror` and `onload` handlers, `javascript:` links, remote images, frames and stylesheets, a page refresh and a form. In Chrome, no script ran and no request got out.

One hole showed up: an ordinary link could still load another page inside the frame. Blocking clicks and form submissions from our side closed it in both browsers. Keep the link test, including the version without the block that proves the test can fail.

Pasted code stays in the browser. Nothing is sent or saved.

### Files

`src/experiments/spacing/`:

| File | Job |
| --- | --- |
| `frame.ts` | Build the safe frame |
| `trace.ts` | Find the declaration behind each value |
| `areas.ts` | Work out where each gap and padding area is |
| `scale.ts` | Read the scale, find the nearest or next token |
| `edits.ts` | Apply changes, undo, redo |
| `output.ts` | Write the changed CSS |
| `ui.ts` | Overlay, dragging, list and buttons |

**Reuse from the canvas:** `geometry.ts` as it is, plus the patterns for gestures, one draw per frame and keyboard commands. Its store and snapping are built around rectangles, so this gets its own small versions instead of bending those.

## Constraints

- Plain TypeScript and the DOM. No new packages. The CSS libraries in the risk test don't ship with the site.
- WCAG 2.1 AA, reduced motion respected, no page overflow at 320px.
- Current Chrome, Firefox and Safari.
- The repo and page are public: no private details in code, copy, samples or commits.
- It's a separate experiment that needs the canvas code, so the canvas goes first.

## Build order

1. **Second risk: the drag.** Done, see "Drag test".
2. Tracing, scale and safe frame, with the cases above as permanent tests.
3. Edits, undo, Fix all and Copy CSS.
4. Panel, keyboard, screen reader text and phone layout.
5. Measure, polish and write it up.

## Done when

- Every hand-written case passes in Chrome. Firefox passes all but the known one, which shows the "can't find" message.
- Pasting the copied CSS after the original gives the same spacing as the canvas, for the sample card and a Bootstrap sample.
- The sample can be fixed from start to finish with only the keyboard, and on a phone.
- The frame goal is measured, and the result is published either way.
