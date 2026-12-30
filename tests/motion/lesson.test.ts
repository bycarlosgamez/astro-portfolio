import assert from 'node:assert/strict';
import test from 'node:test';
import { codeFor, cssFor, dotsOf, FINISHED, goal, LAST, LEVELS, matches, open, progress, scoped, START, textOf, yours } from '../../src/experiments/motion/lesson.ts';

test('every level starts wrong, has one right answer, and explains every wrong one', () => {
  LEVELS.forEach(({ key, options }, i) => {
    const state = open(i + 1);
    assert.ok(state.pick in options && !matches(state), key);
    assert.deepEqual(Object.keys(options).filter((pick) => matches({ ...state, pick })), [FINISHED[key]]);
    for (const [pick, says] of Object.entries(options)) assert.equal(Boolean(says), pick !== FINISHED[key], pick);
  });
});

test('a level changes one value, and the answer is where the next level starts', () => {
  LEVELS.forEach(({ key }, i) => {
    const state = open(i + 1);
    const [now, then] = [yours(state), goal(state)];
    assert.deepEqual(Object.keys(now).filter((one) => now[one as 'end'] !== then[one as 'end']), [key]);
    assert.equal(codeFor(i + 1, now).flatMap(({ parts }) => parts).filter((part) => typeof part !== 'string').length, 1);
    assert.deepEqual(yours({ ...state, pick: FINISHED[key] }), then);
    if (LEVELS[i + 1]) assert.deepEqual(yours(open(i + 2)), then);
  });
  assert.deepEqual(yours(open(LAST)), FINISHED);
  assert.deepEqual(yours(START), FINISHED);
});

test('the finished code', () => {
  assert.equal(cssFor(LAST, FINISHED), `/* off: where it starts */
.knob {
  translate: 0px;
  transition: translate 300ms ease-out;
}
/* on: where it ends */
.on .knob {
  translate: 200px;
}
/* for people who ask for less motion */
@media (prefers-reduced-motion: reduce) {
  .knob { transition: none; }
}`);
  assert.equal(codeFor(1, yours(open(1))).map(textOf).some((line) => /transition/.test(line)), false);
});

test('each switch only gets its own code', () => {
  const css = scoped(cssFor(5, FINISHED), 'yours', true);
  assert.equal(css.match(/\.knob/g)!.length, css.match(/\[data-side='yours'\](\.on)? \.knob/g)!.length);
  assert.match(css, /@media all/);
  assert.match(css, /\[data-side='yours'\]\.on \.knob/);
});

test('the dots show the speed', () => {
  const gaps = (ease: 'linear' | 'ease-out' | 'ease-in') => { const dots = dotsOf({ ...FINISHED, ease }).map(({ x }) => x); assert.deepEqual([dots.length, dots[0], dots.at(-1)], [7, 0, 200]); return dots.slice(1).map((x, i) => x - dots[i]!); };
  for (const gap of gaps('linear')) assert.ok(Math.abs(gap - 200 / 6) < 1e-9);
  assert.deepEqual(gaps('ease-out'), [...gaps('ease-out')].sort((a, b) => b - a));
  assert.deepEqual(gaps('ease-in'), [...gaps('ease-in')].sort((a, b) => a - b));
  assert.equal(dotsOf({ ...FINISHED, what: 'opacity' }).length, 2);
  assert.ok(progress('ease-out', 0.25) > 0.35);
});
