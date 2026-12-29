import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fitRect,
  intersects,
  rectFromPoints,
  resizeRect,
  screenToWorld,
  unionRects,
  worldToScreen,
  zoomAt,
} from '../../src/experiments/canvas/geometry.ts';

test('zoomAt keeps the point under the pointer still', () => {
  const cam = { x: 30, y: -20, zoom: 1.5 };
  const p = { x: 400, y: 250 };
  const a = screenToWorld(p, cam);
  const b = screenToWorld(p, zoomAt(cam, p, 3));
  assert.ok(Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9);
});

test('zoom is clamped', () => {
  const cam = { x: 0, y: 0, zoom: 1 };
  assert.equal(zoomAt(cam, { x: 0, y: 0 }, 99).zoom, 8);
  assert.equal(zoomAt(cam, { x: 0, y: 0 }, 0).zoom, 0.1);
});

test('worldToScreen and screenToWorld undo each other', () => {
  const cam = { x: 12, y: -7, zoom: 2 };
  assert.deepEqual(screenToWorld(worldToScreen({ x: 5, y: 9 }, cam), cam), { x: 5, y: 9 });
});

test('resizing past the minimum keeps the opposite edge fixed', () => {
  const r = { x: 10, y: 10, w: 50, h: 50 };
  assert.deepEqual(resizeRect(r, 'w', 100, 0), { x: 52, y: 10, w: 8, h: 50 });
  assert.deepEqual(resizeRect(r, 'se', -100, 5), { x: 10, y: 10, w: 8, h: 55 });
});

test('a box drawn backwards is still a valid box', () => {
  assert.deepEqual(rectFromPoints({ x: 9, y: 8 }, { x: 1, y: 2 }), { x: 1, y: 2, w: 8, h: 6 });
});

test('fitRect centres the content inside the padding', () => {
  const cam = fitRect({ x: 0, y: 0, w: 100, h: 50 }, { w: 300, h: 300 }, 50);
  assert.deepEqual(cam, { x: 50, y: 100, zoom: 2 });
});

test('unionRects covers everything, and nothing gives null', () => {
  assert.equal(unionRects([]), null);
  assert.deepEqual(
    unionRects([{ x: 0, y: 0, w: 10, h: 10 }, { x: -5, y: 20, w: 5, h: 5 }]),
    { x: -5, y: 0, w: 15, h: 25 },
  );
});

test('intersects needs a real overlap', () => {
  const a = { x: 0, y: 0, w: 10, h: 10 };
  assert.equal(intersects(a, { x: 9, y: 9, w: 5, h: 5 }), true);
  assert.equal(intersects(a, { x: 20, y: 0, w: 5, h: 5 }), false);
});
