export type FileId = 'agents' | 'design' | 'button' | 'card' | 'field' | 'add' | 'review';

export type DesignFile = {
  id: FileId;
  /** The folder it's in, or null at the top. */
  folder: 'components' | 'skills' | null;
  name: string;
  /** Beside the name, for the files at the top. */
  about?: string;
  /** What it's for, in one sentence. */
  job: string;
  like: string;
  /** When an AI opens it. */
  when: string;
  pointsTo: FileId[];
};

export const FOLDERS = [
  { id: 'components', about: 'How to use each part' },
  { id: 'skills', about: 'How to do one job' },
] as const;

const PART = 'Says when to use it, how it varies, and every state it needs.';
const SKILL_WHEN = 'It knows the short description from the start. It opens the rest when the job fits.';

export const FILES: DesignFile[] = [
  {
    id: 'agents', folder: null, name: 'AGENTS.md', about: 'Where things are',
    job: 'Tells the AI what this is and where to look.',
    like: 'the contents page of a book',
    when: 'At the start, before anything else.',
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
    id: 'add', folder: 'skills', name: 'add-component/SKILL.md',
    job: 'Gives the steps for adding a new part to the system.',
    like: 'a recipe', when: SKILL_WHEN,
    pointsTo: ['design'],
  },
  {
    id: 'review', folder: 'skills', name: 'review-page/SKILL.md',
    job: 'Gives the steps for checking a page against the system.',
    like: 'a checklist', when: SKILL_WHEN,
    pointsTo: ['design', 'button', 'field'],
  },
];

export const pathOf = ({ folder, name }: DesignFile) => (folder ? `${folder}/${name}` : name);

export type Request = {
  id: string;
  name: string;
  /** `takes` is what the AI gets from the file for this request. */
  path: { file: FileId; takes: string }[];
  /** What comes out with every file, and with one of them away. */
  results: Partial<Record<FileId | 'all', string>>;
};

export const REQUESTS: Request[] = [
  {
    id: 'button',
    name: 'Make a button',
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
];
