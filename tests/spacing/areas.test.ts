import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gapStrips } from '../../src/experiments/spacing/areas.ts';

const box = (x: number, y: number, w: number, h: number) => ({ x, y, w, h });

test('a column of three has two row gaps, counted from the top', () => {
  const strips = gapStrips([box(0, 0, 100, 20), box(0, 34, 80, 20), box(0, 68, 100, 20)], 14, 14);
  assert.deepEqual(strips, [
    { prop: 'row-gap', rect: box(0, 20, 100, 14), order: 1 },
    { prop: 'row-gap', rect: box(0, 54, 100, 14), order: 2 },
  ]);
});

test('a row of three has two column gaps, counted from the left', () => {
  const strips = gapStrips([box(0, 0, 30, 20), box(40, 5, 30, 10), box(80, 0, 30, 20)], 10, 10);
  assert.deepEqual(strips, [
    { prop: 'column-gap', rect: box(30, 0, 10, 20), order: 1 },
    { prop: 'column-gap', rect: box(70, 0, 10, 20), order: 2 },
  ]);
});

test('a wrapped row has gaps within each line and one between the lines', () => {
  const strips = gapStrips([box(0, 0, 40, 20), box(50, 0, 40, 20), box(0, 34, 40, 20), box(50, 34, 40, 20)], 14, 10);
  assert.deepEqual(strips.map((s) => [s.prop, s.rect.x, s.rect.y, s.rect.w, s.rect.h, s.order]), [
    ['column-gap', 40, 0, 10, 20, 1],
    ['column-gap', 40, 34, 10, 20, 1],
    ['row-gap', 0, 20, 90, 14, 1],
  ]);
});

test('children pushed further apart than the gap get a strip one gap wide, in the middle', () => {
  const [strip] = gapStrips([box(0, 0, 20, 10), box(80, 0, 20, 10)], 10, 10);
  assert.deepEqual(strip?.rect, box(45, 0, 10, 10));
});

test('there is nothing to draw for one child, or no children', () => {
  assert.deepEqual(gapStrips([box(0, 0, 10, 10)], 10, 10), []);
  assert.deepEqual(gapStrips([], 10, 10), []);
});

test('a gap of zero still has a place, so it can be dragged open again', () => {
  assert.deepEqual(gapStrips([box(0, 0, 10, 10), box(10, 0, 10, 10)], 10, 0), [
    { prop: 'column-gap', rect: box(10, 0, 0, 10), order: 1 },
  ]);
});

test('children with no size are ignored', () => {
  const strips = gapStrips([box(0, 0, 30, 20), box(30, 0, 0, 0), box(40, 0, 30, 20)], 10, 10);
  assert.equal(strips.length, 1);
});
