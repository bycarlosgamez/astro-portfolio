/** What the AI made, drawn: nothing, a blue button of its own, or a button in your colours. */
export type Made = 'nothing' | 'blue' | 'red';
export type RowId = 'agents' | 'design' | 'components' | 'output';

export type Result = {
  /** What happened, in one line. */
  title: string;
  made: Made;
  /** What the AI says about it. */
  says: string;
};

export type Option = Result & {
  id: string;
  name: string;
  about: string;
  best?: true;
  /** The row it adds to the folder, or the row it adds lines to. */
  adds: RowId | null;
  extra?: RowId;
  /** The files the AI opens now, in order. */
  read: RowId[];
  /** The lesson, and why. */
  lesson: string;
  why: string;
  /** The first lines of the new file, and the line it adds to AGENTS.md. */
  inside?: string;
  link?: string;
};

export type Step = { ask: string; start: Result; options: Option[] };

/** What the AI wants to know at each step, and what ends up answering it. */
export const QUESTIONS = [
  { asks: 'Where am I?', answer: 'AGENTS.md' },
  { asks: 'How should it look?', answer: 'DESIGN.md' },
  { asks: 'How does each part work?', answer: 'components/' },
  { asks: 'What comes first?', answer: '01_review/, 02_fix/' },
  { asks: 'How do I do this job?', answer: 'CONTEXT.md' },
  { asks: 'Where does my work go?', answer: 'output/' },
];

/** Every row the folder can show, in the order it shows them. */
export const ROWS: { id: RowId; name: string; about: string }[] = [
  { id: 'agents', name: 'AGENTS.md', about: 'Where things are' },
  { id: 'design', name: 'DESIGN.md', about: 'How it looks, and why' },
  { id: 'components', name: 'components/', about: 'Empty' },
  { id: 'output', name: 'output/', about: 'A finished button' },
];

const ASK = 'Make a button for our site.';

export const STEPS: Step[] = [
  {
    ask: ASK,
    start: {
      title: 'It doesn’t know where it is',
      made: 'nothing',
      says: 'Which site? This folder is empty.',
    },
    options: [
      {
        id: 'design', name: 'DESIGN.md', about: 'A file with your colours, type and spacing',
        adds: 'design', read: [],
        title: 'It still doesn’t know where it is', made: 'nothing',
        says: 'There’s a file called DESIGN.md here. Is it for this?',
        lesson: 'Good file, too early',
        why: 'It holds your rules, but nothing says what they’re for or when to use them. You’ll need it soon, just not first.',
      },
      {
        id: 'agents', name: 'AGENTS.md', about: 'A file that says what this is', best: true,
        adds: 'agents', read: ['agents'],
        title: 'Now it knows where it is', made: 'blue',
        says: 'A site for booking classes. Nothing here says how it looks, so I chose blue.',
        lesson: 'AGENTS.md points. It doesn’t hold.',
        why: 'Many AI tools open this file first, by themselves. Keep it short: what this is, and where things are.',
        inside: '# Our design system\nFor a site where people book classes.\n\n## Where things are',
      },
      {
        id: 'components', name: 'components/', about: 'A folder for buttons, cards and fields',
        adds: 'components', read: [],
        title: 'It still doesn’t know where it is', made: 'nothing',
        says: 'I found a folder with nothing in it.',
        lesson: 'A folder says nothing by itself',
        why: 'A folder only groups files. The AI needs something to read, and this one is empty.',
      },
    ],
  },
  {
    ask: ASK,
    start: {
      title: 'It knows the site, but chose its own blue',
      made: 'blue',
      says: 'Nothing here says how it looks, so I chose blue.',
    },
    options: [
      {
        id: 'more', name: 'More lines in AGENTS.md', about: 'Your colours, type and spacing, in the same file',
        adds: null, extra: 'agents', read: ['agents'],
        title: 'The colour is right, for now', made: 'red',
        says: 'I found your red in AGENTS.md.',
        lesson: 'Works now, causes trouble later',
        why: 'AI tools read AGENTS.md at the start, whatever you ask. Even to fix a typo, it reads all your colours first. And the file keeps growing.',
      },
      {
        id: 'output', name: 'output/', about: 'A folder with a finished button to copy',
        adds: 'output', read: ['agents'],
        title: 'It’s still blue', made: 'blue',
        says: 'There’s a red button in output. Is that the rule, or just one button?',
        lesson: 'An example isn’t a rule',
        why: 'It shows one button, but not why it’s red or what else should be. The AI may copy it, or may ignore it.',
      },
      {
        id: 'design', name: 'DESIGN.md', about: 'A new file for your colours, type and spacing', best: true,
        adds: 'design', read: ['agents', 'design'],
        title: 'Now it looks like yours', made: 'red',
        says: 'AGENTS.md sent me to DESIGN.md. Your main colour is red, with round corners.',
        lesson: 'DESIGN.md holds the rules',
        why: 'They stay the same whatever you ask for, so they get their own file. The AI opens it only when something has to look right.',
        inside: '## Colors\nMain: #a63d24\nFor the one thing we want people to do.\n\n## Shapes\nCorners: 8px',
        link: '- How things look: DESIGN.md',
      },
    ],
  },
];
