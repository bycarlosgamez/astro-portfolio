import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FILES, REQUESTS } from '../../src/experiments/design-system-files/files.ts';
import { readFiles, resultKey } from '../../src/experiments/design-system-files/state.ts';

const ids = FILES.map(({ id }) => id);

test('every file named anywhere is in the folder', () => {
  for (const file of FILES) for (const id of file.pointsTo) assert.ok(ids.includes(id), `${file.id} points to ${id}`);
  for (const request of REQUESTS) for (const { file } of request.path) assert.ok(ids.includes(file), `${request.id} reads ${file}`);
});

test('nothing is read out of the blue: something read earlier points to it', () => {
  for (const { id, path } of REQUESTS) {
    assert.equal(path[0]!.file, 'agents');
    path.slice(1).forEach(({ file }, i) => {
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
