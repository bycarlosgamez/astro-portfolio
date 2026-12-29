import assert from 'node:assert/strict';
import { test } from 'node:test';
import { notesFor, partName, plural } from '../../src/experiments/spacing/rows.ts';

test('sides that change together share a name', () => {
  assert.equal(partName(['padding-top', 'padding-right', 'padding-bottom', 'padding-left']), 'padding');
  assert.equal(partName(['padding-top', 'padding-bottom']), 'padding top and bottom');
  assert.equal(partName(['padding-left']), 'padding left');
  assert.equal(partName(['row-gap', 'column-gap']), 'gap');
  assert.equal(partName(['column-gap']), 'column gap');
});

test('counts read naturally', () => {
  assert.equal(plural(1, 'value'), '1 value');
  assert.equal(plural(4, 'value'), '4 values');
});

test('code that needs a word of explanation gets one, and ordinary code gets none', () => {
  assert.deepEqual(notesFor('<div class="a">x</div>', '.a{padding:4px;background:url(data:image/png;base64,x)}'), []);
  assert.match(notesFor('<div className="a">x</div>', '')[0]!, /JSX.*className to class/);
  assert.match(notesFor('<div class="a">x</div>', '@layer utilities{.p-4{padding:4px}}')[0]!, /Tailwind/);
  assert.match(notesFor('<div class="p-[18px]">x</div>', String.raw`.p-\[18px\]{padding:18px}`)[0]!, /Tailwind/);
  assert.match(notesFor('<img src="https://example.com/a.png">', '')[0]!, /other sites/);
  assert.match(notesFor('', '@import "https://example.com/a.css";')[0]!, /other sites/);
});
