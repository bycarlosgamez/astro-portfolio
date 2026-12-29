import assert from 'node:assert/strict';
import { test } from 'node:test';
import { format, isOnScale, nearest, parseScale, step } from '../../src/experiments/spacing/scale.ts';

const { tokens } = parseScale('4 8 12 16 24', 16);

test('reads plain numbers, px, rem and commas, sorted, with zero added', () => {
  assert.deepEqual(parseScale('12, 4px 0.5rem', 16).tokens.map((t) => t.px), [0, 4, 8, 12]);
  assert.deepEqual(parseScale('4 8 12', 16).tokens.map((t) => t.px), [0, 4, 8, 12]);
});

test('reads named tokens', () => {
  const token = parseScale('--space-3: 0.75rem;', 16).tokens[1]!;
  assert.deepEqual(token, { name: '--space-3', px: 12, text: '0.75rem' });
  assert.deepEqual(parseScale('--a: 4px; --b:8px;\n--c: 12', 16).tokens.map((t) => t.name), [null, '--a', '--b', '--c']);
});

test('rem follows the root font size', () => {
  assert.equal(parseScale('1rem', 18).tokens[1]!.px, 18);
});

test('names bad entries and keeps the good ones', () => {
  const r = parseScale('4 8 twelve -3 --x: big; 1e9999', 16);
  assert.deepEqual(r.errors, ['--x: big', 'twelve', '-3', '1e9999']);
  assert.deepEqual(r.tokens.map((t) => t.px), [0, 4, 8]);
  assert.deepEqual(parseScale('  ', 16), { tokens: [{ name: null, px: 0, text: '0px' }], errors: [] });
});

test('a repeated size appears once, and a name wins', () => {
  assert.deepEqual(parseScale('8 --s: 8px; 8', 16).tokens.map((t) => t.name), [null, '--s']);
});

test('nearest: ties go to the smaller token', () => {
  assert.equal(nearest(14, tokens).px, 12);
  assert.equal(nearest(18, tokens).px, 16);
  assert.equal(nearest(1, tokens).px, 0);
  assert.equal(nearest(99, tokens).px, 24);
});

test('a match is within 0.05px', () => {
  assert.equal(isOnScale(12.04, tokens), true);
  assert.equal(isOnScale(12.06, tokens), false);
  assert.equal(isOnScale(0, tokens), true);
});

test('step moves to the next token and stops at the ends', () => {
  assert.equal(step(14, tokens, 1).px, 16);
  assert.equal(step(14, tokens, -1).px, 12);
  assert.equal(step(12.04, tokens, 1).px, 16);
  assert.equal(step(24, tokens, 1).px, 24);
  assert.equal(step(99, tokens, 1).px, 24);
  assert.equal(step(0, tokens, -1).px, 0);
});

test('format writes a variable, px or rem', () => {
  const named = parseScale('--space-3: 12px', 16).tokens[1]!;
  assert.equal(format(12, named, 'px', 16), 'var(--space-3)');
  assert.equal(format(12, null, 'px', 16), '12px');
  assert.equal(format(12, null, 'rem', 16), '0.75rem');
  assert.equal(format(0, tokens[0]!, 'rem', 16), '0rem');
});
