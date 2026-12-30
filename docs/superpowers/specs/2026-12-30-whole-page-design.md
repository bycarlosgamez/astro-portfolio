# Build a folder an AI can follow, part 2: a whole page

Approved 30 December 2026. Continues `2026-12-30-build-together-design.md`, whose rules all still hold: one small action at a time, one solid button on screen, you make the files yourself, and what an AI misses is "may".

## Why

Part 1 ends with one button. In a real project the design system already has values and components in code, and the job is to **use** them. Part 2 shows how the same folder grows to do that, so people can start with the system they have.

It replaces the older idea for part 2, a page review in numbered folders. That taught a way to organise steps, not a design system.

## The job

"Build our booking page." It's the same question in all of part 2.

| Step | What may go wrong | What you add |
|---|---|---|
| 4. Keep each value in one place | It types the colour by hand and picks its own spaces | `tokens.css` has the values, `DESIGN.md` says when to use each name |
| 5. Use the real parts | It makes a new button instead of using yours | The code of the parts, and in each `.md`: where the code is, when to use it and when not to |
| 6. Check before it's done | It looks finished, but the error message or the keyboard focus is missing | `review.md`: what to check first |

Three things stay apart: the values, the rules for using them, and the code.

## How it works

- Part 1 still ends with the button and the download. Part 2 is a choice there: an outlined button beside the solid "Download your folder".
- The end of part 2 has the download again, with everything made so far.
- A line can take the place of another one. The old line is crossed out until you press the button. That's how `#a63d24` leaves `DESIGN.md`: a value is only written once.
- Files can point from any file, not only from `AGENTS.md`. `DESIGN.md` points to `tokens.css`.
- The page the AI made is drawn with its measures beside it: first numbers, then the names of the tokens.

- Files are listed in the order they were made, folders too, so the numbers always go down.

## The finished folder

"See the finished folder" is on the first screen and under the steps. It shows the folder as it is at the end, what each file and folder is for, the order the AI opens them in, and a download. Your own folder waits where you left it. It's made from the same steps, so the two can't differ.

## The ending

Four rules for when it grows, also beside the finished folder:

- It keeps guessing the same thing? Write it in a file, and point to it.
- Many of the same thing? A folder, with one file for each.
- One thing has to come before another, and someone checks in between? Numbered folders.
- A value used twice? Give it a name, and write it once.

## Tried in a real AI tool

Step 4, 30 December 2026, one run each in Claude Code, asking for the booking page:

- Without `tokens.css`: many different spaces, each picked by the AI.
- With it: the AI opened `tokens.css` third, after `DESIGN.md`, and used `--space-small`, `--space-large` and `--color-main`. The greys, font and corners were still its own choice, and it said so.
- With all six steps, one run: it opened `review.md` last, linked to `src/button.css`, and added a message for mistakes. The run after step 4 had no message. Both had a keyboard focus.

## Status

All six steps are built. Published 30 December 2026. Someone new to this still has to try it.
