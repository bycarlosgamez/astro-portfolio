import assert from 'node:assert/strict';
import { test } from 'node:test';
import { QUESTIONS, ROWS, STEPS } from '../../src/experiments/design-system-files/steps.ts';
import { choose, go, isOpen, START, viewOf, type State } from '../../src/experiments/design-system-files/state.ts';

const best = (at: number) => STEPS[at]!.options.find((option) => option.best)!.id;
const play = (...picks: string[]) => picks.reduce<State>((state, pick, i) => go(choose(state, pick), i + 1), START);

test('every step has three choices and exactly one best one', () => {
  for (const { options } of STEPS) {
    assert.equal(options.length, 3);
    assert.equal(options.filter((option) => option.best).length, 1);
    assert.equal(new Set(options.map(({ id }) => id)).size, 3);
  }
  assert.equal(QUESTIONS.length, 6);
});

test('every row a choice adds or reads is one the folder can show, and only what is there is read', () => {
  STEPS.forEach((step, at) => {
    const before = STEPS.slice(0, at).reduce<State>((state, _, i) => go(choose(state, best(i)), i + 1), START);
    for (const option of step.options) {
      const { rows, read } = viewOf(choose(before, option.id));
      for (const row of rows) assert.ok(ROWS.some(({ id }) => id === row), row);
      for (const file of read) assert.ok(rows.includes(file), `${option.id} reads ${file}`);
    }
  });
});

test('it starts empty, and nothing is read', () => {
  assert.deepEqual(viewOf(START), { key: '0-start', rows: [], extra: null, read: [], done: false });
});

test('a wrong choice is shown in the folder and leaves when another is chosen', () => {
  const wrong = choose(START, 'components');
  assert.deepEqual(viewOf(wrong).rows, ['components']);
  assert.equal(viewOf(wrong).done, false);
  assert.deepEqual(viewOf(choose(wrong, 'agents')), { key: '0-agents', rows: ['agents'], extra: null, read: ['agents'], done: true });
});

test('more lines in a file add no file, and say where they are', () => {
  const state = choose(play('agents'), 'more');
  assert.deepEqual([viewOf(state).rows, viewOf(state).extra], [['agents'], 'agents']);
});

test('steps one and two end with two files, read in order', () => {
  assert.deepEqual(viewOf(choose(play('agents'), 'design')), { key: '1-design', rows: ['agents', 'design'], extra: null, read: ['agents', 'design'], done: true });
});

test('a step opens when the ones before it are done, and closes if one is undone', () => {
  assert.deepEqual([isOpen(START, 0), isOpen(START, 1)], [true, false]);
  assert.equal(go(START, 1), START);
  const second = choose(play('agents'), 'design');
  const undone = choose(go(second, 0), 'components');
  assert.deepEqual([isOpen(second, 1), isOpen(undone, 1)], [true, false]);
  // Put right again, the second step is as it was left.
  assert.equal(viewOf(go(choose(undone, 'agents'), 1)).key, '1-design');
});

test('there is no step past the last one that exists', () => {
  assert.equal(isOpen(choose(play('agents'), 'design'), STEPS.length), false);
});
