# How motion works in CSS: the task on the left, the switches on the right

30 December 2026. Changes the layout of the "How motion works in CSS" experiment. The levels, their words and their answers stay the same.

## Why

The switches and the code each share the right side with buttons, hints and feedback, so your eyes go to the left, the middle and the far right. The right side should show only what moves. Many sites that teach code put the task and the code on the left and the result on the right, so people may already know where to look.

## What you see

```
TASK + CODE            | RESULT
Level 1 of 5  [#][ ][ ][ ][ ]
Move the knob...       | Goal   (o      )
Why                    |        0---100px--
What to do             |
.on .knob {            | Yours  (o      )
  translate: [0px];    |        0---100px--
}                      |
[Try it] Play both again
Not yet. Yours stops...|
Back  See the finished code
```

- **Right:** the two switches, their names, and their rulers, bars or dots. No buttons and no sentences.
- **Left, in this order:** level, title, why, what to do, code, buttons, answer. The help for the rulers and dots moves here too.
- **Same two actions:** first you watch, then the code appears. One step shows at a time. What you saw stays above the code.
- **One main button at a time:** Play both, then Try it, then Go to level 2. After watching, Play both again is a quieter button beside it. Play slowly joins it in level 4 and at the end.
- **The list of levels** becomes one row of five boxes beside "Level 1 of 5". A screen reader still hears each level's name, and which are done.
- **Start page:** one switch on the right; Play, then Start level 1, on the left.
- **The end, and the finished code:** the parts of the code, the code and Copy the code on the left. Level 1 and Finished on the right.

## Sizes

- The left column grows from 24rem to about 30rem, so the longest line of code fits.
- The switches stay in view while the left column scrolls.
- When both columns don't fit, there's one: task, switches, then buttons, code and answer. Play both comes right under the switches. The page order is the same at every size, so the keyboard and screen readers follow what you see.
- On a phone, pressing Try it still brings the switches into view, then goes back to the answer.

## Approaches

1. **Two columns (picked).** You read, write, press and get the answer in one place. The column gets long by level 5, so the switches stay in view.
2. **Three columns:** task, code, result. Less scrolling, but tight on a small laptop, for one value to change. The code column would be empty before you watch.
3. **Code stays on the right**, under the switches. You'd write on one side and press on the other.

## Not changing

The five levels, the texts, the checking of answers, the address, and the other experiments. No new packages.

## Done when

- At 1280 and 1440 wide, the right side has only switches and their measures.
- Nothing is wider than the screen at 320 px, and it works with large text, by keyboard, and with less motion.
- The browser tests are updated for the new layout and pass, and so do the unit tests.
- It has been reviewed with `/impeccable:impeccable`, and what matters is fixed.
- Carlos has seen it in the preview. Nothing is published before he says so.

## Left to the builder

The exact column width, where two columns become one, and the spacing.
