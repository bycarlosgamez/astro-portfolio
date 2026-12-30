import type { Made } from './steps.ts';

/** What the AI says and makes, and what there is to learn from it. */
export type Answer = { made: Made; says: string; read: string[]; lesson: string; why: string; next?: string };
export type Action = { title: string; why: string } & (
  | { kind: 'ask'; answer: Answer }
  | { kind: 'folder' | 'file'; name: string }
  | { kind: 'lines'; file: string; lines: string[] }
);

export const QUESTION = 'Make a button for our site.';

export const WORDS: { word: string; means: string; plain?: true }[] = [
  { word: 'AI agent', plain: true, means: 'An AI that opens files and does the work, like Claude Code or Codex.' },
  { word: 'Folder', plain: true, means: 'Keeps related files together. An AI agent works inside one.' },
  { word: '.md file', means: 'Plain text with simple headings and lists. People and AI can both read it.' },
  { word: 'AGENTS.md', means: 'Says what the project is, and where things are.' },
  { word: 'DESIGN.md', means: 'Says how everything looks, like colours, type and spacing.' },
];

export const STEPS: { name: string; actions: Action[] }[] = [
  {
    name: 'Give the AI a place to start',
    actions: [
      {
        kind: 'ask', title: 'Ask for a button',
        why: 'You’re designing a site where people book classes, and you want the AI to make a button for it.',
        answer: {
          made: 'nothing', read: [], says: 'Which site? I can’t see anything about it.',
          lesson: 'The AI doesn’t know your site',
          why: 'It only knows what you give it. So let’s give it a folder it can read.',
          next: 'Next: make a folder',
        },
      },
      {
        kind: 'folder', name: 'design-system', title: 'Make a folder',
        why: 'An AI agent works inside a folder, and can open the files in it. What it should know goes in here.',
      },
      {
        kind: 'file', name: 'AGENTS.md', title: 'Add the file it looks for first',
        why: 'Many AI tools open AGENTS.md by themselves when they start. The .md at the end means it’s plain text.',
      },
      {
        kind: 'lines', file: 'AGENTS.md', lines: ['# Our design system', 'For a site where people book classes.'], title: 'Say what this is',
        why: 'Write what a new person on your team would need to know first. The # makes a line a heading.',
      },
      {
        kind: 'ask', title: 'Ask the same thing again',
        why: 'The question is the same. What’s different is that there’s a file to read now.',
        answer: {
          made: 'blue', read: ['AGENTS.md'], says: 'A site for booking classes, got it. Nothing says how it looks, so I chose blue.',
          lesson: 'It knows your site now',
          why: 'It opened AGENTS.md first. That’s the 1 beside the file. But it doesn’t know your colours, so it picked one.',
          next: 'Next: add your colour',
        },
      },
    ],
  },
  {
    name: 'Tell it your colours',
    actions: [
      {
        kind: 'file', name: 'DESIGN.md', title: 'Make a file for how things look',
        why: 'AGENTS.md says what this is. Colours are another subject, so they get their own file. Each one stays short and easy to find.',
      },
      {
        kind: 'lines', file: 'DESIGN.md', lines: ['## Colors', 'Main: #a63d24', 'For the one thing we want people to do.'], title: 'Write down your colour',
        why: 'Say what the colour is, and when to use it. With only the first, the AI has to guess where it goes.',
      },
      {
        kind: 'ask', title: 'Ask again',
        why: 'Your colour is written down now. Will the AI find it?',
        answer: {
          made: 'blue', read: ['AGENTS.md'], says: 'I opened AGENTS.md. It doesn’t mention any colours, so I chose blue.',
          lesson: 'It didn’t open DESIGN.md',
          why: 'The file is there, but nothing says so. An AI may look around and find it, or it may not. You can make sure it does.',
          next: 'Next: connect the files',
        },
      },
      {
        kind: 'lines', file: 'AGENTS.md', lines: ['', '## Where things are', '- How things look: DESIGN.md'], title: 'Connect the two files',
        why: 'In AGENTS.md, say where your colours are. That’s how files connect: one gives the name of the other.',
      },
      {
        kind: 'ask', title: 'Ask one more time',
        why: 'AGENTS.md now says where to look.',
        answer: {
          made: 'red', read: ['AGENTS.md', 'DESIGN.md'], says: 'AGENTS.md sent me to DESIGN.md. Your main colour is red.',
          lesson: 'Now it follows your files',
          why: 'First AGENTS.md, then DESIGN.md. One file says where things are, and each of the others holds one subject.',
        },
      },
    ],
  },
];

export const ACTIONS = STEPS.flatMap(({ actions }, step) => actions.map((action) => ({ ...action, step })));

/** The action on screen, whether the AI has answered it, and the name you gave the folder. */
export type State = { at: number; answered: boolean; folder: string };
export const START: State = { at: 0, answered: false, folder: '' };
export const actionOf = (state: State) => ACTIONS[state.at]!;
export const isEnd = ({ at, answered }: State) => answered && at === ACTIONS.length - 1;

/** What's wrong with a name, or '' when it's right. */
export function nameProblem(action: Action, typed: string): string {
  if (action.kind !== 'folder' && action.kind !== 'file') return '';
  const name = typed.trim();
  if (!name) return 'Type a name first.';
  if (/[/\\:]/.test(name)) return 'Leave out / \\ and : because names can’t have them.';
  if (action.kind === 'folder' || name === action.name) return '';
  if (name.toLowerCase() === action.name.toLowerCase()) return `Nearly. Use capital letters: ${action.name}`;
  if (`${name}.md`.toLowerCase() === action.name.toLowerCase()) return `Nearly. Add .md at the end: ${action.name}`;
  return `The name matters here. Type ${action.name}`;
}

/** Does the action on screen. Asking waits for you to read the answer, the others go on. */
export function act(state: State, typed = ''): State {
  const action = actionOf(state);
  if (state.answered || nameProblem(action, typed)) return state;
  if (action.kind === 'ask') return { ...state, answered: true };
  return { ...state, at: state.at + 1, ...(action.kind === 'folder' ? { folder: typed.trim() } : {}) };
}
export const next = (state: State): State => (state.answered && !isEnd(state) ? { ...state, at: state.at + 1, answered: false } : state);
/** Undoes one thing. */
export function back(state: State): State {
  if (state.answered) return { ...state, answered: false };
  if (!state.at) return state;
  const at = state.at - 1;
  return { ...state, at, answered: ACTIONS[at]!.kind === 'ask', folder: ACTIONS[at]!.kind === 'folder' ? '' : state.folder };
}

export type Line = { text: string; added: boolean };
export type View = { files: { name: string; lines: Line[] }[]; answer: Answer | null; read: string[]; pane: 'folder' | 'file' | 'ai' };

export function viewOf(state: State): View {
  const files: View['files'] = [];
  let answer: Answer | null = null;
  ACTIONS.slice(0, state.at + (state.answered ? 1 : 0)).forEach((action, i) => {
    if (action.kind === 'file') files.push({ name: action.name, lines: [] });
    if (action.kind === 'lines') {
      // The lines from just before are marked.
      files.find(({ name }) => name === action.file)!.lines.push(...action.lines.map((text) => ({ text, added: i === state.at - 1 && Boolean(text) })));
    }
    if (action.kind === 'ask') answer = action.answer;
  });
  const { kind } = actionOf(state);
  return {
    files: files.sort((a, b) => a.name.localeCompare(b.name, 'en')),
    // About to ask: the old answer goes, so the new one is clearly new.
    answer: kind === 'ask' && !state.answered ? null : answer,
    read: state.answered ? answer!.read : [],
    pane: kind === 'ask' ? 'ai' : kind === 'lines' ? 'file' : 'folder',
  };
}
