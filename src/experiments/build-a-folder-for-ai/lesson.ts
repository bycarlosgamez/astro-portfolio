/** What the AI made, drawn. The first ones are buttons, the rest are about the booking page. */
export type Made =
  | 'nothing' | 'blue' | 'red' | 'right'
  | 'page-typed' | 'page-tokens' | 'page-parts' | 'page-checked'
  | 'at-once' | 'vague' | 'notes' | 'notes-no-design' | 'notes-no-parts' | 'lost' | 'fixed';

/** What the AI says and makes, and what there is to learn from it. Without a `next`, it's a good place to stop. */
export type Answer = { made: Made; says: string; read: string[]; lesson: string; why: string; next?: string };
export type Action = { title: string; why: string } & (
  | { kind: 'ask'; answer: Answer }
  | { kind: 'open' }
  /** `inside` is the folder it goes in. Without one, it's the project folder, or a file at the top. `because` is why its name matters. */
  | { kind: 'folder' | 'file'; name: string; because: string; inside?: string }
  /** `instead` is the line that the first new one takes the place of. */
  | { kind: 'lines'; file: string; lines: string[]; instead?: string }
);

const BUTTON = 'Make a button for our site.';
const PAGE = 'Build our booking page.';

export const WORDS: { word: string; means: string; plain?: true }[] = [
  { word: 'AI agent', plain: true, means: 'An AI that opens files and does the work, like Claude Code or Codex.' },
  { word: 'Project folder', plain: true, means: 'A normal folder on your computer, with everything for one project. You open it in your AI tool.' },
  { word: '.md file', means: 'Plain text with simple headings and lists. People and AI can both read it.' },
  { word: 'AGENTS.md', means: 'Says what the project is, and where things are.' },
  { word: 'DESIGN.md', means: 'Says how everything looks, like colours, type and spacing.' },
];

/** `ask` is what you ask the AI, all through the step. */
export const STEPS: { name: string; ask: string; actions: Action[] }[] = [
  {
    name: 'Give the AI a place to start', ask: BUTTON,
    actions: [
      {
        kind: 'ask', title: 'Ask for a button',
        why: 'You’re designing a site where people book classes, and you want the AI to make a button for it.',
        answer: {
          made: 'nothing', read: [], says: 'Which site? I can’t see anything about it.',
          lesson: 'The AI doesn’t know your site',
          why: 'It only knows what you give it. So let’s make a folder it can read.',
          next: 'Next: make a folder',
        },
      },
      {
        kind: 'folder', name: 'my-site', title: 'Make a folder for your site',
        because: 'This one is just for you, so any name works.',
        why: 'It’s a normal folder on your computer, like the ones you already make. Everything for this one site goes in it.',
      },
      {
        kind: 'open', title: 'Open that folder in the AI',
        why: 'An AI tool works in the folder you open, and can read what’s inside. That makes this your project folder.',
      },
      {
        kind: 'file', name: 'AGENTS.md', title: 'Add the file it looks for first',
        because: 'AI tools look for this exact name.',
        why: 'Many AI tools open AGENTS.md by themselves when they start. It goes straight into your project folder, not into a folder inside it.',
      },
      {
        kind: 'lines', file: 'AGENTS.md', lines: ['# Class booking site', 'People find a class and book it here.'], title: 'Say what this is',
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
    name: 'Tell it your colours', ask: BUTTON,
    actions: [
      {
        kind: 'file', name: 'DESIGN.md', title: 'Make a file for how things look',
        because: 'Soon another file will point to this exact name.',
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
          why: 'First AGENTS.md, then DESIGN.md. The colour is yours now, but the words aren’t: it still says “Submit”.',
          next: 'Next: fix the words',
        },
      },
    ],
  },
  {
    name: 'Give each part its own rules', ask: BUTTON,
    actions: [
      {
        kind: 'folder', name: 'components', inside: '', title: 'Make a folder for the parts',
        because: 'AGENTS.md will point to this exact name.',
        why: 'Buttons, cards and fields are the parts of your site, often called components. Each one gets its own file, and a folder keeps them together.',
      },
      {
        kind: 'lines', file: 'AGENTS.md', lines: ['- How to use each part: components/'], title: 'Connect it, like before',
        why: 'One line for the whole folder is enough. Whatever you put in it later, the AI knows where to look.',
      },
      {
        kind: 'file', name: 'button.md', inside: 'components', title: 'Add a file for the button',
        because: 'The AI chooses which file to open by its name.',
        why: 'One file for one part. When the AI makes a button, it doesn’t have to read about cards.',
      },
      {
        kind: 'lines', file: 'components/button.md', lines: ['# Button', 'The label says what happens:', '“Book a class”, not “Submit”.'], title: 'Write the rule for its words',
        why: 'An example of what’s right, and one of what’s wrong, make a rule easy to follow.',
      },
      {
        kind: 'ask', title: 'Ask the same thing, one last time',
        why: 'Same question as at the start. The folder is what changed.',
        answer: {
          made: 'right', read: ['AGENTS.md', 'DESIGN.md', 'components/button.md'], says: 'AGENTS.md sent me to DESIGN.md for the colour, and to components for the words.',
          lesson: 'That’s your button',
          why: 'You made three files, and each one has one job: where things are, how they look, and how one part works.',
        },
      },
    ],
  },
  {
    name: 'Keep each value in one place', ask: PAGE,
    actions: [
      {
        kind: 'ask', title: 'Ask for a whole page',
        why: 'One button works. Now a bigger job in the same folder: the page where people book a class.',
        answer: {
          made: 'page-typed', read: ['AGENTS.md', 'DESIGN.md', 'components/button.md'], says: 'Here’s the page. I typed your red into it, and picked the spaces myself.',
          lesson: 'Close, but the spaces are guesses',
          why: 'Nothing says how big a space is, so the next page may get other ones. And if your red changes, you have to find every place it was typed.',
          next: 'Next: name your values',
        },
      },
      {
        kind: 'lines', file: 'DESIGN.md', instead: 'Main: #a63d24', lines: ['Main: --color-main'], title: 'Give the red a name',
        why: 'A value with a name is called a token. DESIGN.md keeps the name, and what it’s for. The value moves to a file of its own, soon.',
      },
      {
        kind: 'lines', file: 'DESIGN.md', lines: ['', '## Space and corners', 'Inside a part: --space-small', 'Between parts: --space-large', 'Corners: --corner', 'Values: tokens.css'], title: 'Name the spaces and corners too',
        why: 'A few are enough to start, each with a place to use it. The last line says which file has the values.',
      },
      {
        kind: 'file', name: 'tokens.css', title: 'Make the file for the values',
        because: 'DESIGN.md points to this exact name.',
        why: 'This one ends in .css, not .md. That’s the code that styles a page, so your site can use the values directly. Already have a file like this? Keep it, and point to it.',
      },
      {
        kind: 'lines', file: 'tokens.css', lines: [':root {', '  --color-main: #a63d24;', '  --space-small: 8px;', '  --space-large: 24px;', '  --corner: 8px;', '}'], title: 'Give each name its value',
        why: 'The name is on the left, the value on the right. If your team has variables in Figma, use the same names here.',
      },
      {
        kind: 'ask', title: 'Ask for the page again',
        why: 'The same question. Now the values have names.',
        answer: {
          made: 'page-tokens', read: ['AGENTS.md', 'DESIGN.md', 'components/button.md', 'tokens.css'], says: 'Here’s the page. I used the names in tokens.css, and wrote a new button with them.',
          lesson: 'Your values, but a new button',
          why: 'Change the red in tokens.css, and it changes everywhere. But the AI wrote its own button, and the next page may get another one. Your team already has a real one.',
          next: 'Next: use your real button',
        },
      },
    ],
  },
  {
    name: 'Use the real parts', ask: PAGE,
    actions: [
      {
        kind: 'folder', name: 'src', inside: '', title: 'Make a folder for the code',
        because: 'button.md will point to this exact name.',
        why: 'components has the rules for each part. The code goes in a folder of its own, often called src, short for source. In a real project it’s usually there already.',
      },
      {
        kind: 'lines', file: 'components/button.md', lines: ['', 'Code: src/button.css', 'Use that one, don’t make a new one.', 'Only one on each page.'], title: 'Say where the real button is',
        why: 'The same file, with three more things: where the code is, to use it, and when. That’s what a new person on your team would ask too.',
      },
      {
        kind: 'file', name: 'button.css', inside: 'src', title: 'Add the code of the button',
        because: 'button.md points to this exact name.',
        why: 'button.md is how to use the button, button.css is the button. A developer on your team may have made this one already.',
      },
      {
        kind: 'lines', file: 'src/button.css', lines: ['.button {', '  padding: var(--space-small);', '  color: white;', '  background: var(--color-main);', '  border-radius: var(--corner);', '}'], title: 'Put the button in it',
        why: 'You don’t have to write code like this yourself. Just look for the names from tokens.css: the real button uses them too.',
      },
      {
        kind: 'ask', title: 'Ask for the page again',
        why: 'The same question. Now it can find your button.',
        answer: {
          made: 'page-parts', read: ['AGENTS.md', 'DESIGN.md', 'components/button.md', 'tokens.css', 'src/button.css'], says: 'Here’s the page. button.md sent me to your button, so I used that one.',
          lesson: 'Now it’s your real button',
          why: 'Fix it once in src, and every page gets it. But is the page done? Nothing shows a mistake in the email, or where you are when you use the keyboard.',
          next: 'Next: add a last check',
        },
      },
    ],
  },
  {
    name: 'Check before it’s done', ask: PAGE,
    actions: [
      {
        kind: 'lines', file: 'AGENTS.md', lines: ['- Before you finish: review.md'], title: 'Ask for a last check',
        why: 'An AI may say it’s done when the page only looks done. AGENTS.md is read every time, so the reminder goes here.',
      },
      {
        kind: 'file', name: 'review.md', title: 'Make a file for the check',
        because: 'AGENTS.md points to this exact name.',
        why: 'The list has its own file, so AGENTS.md stays short. People can use the same list.',
      },
      {
        kind: 'lines', file: 'review.md', lines: ['# Before you finish', '- Is every value from tokens.css?', '- Is every part from src?', '- Does a mistake get a message?', '- Can you see the keyboard focus?', 'Fix it, then say what you fixed.'], title: 'Write what you always check',
        why: 'Use the things your team finds again and again. Questions work well, because each one has a clear answer.',
      },
      {
        kind: 'ask', title: 'Ask one last time',
        why: 'The same question as at the start of the page. The folder is what changed.',
        answer: {
          made: 'page-checked', read: ['AGENTS.md', 'DESIGN.md', 'components/button.md', 'tokens.css', 'src/button.css', 'review.md'], says: 'Here’s the page. review.md had two things I missed, so I added a message for mistakes and a keyboard focus.',
          lesson: 'A folder that can grow',
          why: 'Rules, values and code each have one place, with a check at the end. A new part, like a card, is one more file in components and one in src.',
        },
      },
    ],
  },
];

/** What each one is for, to read the finished folder at a glance. */
export const ABOUT: Record<string, string> = {
  'AGENTS.md': 'Where things are. The AI starts here.',
  'DESIGN.md': 'When to use each colour, space and corner',
  components: 'How to use each part',
  'components/button.md': 'What it says, when to use it, where its code is',
  'tokens.css': 'The values, each with a name',
  src: 'The code of each part',
  'src/button.css': 'The real button',
  'review.md': 'What to check before it’s done',
};

/** How to go on from here, in any project. */
export const GROW: { when: string; add: string }[] = [
  { when: 'It keeps guessing the same thing?', add: 'Write it in a file, and point to it.' },
  { when: 'Many of the same thing?', add: 'Make a folder, with one file for each.' },
  { when: 'The same value twice?', add: 'Give it a name in tokens.css.' },
  { when: 'One job before another, with a check between?', add: 'Use numbered folders, like 01_draft and 02_final.' },
];

export const ACTIONS = STEPS.flatMap(({ actions }, step) => actions.map((action) => ({ ...action, step })));

/** The action on screen, whether the AI has answered it, and the name you gave the folder. */
export type State = { at: number; answered: boolean; folder: string };
export const START: State = { at: 0, answered: false, folder: '' };
export const END: State = { at: ACTIONS.length - 1, answered: true, folder: 'my-site' };
export const actionOf = (state: State) => ACTIONS[state.at]!;
/** A place to stop, with something to download. The last one is the end. */
export const isStop = (state: State) => { const action = actionOf(state); return state.answered && action.kind === 'ask' && !action.answer.next; };
export const isEnd = ({ at, answered }: State) => answered && at === ACTIONS.length - 1;

export const isFirstFolder = (action: Action) => action.kind === 'folder' && action.inside === undefined;

/** A place that was kept, or null when it makes no sense. */
export function restore(kept: string | null): State | null {
  try {
    const { at, answered, folder } = JSON.parse(kept ?? '');
    const action = ACTIONS[at];
    if (!Number.isInteger(at) || !action) return null;
    const first = ACTIONS.findIndex(isFirstFolder);
    if (at > first && (typeof folder !== 'string' || nameProblem(ACTIONS[first]!, folder))) return null;
    return { at, answered: answered === true && action.kind === 'ask', folder: at > first ? folder : '' };
  } catch {
    return null;
  }
}

/** What's wrong with a name, or '' when it's right. */
export function nameProblem(action: Action, typed: string): string {
  if (action.kind !== 'folder' && action.kind !== 'file') return '';
  const name = typed.trim();
  if (!name) return 'Type a name first.';
  if (/[/\\:*?"<>|]/.test(name)) return 'Leave out / \\ : * ? " < > and | because names can’t have them.';
  if (name.startsWith('.')) return 'Start with a letter. A dot at the start hides it.';
  // The first folder can have any name. The others are named in the files.
  if (isFirstFolder(action) || name === action.name) return '';
  if (name.toLowerCase() === action.name.toLowerCase()) return `Nearly. Use ${action.name === action.name.toLowerCase() ? 'small' : 'capital'} letters: ${action.name}`;
  const ending = action.name.slice(action.name.lastIndexOf('.'));
  if (action.kind === 'file' && `${name}${ending}`.toLowerCase() === action.name.toLowerCase()) return `Nearly. Add ${ending} at the end: ${action.name}`;
  return `The name matters here. Type ${action.name}`;
}

/** Does the action on screen. Asking waits for you to read the answer, the others go on. */
export function act(state: State, typed = ''): State {
  const action = actionOf(state);
  if (state.answered || nameProblem(action, typed)) return state;
  if (action.kind === 'ask') return { ...state, answered: true };
  return { ...state, at: state.at + 1, ...(isFirstFolder(action) ? { folder: typed.trim() } : {}) };
}
export const next = (state: State): State => (state.answered && !isEnd(state) ? { ...state, at: state.at + 1, answered: false } : state);
/** Undoes one thing. */
export function back(state: State): State {
  if (state.answered) return { ...state, answered: false };
  if (!state.at) return state;
  const at = state.at - 1;
  return { ...state, at, answered: ACTIONS[at]!.kind === 'ask', folder: isFirstFolder(ACTIONS[at]!) ? '' : state.folder };
}

export type Line = { text: string; added: boolean };
/** Files are in the order you made them, and so is `top`: the files and folders straight in your folder. `path` is from there. */
export type View = { isOpen: boolean; folders: string[]; top: string[]; files: { path: string; name: string; inside: string; lines: Line[] }[]; answer: Answer | null; read: string[]; pane: 'folder' | 'file' | 'ai' };

export function viewOf(state: State): View {
  const files: View['files'] = [];
  const folders: string[] = [];
  const top: string[] = [];
  let answer: Answer | null = null;
  ACTIONS.slice(0, state.at + (state.answered ? 1 : 0)).forEach((action, i) => {
    if (action.kind === 'folder' && !isFirstFolder(action)) folders.push(action.name);
    if ('name' in action && !isFirstFolder(action) && !action.inside) top.push(action.name);
    if (action.kind === 'file') {
      const inside = action.inside ?? '';
      files.push({ path: inside ? `${inside}/${action.name}` : action.name, name: action.name, inside, lines: [] });
    }
    if (action.kind === 'lines') {
      // The lines from just before are marked.
      const { lines } = files.find(({ path }) => path === action.file)!;
      const added = action.lines.map((text) => ({ text, added: i === state.at - 1 && Boolean(text) }));
      if (action.instead) lines.splice(lines.findIndex(({ text }) => text === action.instead), 1, added.shift()!);
      lines.push(...added);
    }
    if (action.kind === 'ask') answer = action.answer;
  });
  const { kind } = actionOf(state);
  return {
    isOpen: state.at > ACTIONS.findIndex(({ kind }) => kind === 'open'),
    folders,
    top,
    files,
    // About to ask: the old answer goes, so the new one is clearly new.
    answer: kind === 'ask' && !state.answered ? null : answer,
    read: state.answered ? answer!.read : [],
    pane: kind === 'ask' || kind === 'open' ? 'ai' : kind === 'lines' ? 'file' : 'folder',
  };
}

/** What you made, to download. CLAUDE.md is extra: it sends older versions of Claude Code to AGENTS.md. */
export const filesToTake = (state: State) => [
  ...viewOf(state).files.map(({ path, lines }) => ({ path: `${state.folder}/${path}`, text: `${lines.map(({ text }) => text).join('\n')}\n` })),
  { path: `${state.folder}/CLAUDE.md`, text: '@AGENTS.md\n' },
];
