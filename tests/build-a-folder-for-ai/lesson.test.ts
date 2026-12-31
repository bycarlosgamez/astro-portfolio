import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { ABOUT, act, ACTIONS, actionOf, back, END, filesToTake, isEnd, isStop, nameProblem, next, START, viewOf, type State, restore } from '../../src/experiments/build-a-folder-for-ai/lesson.ts';
import { zip } from '../../src/experiments/build-a-folder-for-ai/zip.ts';

const nameFor = (state: State) => { const action = actionOf(state); return 'name' in action ? action.name : ''; };
const forward = (state: State) => (state.answered ? next(state) : act(state, nameFor(state)));
const all = () => { const states = [START]; while (!isEnd(states.at(-1)!)) states.push(forward(states.at(-1)!)); return states; };

test('it goes from nothing to the right button, then to a page with your values', () => {
  const answers = all().filter(({ answered }) => answered).map((state) => [viewOf(state).answer!.made, viewOf(state).read]);
  assert.deepEqual(answers, [['nothing', []], ['blue', ['AGENTS.md']], ['blue', ['AGENTS.md']], ['red', ['AGENTS.md', 'DESIGN.md']], ['right', ['AGENTS.md', 'DESIGN.md', 'components/button.md']],
    ['page-typed', ['AGENTS.md', 'DESIGN.md', 'components/button.md']], ['page-tokens', ['AGENTS.md', 'DESIGN.md', 'components/button.md', 'tokens.css']],
    ['page-parts', ['AGENTS.md', 'DESIGN.md', 'components/button.md', 'tokens.css', 'src/button.css']], ['page-checked', ['AGENTS.md', 'DESIGN.md', 'components/button.md', 'tokens.css', 'src/button.css', 'review.md']]]);
  assert.deepEqual(all().filter(isStop).map((state) => viewOf(state).answer!.made), ['right', 'page-checked']);
});

test('going back undoes exactly one thing, all the way to the start', () => {
  const states = all();
  for (let i = states.length - 1; i > 0; i--) assert.deepEqual(viewOf(back(states[i]!)), viewOf(states[i - 1]!));
  assert.deepEqual(back(states[3]!), states[2]);
  assert.equal(back(START), START);
});

test('the AI only opens files that exist and that something points to', () => {
  for (const state of all().filter(({ answered }) => answered)) {
    const { files, read } = viewOf(state);
    read.forEach((path, i) => {
      const file = files.find((one) => one.path === path)!;
      assert.ok(file);
      // A file it opened before gives the name of the file, or of the folder it's in.
      const before = files.filter((one) => read.slice(0, i).includes(one.path)).flatMap(({ lines }) => lines);
      if (i) assert.ok(before.some(({ text }) => text.endsWith(file.path) || (file.inside && text.endsWith(`${file.inside}/`))));
    });
  }
});

test('names: the first folder is yours, the others are not', () => {
  const [components, button] = ['components', 'button.md'].map((name) => ACTIONS.find((action) => 'name' in action && action.name === name)!);
  assert.match(nameProblem(components!, 'Components'), /small letters/);
  assert.match(nameProblem(components!, 'parts'), /Type components/);
  assert.match(nameProblem(button!, 'Button.md'), /small letters/);
  assert.match(nameProblem(button!, 'button'), /Add \.md/);
  for (const bad of ['..', '.hidden', 'a?b', 'a\\b']) assert.ok(nameProblem(ACTIONS[1]!, bad), bad);
  const [folder, file] = [ACTIONS[1]!, ACTIONS[3]!];
  assert.equal(nameProblem(folder, ' My system '), '');
  assert.match(nameProblem(folder, '  '), /Type a name/);
  assert.match(nameProblem(folder, 'a/b'), /Leave out/);
  assert.equal(nameProblem(file, 'AGENTS.md '), '');
  assert.match(nameProblem(file, 'agents.md'), /capital letters/);
  assert.match(nameProblem(file, 'agents'), /Add \.md/);
  assert.match(nameProblem(file, 'README.md'), /Type AGENTS\.md/);
  const state = next(act(START));
  assert.equal(act(state, ''), state);
  assert.equal(act(state, 'My system').folder, 'My system');
});

test('only the lines you just added are marked, and an old answer goes before you ask again', () => {
  const states = all();
  const marked = states.map((state) => viewOf(state).files.flatMap(({ lines }) => lines.filter(({ added }) => added).map(({ text }) => text)));
  assert.equal(marked.filter((lines) => lines.length).length, 19);
  for (const state of states) if (actionOf(state).kind === 'ask' && !state.answered) assert.equal(viewOf(state).answer, null);
});

test('a value is only written once, and every name that is used exists', () => {
  const text = (state: State, path: string) => viewOf(state).files.find((one) => one.path === path)!.lines.map(({ text }) => text).join('\n');
  const end = all().at(-1)!;
  const everything = viewOf(end).files.map(({ path }) => text(end, path)).join('\n');
  assert.equal(everything.split('#a63d24').length, 2);
  const names = [...text(end, 'tokens.css').matchAll(/(--[\w-]+):/g)].map(([, name]) => name);
  assert.deepEqual([...new Set(text(end, 'DESIGN.md').match(/--[\w-]+/g))].sort(), names.sort());
  assert.match(text(end, 'DESIGN.md'), /^## Colors\nMain: --color-main\nFor the one thing/);
  const tokens = ACTIONS.find((action) => 'name' in action && action.name === 'tokens.css')!;
  assert.match(nameProblem(tokens, 'Tokens.css'), /small letters/);
  assert.match(nameProblem(tokens, 'tokens'), /Add \.css/);
});

test('the finished folder is what the steps make, and says what everything in it is for', () => {
  assert.deepEqual(viewOf(END), viewOf(all().at(-1)!));
  const { files, folders } = viewOf(END);
  assert.deepEqual(Object.keys(ABOUT).sort(), [...folders, ...files.map(({ path }) => path)].sort());
});

test('the download is what you made, in a folder with your name for it', () => {
  let state = START;
  while (!isEnd(state)) state = state.answered ? next(state) : act(state, actionOf(state).kind === 'folder' && !state.folder ? 'Mi diseño' : nameFor(state));
  const file = join(mkdtempSync(join(tmpdir(), 'folder-')), 'folder.zip');
  writeFileSync(file, zip(filesToTake(state)));
  assert.match(execFileSync('unzip', ['-t', file], { encoding: 'utf8' }), /No errors detected/);
  assert.deepEqual(filesToTake(state).map(({ path }) => path), ['AGENTS.md', 'DESIGN.md', 'components/button.md', 'tokens.css', 'src/button.css', 'review.md', 'CLAUDE.md'].map((path) => `Mi diseño/${path}`));
  const words = (path: string) => filesToTake(state).find((one) => one.path.endsWith(path))!.text;
  assert.match(words('AGENTS.md'), /## Where things are\n- How things look: DESIGN\.md\n- How to use each part: components\/\n- Before you finish: review\.md\n$/);
  assert.match(execFileSync('unzip', ['-p', file, '*/button.md'], { encoding: 'utf8' }), /“Book a class”, not “Submit”/);
});

test('a saved place comes back, and one that makes no sense does not', () => {
  const made = { at: 6, answered: false, folder: 'My system' };
  assert.deepEqual(restore(JSON.stringify(made)), made);
  assert.deepEqual(restore('{"at":0,"answered":true,"folder":""}'), { at: 0, answered: true, folder: '' });
  for (const bad of [null, '', '{', 'null', '3', '{"at":999,"answered":false,"folder":"a"}', '{"at":-1}', '{"at":6,"answered":false,"folder":""}', '{"at":6,"answered":false,"folder":"a/b"}']) assert.equal(restore(bad), null, String(bad));
  assert.equal(restore('{"at":6,"answered":"yes","folder":"a"}')?.answered ?? false, false);
});
