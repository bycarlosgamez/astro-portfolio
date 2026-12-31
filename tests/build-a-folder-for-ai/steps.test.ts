import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, posix } from 'node:path';
import { test } from 'node:test';
import { folderToTake } from '../../src/experiments/build-a-folder-for-ai/download.ts';
import { zip } from '../../src/experiments/build-a-folder-for-ai/zip.ts';
import { FINISH, STEPS } from '../../src/experiments/build-a-folder-for-ai/steps.ts';
import { END, FINISHED, go, isOpen, outcomeOf, placesFor, put, START, takeOut, textOf, treeOf, viewOf, type State } from '../../src/experiments/build-a-folder-for-ai/state.ts';

/** The state at the start of a step, with every step before it right. */
const upTo = (at: number): State => ({ ...FINISHED, at, picks: FINISHED.picks.map((pick, i) => (i < at ? pick : null)) });
const added = (state: State, path: string) => textOf(state, path)!.filter((line) => line.added).map(({ text }) => text);
/** Whether a path is a file, or a folder, in the folder. */
const has = (paths: string[], path: string) => paths.some((one) => one === path || one === `${path}/` || one.startsWith(`${path}/`));

test('every piece, in every place it can go, leads somewhere, and every outcome can be reached', () => {
  STEPS.forEach(({ pieces, outcomes }, at) => {
    const seen = new Set<string>();
    for (const { id } of pieces) {
      for (const place of placesFor(upTo(at), id)) {
        const state = put(upTo(at), id, place);
        const outcome = outcomeOf(state, at);
        assert.ok(outcome, `${id} in "${place}"`);
        seen.add(outcome.id);
        const { paths, read } = viewOf(state);
        for (const path of read) assert.ok(has(paths, path), `${outcome.id}, in "${place}", reads ${path}`);
        assert.equal(new Set(paths).size, paths.length, `${outcome.id}: nothing twice`);
      }
    }
    assert.deepEqual([...seen].sort(), outcomes.map(({ id }) => id).sort());
    assert.equal(pieces.length, 3);
    assert.equal(outcomes.filter(({ best }) => best).length, 1);
  });
  assert.equal(STEPS.length, 6);
});

test('every text file in the folder has something in it', () => {
  STEPS.forEach(({ pieces }, at) => {
    for (const { id } of pieces) {
      for (const place of placesFor(upTo(at), id)) {
        const state = put(upTo(at), id, place);
        for (const path of viewOf(state).paths) if (path.endsWith('.md')) assert.ok(textOf(state, path)?.length, path);
      }
    }
  });
});

test('it starts with only a logo, and nothing is read', () => {
  assert.deepEqual(viewOf(START), { key: '0-start', paths: ['assets/logo.svg'], read: [], done: false });
});

test('the entry file only counts at the top', () => {
  const wrong = put(START, 'agents', 'assets');
  assert.deepEqual(viewOf(wrong), { key: '0-agents-inside', paths: ['assets/logo.svg', 'assets/AGENTS.md'], read: [], done: false });
  assert.equal(isOpen(wrong, 1), false);
  assert.equal(isOpen(put(wrong, 'agents', ''), 1), true);
});

test('placing another piece takes the last one out', () => {
  assert.deepEqual(viewOf(put(put(START, 'readme', ''), 'early', 'assets')).paths, ['assets/logo.svg', 'assets/DESIGN.md']);
});

test('lines go inside a file, and nothing else does', () => {
  assert.equal(put(upTo(1), 'colours', '').picks[1], null);
  assert.equal(put(upTo(1), 'design', 'AGENTS.md').picks[1], null);
  assert.ok(added(put(upTo(1), 'colours', 'AGENTS.md'), 'AGENTS.md').includes('Main: #a63d24'));
  assert.ok(added(put(upTo(2), 'part-lines', 'DESIGN.md'), 'DESIGN.md').includes('## Button'));
  assert.ok(added(put(upTo(5), 'notes-lines', '01_review/CONTEXT.md'), '01_review/CONTEXT.md').some((text) => text.includes('Submit')));
});

test('the entry file points to each new thing, wherever it is, and only the newest line is marked', () => {
  assert.deepEqual(added(put(upTo(1), 'design', 'assets'), 'AGENTS.md'), ['- How things look: assets/DESIGN.md']);
  const parts = put(upTo(2), 'parts', '');
  assert.deepEqual(added(parts, 'AGENTS.md'), ['- How to use each part: components/']);
  assert.ok(textOf(parts, 'AGENTS.md')!.some(({ text, added: mark }) => text === '- How things look: DESIGN.md' && !mark));
});

test('a job’s instructions say where the notes go once there is a place for them', () => {
  const before = put(upTo(4), 'context', '01_review');
  assert.equal(added(before, '01_review/CONTEXT.md').length, 0);
  assert.ok(viewOf(before).paths.includes('02_fix/CONTEXT.md'));
  assert.match(textOf(before, '02_fix/CONTEXT.md')![0]!.text, /02_fix/);
  // Put in the wrong job, it's still the review's.
  assert.match(textOf(put(upTo(4), 'context', '02_fix'), '02_fix/CONTEXT.md')![0]!.text, /01_review/);
  const after = put(upTo(5), 'output', '01_review');
  assert.deepEqual(added(after, '01_review/CONTEXT.md'), ['- output/notes.md']);
  assert.deepEqual(added(after, '02_fix/CONTEXT.md'), ['- ../01_review/output/notes.md', '- output/changes.md']);
});

test('steps open one by one, close when one is undone, and are as they were when it is put right', () => {
  assert.equal(go(START, 1), START);
  const undone = put(go(FINISHED, 0), 'agents', 'assets');
  assert.deepEqual([isOpen(undone, 1), isOpen(undone, END)], [false, false]);
  assert.equal(viewOf(go(put(undone, 'agents', ''), 5)).key, '5-output');
  assert.equal(isOpen(FINISHED, END + 1), false);
});

test('the folder is listed like in an editor: folders first, then files, by name', () => {
  const names = (nodes: ReturnType<typeof treeOf>): unknown[] => nodes.map(({ name, folder, children }) => (folder ? [name, names(children)] : name));
  assert.deepEqual(names(treeOf(viewOf(FINISHED).paths)), [
    ['01_review', [['output', ['notes.md']], 'CONTEXT.md']],
    ['02_fix', [['output', []], 'CONTEXT.md']],
    ['assets', ['logo.svg']],
    ['components', ['button.md', 'card.md', 'field.md']],
    'AGENTS.md', 'DESIGN.md',
  ]);
});

test('at the end, what is taken out is gone, nothing missing is read, and it can be put back', () => {
  for (const { id, paths } of FINISH.missing) {
    const view = viewOf(takeOut(FINISHED, id));
    for (const path of paths) assert.equal(has(view.paths, path), false, path);
    for (const path of view.read) assert.ok(has(view.paths, path), `${id} reads ${path}`);
    assert.ok(has(view.paths, '01_review') && has(view.paths, '02_fix'));
    assert.equal(takeOut(takeOut(FINISHED, id), id).out, null);
  }
  for (const path of viewOf(FINISHED).read) assert.ok(has(viewOf(FINISHED).paths, path));
});

test('every path written inside the downloaded files leads to something in it', () => {
  const entries = folderToTake();
  const paths = entries.map(({ path }) => path);
  let links = 0;
  for (const { path, text } of entries.filter(({ path: one }) => one.endsWith('.md'))) {
    for (const [, link] of text.matchAll(/^- (?:[^:\n]+: )?((?:\.\.\/)?[\w./]+(?:\.\w+|\/))$/gm)) {
      const target = posix.normalize(posix.join(posix.dirname(path), link!));
      // What a job writes isn't there yet, but its folder is.
      const there = target.includes('/output/') ? `${target.split('/output/')[0]}/output` : target.replace(/\/$/, '');
      assert.ok(has(paths, there), `${path} points to ${link}`);
      links += 1;
    }
  }
  assert.ok(links >= 11, `${links} links`);
});

test('the download opens as a zip, with the same files and words', () => {
  const folder = mkdtempSync(join(tmpdir(), 'folder-'));
  try {
    const file = join(folder, 'it.zip');
    writeFileSync(file, zip(folderToTake()));
    assert.match(execFileSync('unzip', ['-t', file], { encoding: 'utf8' }), /No errors detected/);
    assert.deepEqual(execFileSync('unzip', ['-Z1', file], { encoding: 'utf8' }).trim().split('\n').sort(), folderToTake().map(({ path }) => path).sort());
    assert.match(execFileSync('unzip', ['-p', file, 'design-system/components/button.md'], { encoding: 'utf8' }), /“Book a class”, not “Submit”/);
  } finally {
    rmSync(folder, { recursive: true });
  }
});
