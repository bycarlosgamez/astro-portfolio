import assert from 'node:assert/strict';
import test from 'node:test';
import { act, ACTIONS, actionOf, back, codeFor, compare, END, explain, isEnd, momentsOf, next, progress, settingsAfter, settingsOf, START, textOf, type State } from '../../src/experiments/motion/lesson.ts';

const forward = (state: State) => (state.done ? next(state) : act(state));
const all = () => { const states = [START]; while (!isEnd(states.at(-1)!)) states.push(forward(states.at(-1)!)); return states; };
const text = (state: State) => codeFor(settingsOf(state)).map(textOf).join('\n');

test('the code grows from two rules to the whole movement', () => {
  assert.doesNotMatch(text(START), /transition/);
  assert.match(text(all()[3]!), /transition:\n {4}opacity 240ms linear,\n {4}translate 240ms linear;/);
  assert.match(text(END), /translate 240ms ease-out;/);
  assert.match(text(END), /@media \(prefers-reduced-motion: reduce\) \{\n {2}\.menu \{ transition: none; \}\n\}$/);
  assert.equal(text(all().at(-1)!), text(END));
});

test('going back undoes exactly one thing', () => {
  const states = all();
  for (let i = states.length - 1; i > 0; i--) assert.deepEqual(back(states[i]!), states[i - 1]);
  assert.equal(back(START), START);
});

test('a change shows what goes and what comes, and nothing else moves', () => {
  const changes = all().filter((state) => actionOf(state).kind === 'change' && !state.done).map((state) => {
    const list = compare(codeFor(settingsOf(state)), codeFor(settingsAfter(state)));
    assert.deepEqual(list.filter(({ is }) => is !== 'new').map(({ line }) => textOf(line)), codeFor(settingsOf(state)).map(textOf));
    assert.deepEqual(list.filter(({ is }) => is !== 'old').map(({ line }) => textOf(line)), codeFor(settingsAfter(state)).map(textOf));
    return ['old', 'new'].map((kind) => list.filter(({ is }) => is === kind).length);
  });
  assert.deepEqual(changes, [[0, 3], [2, 2], [0, 4]]);
});

test('the drawing: same start and end, and the steps show the speed', () => {
  const steps = (ease: 'linear' | 'ease-out' | 'ease-in') => { const list = momentsOf({ ms: 240, ease, moves: true, less: false }).map(({ done }) => done); assert.deepEqual([list.length, list[0], list.at(-1)], [7, 0, 1]); return list.slice(1).map((one, i) => one - list[i]!); };
  for (const step of steps('linear')) assert.ok(Math.abs(step - 1 / 6) < 1e-9);
  assert.deepEqual(steps('ease-out'), [...steps('ease-out')].sort((a, b) => b - a));
  assert.deepEqual(steps('ease-in'), [...steps('ease-in')].sort((a, b) => a - b));
  assert.ok(progress('ease-out', 0.25) > 0.35 && progress('ease-in', 0.25) < 0.15);
  assert.equal(momentsOf(settingsOf(START)).length, 2);
});

test('every word in the code is explained', () => {
  for (const part of codeFor(settingsOf(END)).flat()) if (typeof part !== 'string') assert.ok(explain(part.word, settingsOf(END)), part.text);
  assert.equal(ACTIONS.filter(({ kind, lesson }) => kind === 'play' && !lesson).length, 0);
});
