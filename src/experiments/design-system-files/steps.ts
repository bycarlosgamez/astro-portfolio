/** What the AI made, drawn: nothing, a blue button of its own, or a button in your colours. */
export type Made = 'nothing' | 'blue' | 'red';
export type PieceId = 'agents' | 'design' | 'readme' | 'output' | 'lines';
/** Where a piece can go: the top of the folder, the assets folder, or inside AGENTS.md. */
export type PlaceId = 'root' | 'assets' | 'agents';

export type Piece = { id: PieceId; kind: 'file' | 'folder' | 'lines'; name: string; about: string };

export type Reply = { made: Made; says: string; lesson: string; why: string };

export type Outcome = Reply & {
  id: string;
  piece: PieceId;
  /** Only when it was put here. Left out: wherever it was put. */
  place?: PlaceId;
  best?: true;
  /** The files the AI opens now, in order. */
  read: ('agents' | 'design')[];
};

/** `question` is what to choose between the pieces for. */
export type Step = { ask: string; question: string; start: Reply; pieces: Piece[]; outcomes: Outcome[] };

/** What the AI wants to know at each step. */
export const QUESTIONS = ['Where am I?', 'How should it look?', 'How does each part work?', 'What comes first?', 'How do I do this job?', 'Where does my work go?'];

const ASK = 'Make a button for our site.';

export const STEPS: Step[] = [
  {
    ask: ASK,
    question: 'Which file should the AI open first?',
    start: {
      made: 'nothing',
      says: 'Which site? I only found a logo.',
      lesson: 'The AI doesn’t know what this folder is',
      why: 'You asked for a button and got nothing. The folder only has a logo, so the AI can’t tell which site it’s for. It needs a file that explains.',
    },
    pieces: [
      { id: 'readme', kind: 'file', name: 'README.md', about: 'Introduces the project' },
      { id: 'design', kind: 'file', name: 'DESIGN.md', about: 'How things look, and why' },
      { id: 'agents', kind: 'file', name: 'AGENTS.md', about: 'What this is, and where things are' },
    ],
    outcomes: [
      {
        id: 'design', piece: 'design', read: [], made: 'nothing',
        says: 'There’s a file called DESIGN.md here. Is it for this?',
        lesson: 'Good file, too early',
        why: 'It holds your rules, but nothing says what they’re for or when to use them. You’ll need it soon, just not first.',
      },
      {
        id: 'readme', piece: 'readme', read: [], made: 'blue',
        says: 'I looked around and found README.md. It’s a site for booking classes.',
        lesson: 'README.md is written for people',
        why: 'An AI may find it and read it, as it did here. But many AI tools open another file first, by themselves. That’s the one you can count on.',
      },
      {
        id: 'agents-in-assets', piece: 'agents', place: 'assets', read: [], made: 'nothing',
        says: 'Which site? I only found some assets.',
        lesson: 'Right file, wrong place',
        why: 'AI tools look for AGENTS.md at the top of the folder when they start. In assets, they may only find it while working on something in there.',
      },
      {
        id: 'agents', piece: 'agents', place: 'root', best: true, read: ['agents'], made: 'blue',
        says: 'A site for booking classes, got it. Nothing says how it looks, so I chose blue.',
        lesson: 'AGENTS.md points. It doesn’t hold.',
        why: 'Many AI tools open this file first, by themselves. Keep it short: what this is, and where things are.',
      },
    ],
  },
  {
    ask: ASK,
    question: 'How should the AI learn your colours?',
    start: {
      made: 'blue',
      says: 'Nothing says how it looks, so I chose blue.',
      lesson: 'It knows the site, but chose its own blue',
      why: 'Your colours aren’t written down anywhere it can find them.',
    },
    pieces: [
      { id: 'lines', kind: 'lines', name: 'Your colours', about: 'A few lines, to go inside a file' },
      { id: 'output', kind: 'folder', name: 'output', about: 'With a finished button to copy' },
      { id: 'design', kind: 'file', name: 'DESIGN.md', about: 'Your colours, type and spacing' },
    ],
    outcomes: [
      {
        id: 'lines', piece: 'lines', read: ['agents'], made: 'red',
        says: 'I found your red in AGENTS.md.',
        lesson: 'Works now, causes trouble later',
        why: 'AI tools read AGENTS.md at the start, whatever you ask. Even to fix a typo, it reads your colours first. And the file keeps growing.',
      },
      {
        id: 'output', piece: 'output', read: ['agents'], made: 'blue',
        says: 'There’s a red button in output. Is that the rule, or just one button?',
        lesson: 'An example isn’t a rule',
        why: 'It shows one button, but not why it’s red or what else should be. The AI may copy it, or may ignore it.',
      },
      {
        id: 'design-in-assets', piece: 'design', place: 'assets', read: ['agents', 'design'], made: 'red',
        says: 'AGENTS.md sent me to assets, and I found your red there.',
        lesson: 'It works, but it’s hard to find',
        why: 'AGENTS.md can point anywhere, so the AI gets there. But assets is for logos and pictures. Rules for everything belong at the top, where people look too.',
      },
      {
        id: 'design', piece: 'design', place: 'root', best: true, read: ['agents', 'design'], made: 'red',
        says: 'AGENTS.md sent me to DESIGN.md. Your main colour is red, with round corners.',
        lesson: 'DESIGN.md holds the rules',
        why: 'They stay the same whatever you ask for, so they get their own file. AGENTS.md got one new line that points to it. That’s how files connect.',
      },
    ],
  },
];
