import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FILES, REQUESTS, pathOf } from '../../src/experiments/design-system-files/files.ts';
import { foundThrough, readFiles, resultKey } from '../../src/experiments/design-system-files/state.ts';

const ids = FILES.map(({ id }) => id);

test('every file named anywhere is in the folder', () => {
  for (const file of FILES) for (const id of file.pointsTo) assert.ok(ids.includes(id), `${file.id} points to ${id}`);
  for (const request of REQUESTS) for (const { file } of request.path) assert.ok(ids.includes(file), `${request.id} reads ${file}`);
});

test('nothing is read out of the blue: the tool finds it by itself, or something read earlier points to it', () => {
  for (const { id, path } of REQUESTS) {
    assert.equal(path[0]!.file, 'agents');
    path.slice(1).forEach(({ file }, i) => {
      if (FILES.find((one) => one.id === file)!.byItself) return;
      const earlier = path.slice(0, i + 1).map((step) => FILES.find((one) => one.id === step.file)!);
      assert.ok(earlier.some(({ pointsTo }) => pointsTo.includes(file)), `${id}: what leads to ${file}?`);
    });
  }
});

test('every file on a path has a result without it', () => {
  for (const { path, results } of REQUESTS) {
    assert.deepEqual(Object.keys(results).sort(), ['all', ...path.map(({ file }) => file)].sort());
  }
});

test('a missing file is skipped, and without the entry file nothing is found', () => {
  const button = REQUESTS[0]!;
  assert.deepEqual(readFiles(button, null), ['agents', 'design', 'button']);
  assert.deepEqual(readFiles(button, 'design'), ['agents', 'button']);
  assert.deepEqual(readFiles(button, 'agents'), []);
  assert.deepEqual([resultKey(button, null), resultKey(button, 'design'), resultKey(button, 'card')], ['all', 'design', 'all']);
});

test('a skill is found by its description, so a review survives without the entry file', () => {
  const review = REQUESTS.find(({ id }) => id === 'review')!;
  assert.deepEqual(readFiles(review, null), ['agents', 'review', 'design', 'button', 'field']);
  assert.deepEqual(readFiles(review, 'agents'), ['review', 'design', 'button', 'field']);
  assert.deepEqual(readFiles(review, 'review'), ['agents', 'design', 'button', 'field']);
});

test('changing a colour needs two files, and nothing is found without the first', () => {
  const colour = REQUESTS.find(({ id }) => id === 'colour')!;
  assert.deepEqual([readFiles(colour, null), readFiles(colour, 'agents'), readFiles(colour, 'design')], [['agents', 'design'], [], ['agents']]);
});

test('it says which file led to another', () => {
  const [button, , review] = REQUESTS as [typeof REQUESTS[0], typeof REQUESTS[0], typeof REQUESTS[0]];
  assert.equal(foundThrough(button!, 'design'), 'agents');
  assert.equal(foundThrough(review!, 'design'), 'review');
  assert.equal(foundThrough(review!, 'card'), 'agents');
  assert.equal(foundThrough(button!, 'agents'), null);
  assert.equal(foundThrough(review!, 'review'), null);
});

test('skills are where Claude Code looks for them', () => {
  for (const file of FILES.filter(({ name }) => name.endsWith('SKILL.md'))) assert.match(pathOf(file), /^\.claude\/skills\/[a-z-]+\/SKILL\.md$/);
});
