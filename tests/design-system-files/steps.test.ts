import assert from 'node:assert/strict';
import { test } from 'node:test';
import { QUESTIONS, STEPS, type PieceId, type PlaceId } from '../../src/experiments/design-system-files/steps.ts';
import { go, isOpen, placesFor, put, START, textOf, viewOf, type State } from '../../src/experiments/design-system-files/state.ts';

const ASSETS = ['root/assets', 'assets/logo'];
const FIRST = put(START, 'agents', 'root');
const SECOND = go(FIRST, 1);

test('every piece, in every place it can go, has exactly one outcome, and one of them is best', () => {
  STEPS.forEach(({ pieces, outcomes }, at) => {
    const seen = new Set<string>();
    for (const { id: piece } of pieces) {
      for (const place of placesFor({ ...START, at }, piece)) {
        const found = outcomes.filter((one) => one.piece === piece && (!one.place || one.place === place));
        assert.equal(found.length, 1, `${piece} in ${place}`);
        seen.add(found[0]!.id);
      }
    }
    assert.equal(seen.size, outcomes.length);
    assert.equal(pieces.length, 3);
    assert.equal(outcomes.filter(({ best }) => best).length, 1);
  });
  assert.equal(QUESTIONS.length, 6);
});

test('only what is in the folder is read', () => {
  [START, SECOND].forEach((from, at) => {
    for (const { id } of STEPS[at]!.pieces) {
      for (const place of placesFor(from, id)) {
        const { rows, read } = viewOf(put(from, id, place));
        for (const row of read) assert.ok(rows.includes(row), `${id} in ${place} reads ${row}`);
      }
    }
  });
});

test('it starts with only a logo, and nothing is read', () => {
  assert.deepEqual(viewOf(START), { key: '0-start', rows: ASSETS, read: [], done: false });
});

test('the entry file only counts at the top', () => {
  const wrong = put(START, 'agents', 'assets');
  assert.deepEqual(viewOf(wrong), { key: '0-agents-in-assets', rows: [...ASSETS, 'assets/agents'], read: [], done: false });
  assert.equal(isOpen(wrong, 1), false);
  assert.deepEqual(viewOf(put(wrong, 'agents', 'root')), { key: '0-agents', rows: [...ASSETS, 'root/agents'], read: ['root/agents'], done: true });
});

test('placing another piece takes the last one out', () => {
  assert.deepEqual(viewOf(put(put(START, 'components', 'root'), 'design', 'assets')).rows, [...ASSETS, 'assets/design']);
});

test('lines go inside a file, and nothing else does', () => {
  assert.equal(put(SECOND, 'lines', 'root'), SECOND);
  assert.equal(put(SECOND, 'design', 'agents'), SECOND);
  const state = put(SECOND, 'lines', 'agents');
  assert.deepEqual(viewOf(state).rows, [...ASSETS, 'root/agents']);
  assert.ok(textOf(state, 'root/agents')!.some(({ text, added }) => added && text.includes('#a63d24')));
});

test('the entry file gains a line that points to where DESIGN.md is', () => {
  const linkOf = (place: PlaceId) => textOf(put(SECOND, 'design', place), 'root/agents')!.filter(({ added }) => added).map(({ text }) => text);
  assert.deepEqual(linkOf('root'), ['- How things look: DESIGN.md']);
  assert.deepEqual(linkOf('assets'), ['- How things look: assets/DESIGN.md']);
  assert.equal(textOf(SECOND, 'root/agents')!.some(({ added }) => added), false);
});

test('files are read in order, wherever they are', () => {
  assert.deepEqual(viewOf(put(SECOND, 'design', 'root')).read, ['root/agents', 'root/design']);
  assert.deepEqual(viewOf(put(SECOND, 'design', 'assets')).read, ['root/agents', 'assets/design']);
  assert.deepEqual(viewOf(SECOND).read, ['root/agents']);
});

test('a step opens when the ones before it are right, and closes if one is undone', () => {
  assert.equal(go(START, 1), START);
  const second = put(SECOND, 'design', 'root');
  const undone = put(go(second, 0), 'agents', 'assets');
  assert.deepEqual([isOpen(second, 1), isOpen(undone, 1), isOpen(second, STEPS.length)], [true, false, false]);
  // Put right again, the second step is as it was left.
  const back: State = go(put(undone, 'agents', 'root'), 1);
  assert.equal(viewOf(back).key, '1-design');
});

test('a folder and a picture have no text', () => {
  for (const id of ['assets/logo', 'root/components', 'output/sample'] satisfies string[]) assert.equal(textOf(START, id), null);
  const all: PieceId[] = STEPS.flatMap(({ pieces }) => pieces.map(({ id }) => id));
  assert.equal(new Set(all).size, 5);
});
