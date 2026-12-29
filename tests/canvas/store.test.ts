import test from 'node:test';
import assert from 'node:assert/strict';
import { wheelPixels } from '../../src/experiments/canvas/geometry.ts';
import { CHAIR, extraObjects } from '../../src/experiments/canvas/scene.ts';
import { createStore, type Store } from '../../src/experiments/canvas/store.ts';

const seat = CHAIR.find((o) => o.id === 'seat')!;
const moveSeat = (store: Store, x: number) =>
  store.update(new Map([['seat', { x, y: seat.y, w: seat.w, h: seat.h }]]));
const nudge = (store: Store, key?: string, now?: number) =>
  store.edit((os) => os.map((o) => (o.id === 'seat' ? { ...o, x: o.x + 1 } : o)), key, now);

test('the chair has the ten parts from the design', () => {
  assert.equal(CHAIR.length, 10);
  assert.deepEqual(seat, { id: 'seat', label: 'Seat', x: -12, y: 220, w: 264, h: 28 });
  assert.equal(CHAIR[0]!.id, 'left-post');
});

test('extra objects are the same every time, with unique ids', () => {
  assert.deepEqual(extraObjects(500), extraObjects(500));
  assert.equal(new Set(extraObjects(500).map((o) => o.id)).size, 500);
});

test('a long drag is one undo step', () => {
  const store = createStore(CHAIR);
  store.begin();
  for (let i = 1; i <= 50; i++) moveSeat(store, seat.x + i);
  store.end();
  assert.equal(store.get().objects.find((o) => o.id === 'seat')!.x, seat.x + 50);
  assert.equal(store.undo(), true);
  assert.deepEqual(store.get().objects, CHAIR);
  assert.equal(store.canUndo(), false);
});

test('a gesture that changes nothing adds no step', () => {
  const store = createStore(CHAIR);
  store.begin();
  store.end();
  assert.equal(store.canUndo(), false);
  store.begin();
  moveSeat(store, 99);
  moveSeat(store, seat.x);
  store.end();
  assert.equal(store.canUndo(), false);
});

test('cancel restores the start', () => {
  const store = createStore(CHAIR);
  store.begin();
  moveSeat(store, 99);
  store.cancel();
  assert.equal(store.get().objects, CHAIR);
  assert.equal(store.gestureActive(), false);
});

test('undo during a gesture cancels it first', () => {
  const store = createStore(CHAIR);
  store.begin();
  moveSeat(store, 99);
  store.undo();
  assert.deepEqual(store.get().objects, CHAIR);
  assert.equal(store.gestureActive(), false);
  assert.equal(store.canRedo(), false);
});

test("quick nudges group, slow ones don't", () => {
  const store = createStore(CHAIR);
  for (const now of [0, 400, 1000]) nudge(store, 'nudge', now);
  assert.equal(store.undo(), true);
  assert.equal(store.undo(), true);
  assert.equal(store.undo(), false);
  assert.deepEqual(store.get().objects, CHAIR);
});

test('undoing a delete restores order and selection', () => {
  const store = createStore(CHAIR);
  store.select(['apron', 'stretcher'], 'stretcher');
  store.edit((os) => os.filter((o) => !store.get().selection.has(o.id)));
  assert.equal(store.get().objects.length, 8);
  assert.equal(store.get().selection.size, 0);
  assert.equal(store.get().activeId, null);
  store.undo();
  assert.deepEqual(store.get().objects, CHAIR);
  assert.deepEqual([...store.get().selection], ['apron', 'stretcher']);
  assert.equal(store.get().activeId, 'stretcher');
});

test('a new edit clears redo', () => {
  const store = createStore(CHAIR);
  nudge(store);
  store.undo();
  assert.equal(store.canRedo(), true);
  nudge(store);
  assert.equal(store.canRedo(), false);
});

test('history keeps 100 steps', () => {
  const store = createStore(CHAIR);
  for (let i = 0; i < 120; i++) nudge(store);
  let steps = 0;
  while (store.undo()) steps++;
  assert.equal(steps, 100);
});

test('untouched objects keep their reference', () => {
  const store = createStore(CHAIR);
  store.begin();
  moveSeat(store, 50);
  store.end();
  store.get().objects.forEach((o, i) => {
    if (o.id !== 'seat') assert.equal(o, CHAIR[i]);
  });
});

test('wheel distances arrive in pixels, lines or pages', () => {
  assert.equal(wheelPixels(3, 0, 800), 3);
  assert.equal(wheelPixels(3, 1, 800), 48);
  assert.equal(wheelPixels(1, 2, 800), 800);
});

test('an edit that changes nothing adds no step', () => {
  const store = createStore(CHAIR);
  store.edit((os) => os.map((o) => o));
  assert.equal(store.canUndo(), false);
});
