# How motion works in CSS

Approved 30 December 2026. An experiment for designers who can see that a movement feels right or wrong, but can't say why, or write it.

## Why

Other motion tools give you sliders: you move one, and the motion changes. They don't explain the code. Here **the code is the control**, and every word in it lights up the part of the movement it's for.

The one thing to understand: you write the start and the end, and the browser draws everything between.

## How it works

- One real thing: a menu that opens. The code on the page is the code that moves it, nothing else does.
- A loop: see the problem, change the code, play it.
- **The trace.** After it plays, the movement stays as a drawing: one little menu every 40 ms, from left to right. Its height is the distance, its fill is the opacity, and the line through them is the easing. More time makes the drawing longer.
- Press a word in the code: its part of the drawing lights up, and one sentence says what it does. Some words have other values to try.
- "See the finished code" is there from the start, and keeps your place.
- One solid button at a time. Nothing moves until you press something. "Play slowly" is the same movement, eight times slower.
- For people who ask for less motion, the menu just opens, from the first step on. The trace shows the movement without moving.

## Concepts

1. Start and end: two rules. It jumps.
2. Time: `transition`, `240ms`.
3. Speed: `linear`, `ease-out`, `ease-in`. Then `prefers-reduced-motion`.
4. What to move: `translate` and `opacity`, compared with `top` and `height`. Not built.
5. More than two moments: `@keyframes`. Not built. Times as tokens come with the ending.

Springs, scroll effects and delays are left out.

## Order

1 to 3 first, to feel if the drawing explains it. Then 4 and 5.
