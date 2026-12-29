export type FileId = 'agents' | 'design' | 'button' | 'card' | 'field' | 'add' | 'review';

export type DesignFile = {
  id: FileId;
  /** The folder it's in, or null at the top. */
  folder: 'components' | '.claude/skills' | null;
  name: string;
  /** Beside the name, for the files at the top. */
  about?: string;
  /** What it's for, in one sentence. */
  job: string;
  like: string;
  /** When an AI opens it. */
  when: string;
  pointsTo: FileId[];
  /** AI tools look for these without being told. */
  byItself?: true;
};

export const FOLDERS = [
  { id: 'components', about: 'How to use each part' },
  { id: '.claude/skills', about: 'How to do one job' },
] as const;

const PART = 'Says when to use it, how it varies, and every state it needs.';
const SKILL_WHEN = 'It knows the skill’s name from the start. It opens the file when the job fits.';

export const FILES: DesignFile[] = [
  {
    id: 'agents', folder: null, name: 'AGENTS.md', about: 'Where things are',
    job: 'Tells the AI what this is and where to look.',
    like: 'the contents page of a book',
    when: 'At the start, before anything else.',
    byItself: true,
    pointsTo: ['design', 'button', 'card', 'field', 'add', 'review'],
  },
  {
    id: 'design', folder: null, name: 'DESIGN.md', about: 'How it looks, and why',
    job: 'Holds the colours, type and spacing, with the reasons behind them.',
    like: 'a brand guide',
    when: 'When it needs to know how something should look.',
    pointsTo: [],
  },
  {
    id: 'button', folder: 'components', name: 'button.md',
    job: PART, like: 'one page of the guide, just for buttons',
    when: 'When the work includes a button.',
    pointsTo: ['design'],
  },
  {
    id: 'card', folder: 'components', name: 'card.md',
    job: PART, like: 'one page of the guide, just for cards',
    when: 'When the work includes a card.',
    pointsTo: ['design', 'button'],
  },
  {
    id: 'field', folder: 'components', name: 'field.md',
    job: PART, like: 'one page of the guide, just for form fields',
    when: 'When the work includes a form field.',
    pointsTo: ['design'],
  },
  {
    id: 'add', folder: '.claude/skills', name: 'add-component/SKILL.md',
    job: 'Gives the steps for adding a new part to the system.',
    like: 'a recipe', when: SKILL_WHEN, byItself: true,
    pointsTo: ['design'],
  },
  {
    id: 'review', folder: '.claude/skills', name: 'review-page/SKILL.md',
    job: 'Gives the steps for checking a page against the system.',
    like: 'a checklist', when: SKILL_WHEN, byItself: true,
    pointsTo: ['design', 'button', 'field'],
  },
];

export const pathOf = ({ folder, name }: DesignFile) => (folder ? `${folder}/${name}` : name);

export type Request = {
  id: 'button' | 'colour' | 'review';
  name: string;
  /** The request as someone would type it. */
  says: string;
  /** `takes` is what the AI gets from the file for this request. */
  path: { file: FileId; takes: string }[];
  /** What comes out with every file, and with one of them away. */
  results: Partial<Record<FileId | 'all', string>>;
};

export const REQUESTS: Request[] = [
  {
    id: 'button',
    name: 'Make a button',
    says: 'Make a button for booking a class.',
    path: [
      { file: 'agents', takes: 'Where the design rules and the button’s page are.' },
      { file: 'design', takes: 'The colour, the typeface, the corners and the spacing.' },
      { file: 'button', takes: 'The label starts with a verb, and there are four states.' },
    ],
    results: {
      all: 'Your colours, a clear label and every state.',
      agents: 'It doesn’t know your files are there, so it may guess all of it.',
      design: 'It knows how a button works, but not how yours looks. So it picks its own style.',
      button: 'The style is yours. But the label is vague, and nobody asked for the other states.',
    },
  },
  {
    id: 'colour',
    name: 'Change a colour',
    says: 'Make our main colour purple.',
    path: [
      { file: 'agents', takes: 'Where the colours are kept.' },
      { file: 'design', takes: 'The main colour, and everything it’s used for.' },
    ],
    results: {
      all: 'One value changes in DESIGN.md, and everything built from it follows.',
      agents: 'It doesn’t know where your colours are kept, so it may change only the first part it finds.',
      design: 'There’s no one place for the colour, so it may pick a new purple for each part.',
    },
  },
  {
    id: 'review',
    name: 'Review a page',
    says: 'Review our booking page.',
    path: [
      { file: 'agents', takes: 'That your pages have rules, and that there’s a skill for checking them.' },
      { file: 'review', takes: 'What to check, in which order, and how to write the notes.' },
      { file: 'design', takes: 'Which colours are yours.' },
      { file: 'button', takes: 'How the label of a button should read.' },
      { file: 'field', takes: 'That every field needs a label you can see.' },
    ],
    results: {
      all: 'Three notes you can act on, each from one of your own rules.',
      agents: 'The same notes. AI tools look for skills by themselves, and this one points to the files it needs.',
      review: 'Nothing says what to check or how to write it down, so the notes may be vague.',
      design: 'It may miss the blue, because nothing says which colours are yours.',
      button: 'It may miss the label, because nothing says how a button should read.',
      field: 'It may miss the empty field, because nothing says a field needs a label.',
    },
  },
];
