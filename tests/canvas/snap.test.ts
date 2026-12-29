import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTargets, snapMove, snapResize } from '../../src/experiments/canvas/snap.ts';

const targets = buildTargets([{ x: 100, y: 0, w: 40, h: 40 }]); // xs: 100, 120, 140

test('snaps to the nearest edge or centre in range', () => {
  assert.deepEqual(snapMove({ x: 96, y: 500, w: 200, h: 10 }, targets, 6), {
    dx: 4, dy: 0, guideX: 100, guideY: null,
  });
  assert.equal(snapMove({ x: 80, y: 500, w: 10, h: 10 }, targets, 6).guideX, null);
});

test('when two matches are equally close, the lower coordinate wins', () => {
  assert.equal(snapMove({ x: 110, y: 500, w: 400, h: 10 }, targets, 10).guideX, 100);
});

test('resizing snaps only the edge being dragged', () => {
  assert.equal(snapResize({ x: 98, y: 500, w: 30, h: 10 }, 'e', targets, 6).guideX, null);
  assert.deepEqual(snapResize({ x: 98, y: 500, w: 40, h: 10 }, 'e', targets, 6), {
    dx: 2, dy: 0, guideX: 140, guideY: null,
  });
});

test('no targets means no snapping', () => {
  assert.deepEqual(snapMove({ x: 0, y: 0, w: 10, h: 10 }, buildTargets([]), 6), {
    dx: 0, dy: 0, guideX: null, guideY: null,
  });
});
