import test from 'node:test';
import assert from 'node:assert/strict';
import { commandFor } from '../../src/experiments/canvas/keyboard.ts';

const press = (key: string, held: Partial<Record<'shiftKey' | 'altKey' | 'ctrlKey' | 'metaKey', boolean>> = {}) =>
  commandFor({ key, shiftKey: false, altKey: false, ctrlKey: false, metaKey: false, ...held });

test('every key in the design maps to its command', () => {
  assert.deepEqual(press('n'), { type: 'cycle', step: 1, add: false });
  assert.deepEqual(press('p'), { type: 'cycle', step: -1, add: false });
  assert.deepEqual(press('N', { shiftKey: true }), { type: 'cycle', step: 1, add: true });
  assert.deepEqual(press('P', { shiftKey: true }), { type: 'cycle', step: -1, add: true });
  assert.deepEqual(press('N'), { type: 'cycle', step: 1, add: false }); // Caps Lock
  assert.deepEqual(press('ArrowLeft'), { type: 'arrow', dx: -1, dy: 0, resize: false });
  assert.deepEqual(press('ArrowDown', { shiftKey: true }), { type: 'arrow', dx: 0, dy: 10, resize: false });
  assert.deepEqual(press('ArrowRight', { altKey: true }), { type: 'arrow', dx: 1, dy: 0, resize: true });
  assert.deepEqual(press('ArrowUp', { altKey: true, shiftKey: true }), { type: 'arrow', dx: 0, dy: -10, resize: true });
  for (const [key, type] of [
    ['Delete', 'delete'], ['Backspace', 'delete'], ['+', 'zoomIn'], ['=', 'zoomIn'], ['-', 'zoomOut'],
    ['0', 'zoomReset'], ['1', 'fit'], ['Escape', 'clear'],
  ] as const) assert.deepEqual(press(key), { type }, key);
  for (const held of [{ ctrlKey: true }, { metaKey: true }]) {
    assert.deepEqual(press('a', held), { type: 'selectAll' });
    assert.deepEqual(press('z', held), { type: 'undo' });
    assert.deepEqual(press('Z', { ...held, shiftKey: true }), { type: 'redo' });
  }
});

test('browser shortcuts and other keys are left alone', () => {
  assert.equal(press('n', { ctrlKey: true }), null);
  assert.equal(press('r', { metaKey: true }), null);
  assert.equal(press('+', { metaKey: true }), null);
  assert.equal(press('0', { ctrlKey: true }), null);
  assert.equal(press('ArrowLeft', { metaKey: true }), null);
  assert.equal(press('n', { altKey: true }), null);
  assert.equal(press('Tab'), null);
  assert.equal(press('x'), null);
});
