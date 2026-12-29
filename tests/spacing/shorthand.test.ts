import assert from 'node:assert/strict';
import { test } from 'node:test';
import { editFor, splitParts } from '../../src/experiments/spacing/shorthand.ts';

type Declared = Record<string, string>;
const edit = (prop: string, declared: Declared, next: string, computed: Record<string, number> = {}) => {
  const r = editFor(prop, (name) => declared[name] ?? '', computed, next);
  return r && `${r.prop}: ${r.value}`;
};

test('changes only the part that sets the side', () => {
  assert.equal(edit('padding-top', { padding: '18px' }, '16px'), 'padding: 16px');
  assert.equal(edit('padding-top', { padding: '18px 12px' }, '16px'), 'padding: 16px 12px');
  assert.equal(edit('padding-right', { padding: '18px 12px' }, '8px'), 'padding: 18px 8px');
  assert.equal(edit('padding-left', { padding: '1px 2px 3px' }, '4px'), 'padding: 1px 4px 3px');
  assert.equal(edit('padding-left', { padding: '1px 2px 3px 4px' }, '8px'), 'padding: 1px 2px 3px 8px');
  assert.equal(edit('row-gap', { gap: '14px 10px' }, '12px'), 'gap: 12px 10px');
  assert.equal(edit('column-gap', { gap: '14px' }, '12px'), 'gap: 12px');
  assert.equal(edit('padding-inline-start', { 'padding-inline': '18px' }, '16px'), 'padding-inline: 16px');
  assert.equal(edit('padding-block-end', { 'padding-block': '4px 6px' }, '8px'), 'padding-block: 4px 8px');
});

test('rewrites the whole shorthand when it uses a variable', () => {
  assert.equal(edit('padding-top', { padding: 'var(--p)' }, 'var(--s-3)'), 'padding: var(--s-3)');
  assert.equal(edit('padding-top', { padding: 'var(--y) var(--x)' }, '8px'), 'padding: 8px var(--x)');
});

test('writes the longhand when there is no shorthand', () => {
  assert.equal(edit('padding-top', { 'padding-top': 'var(--p)' }, '16px'), 'padding-top: 16px');
});

test('says which sides change together', () => {
  assert.deepEqual(editFor('padding-top', () => '18px 12px', {}, '16px')!.sides, ['padding-top', 'padding-bottom']);
  assert.deepEqual(editFor('row-gap', (p) => (p === 'gap' ? '8px' : ''), {}, '4px')!.sides, ['row-gap', 'column-gap']);
});

test('refuses one variable that holds several sizes', () => {
  const computed = { 'padding-top': 8, 'padding-right': 16, 'padding-bottom': 8, 'padding-left': 16 };
  assert.equal(edit('padding-top', { padding: 'var(--p)' }, '4px', computed), null);
  assert.equal(edit('padding-top', { padding: 'var(--p)' }, '4px', { ...computed, 'padding-right': 8, 'padding-left': 8 }), 'padding: 4px');
});

test('a plain shorthand with one side set elsewhere is still safe', () => {
  assert.equal(edit('padding-left', { padding: '18px' }, '16px', { 'padding-top': 4, 'padding-left': 18 }), 'padding: 16px');
});

test('splits at the top level only', () => {
  assert.deepEqual(splitParts('calc(1px + 2px) 8px'), ['calc(1px + 2px)', '8px']);
  assert.deepEqual(splitParts('var(--a, max(1px, 2px))  4px'), ['var(--a, max(1px, 2px))', '4px']);
});
