import assert from 'node:assert/strict';
import test from 'node:test';
import { act, ACTIONS, actionOf, back, isEnd, nameProblem, next, START, viewOf, type State } from '../../src/experiments/design-system-files/lesson.ts';

const nameFor = (state: State) => { const action = actionOf(state); return 'name' in action ? action.name : ''; };
const forward = (state: State) => (state.answered ? next(state) : act(state, nameFor(state)));
const all = () => { const states = [START]; while (!isEnd(states.at(-1)!)) states.push(forward(states.at(-1)!)); return states; };

test('it goes from nothing to a red button, one thing at a time', () => {
  const answers = all().filter(({ answered }) => answered).map((state) => [viewOf(state).answer!.made, viewOf(state).read]);
  assert.deepEqual(answers, [['nothing', []], ['blue', ['AGENTS.md']], ['blue', ['AGENTS.md']], ['red', ['AGENTS.md', 'DESIGN.md']]]);
  for (const state of all().slice(1)) assert.ok(viewOf(state).files.length <= 2);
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
    read.forEach((name, i) => {
      assert.ok(files.some((file) => file.name === name));
      if (i) assert.ok(files.find((file) => file.name === read[i - 1])!.lines.some(({ text }) => text.includes(name)));
    });
  }
});

test('names: the folder is yours, the files are not', () => {
  const [folder, file] = [ACTIONS[1]!, ACTIONS[2]!];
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
  assert.equal(marked.filter((lines) => lines.length).length, 6);
  for (const state of states) if (actionOf(state).kind === 'ask' && !state.answered) assert.equal(viewOf(state).answer, null);
});
