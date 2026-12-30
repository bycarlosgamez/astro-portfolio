# How motion works in CSS

30 December 2026. For designers who can see that a movement feels right or wrong, but can't say why, or write it. No code needed before.

## Why it changed

The first version showed code, a menu and a drawing at once. It was unclear what to do and why. Lessons that work for beginners (Flexbox Froggy, CSS Diner) put a target on the screen, ask for one small change, and answer at once. This follows them.

## How it works

- One object: a switch. Its start and end are always visible.
- **A goal to match.** Two switches, one under the other: the goal and yours. The code on the page is the code that moves yours.
- **Every level has the same two actions:** 1, watch both. 2, change what's in the box until yours matches.
- **You write the value** in the code yourself. The box starts with the value it has now, and the words there are, with their meaning, are beside it. A value the browser wouldn't understand gets a sentence on how to fix it. After two wrong tries, the answer can be shown.
- **Numbers are measured, not guessed or given.** Level 1 has a ruler under each switch, level 3 a bar that shows how long each took. Only some lines have a number. You count the steps on the goal.
- Trying a value plays both at once. Any value that works is played, not only the right one. If it doesn't match, one sentence says what's different. If it does, one sentence says why, and the next level opens.
- The second action only shows after the first. One solid button at a time.
- Left: what the level is about. Right: where you do it.
- No points, lives or timers. Nothing moves until something is pressed.
- "See the finished code" is there from the start, and keeps your place.

## Levels

1. Where it ends: `translate`.
2. What changes: `transition`.
3. How long: `300ms`.
4. How it stops: `ease-out`. Only here, dots show where the knob was every 50 ms, because the eye needs help.
5. Less motion: `prefers-reduced-motion`. Both switches act as if the device asks for it.

The end puts the first version beside yours, with the code to copy.

People who ask for less motion see no movement. From level 2, the dots show the difference instead.

Later, maybe: what's smooth to move, and `@keyframes`.
