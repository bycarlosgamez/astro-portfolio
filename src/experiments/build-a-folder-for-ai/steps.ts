/** What the AI made, drawn. The first five are buttons, the rest are about the booking page. */
export type Made =
  | 'nothing' | 'blue' | 'red' | 'right'
  | 'page-typed' | 'page-tokens' | 'page-parts' | 'page-checked'
  | 'at-once' | 'vague' | 'notes' | 'notes-no-design' | 'notes-no-parts' | 'lost' | 'fixed';

/**
 * Places and files are paths from the top of the folder. The top itself is ''.
 * Where a path starts with './', it's from wherever the piece was put.
 */
export type Piece = {
  id: string;
  kind: 'file' | 'folder' | 'lines';
  name: string;
  about: string;
  /** What it adds, from where it's put. An empty folder ends with '/'. */
  adds: string[];
  /** The line AGENTS.md gets: what it's about, and what it points to. */
  link?: [about: string, to: string];
};

export type Reply = { made: Made; says: string; lesson: string; why: string; read: string[] };
export type Outcome = Reply & {
  id: string;
  piece: string;
  /** Only when it was put in one of these. Left out: anywhere else. */
  places?: string[];
  best?: true;
  /** What the other step's folder gets as well. */
  also?: string[];
  /** The file to open, when it isn't the piece itself. */
  opens?: string;
};

export type Step = {
  name: string;
  ask: string;
  /** What to choose between the pieces for. */
  question: string;
  start: Omit<Reply, 'read'>;
  pieces: Piece[];
  /** The files that lines can go in. */
  linesIn?: string[];
  outcomes: Outcome[];
};

const BUTTON = 'Make a button for our site.';
const REVIEW = 'Review our booking page, then fix it.';
const PARTS = ['components/button.md', 'components/field.md'];

export const STEPS: Step[] = [
  {
    name: 'Where it starts',
    ask: BUTTON,
    question: 'Which file should the AI open first?',
    start: {
      made: 'nothing',
      says: 'Which site? I only found a logo.',
      lesson: 'The AI doesn’t know what this folder is',
      why: 'You asked for a button and got nothing. The folder only has a logo, so the AI can’t tell which site it’s for. It needs a file that explains.',
    },
    pieces: [
      { id: 'readme', kind: 'file', name: 'README.md', about: 'Introduces the project', adds: ['README.md'] },
      { id: 'early', kind: 'file', name: 'DESIGN.md', about: 'How things look, and why', adds: ['DESIGN.md'] },
      { id: 'agents', kind: 'file', name: 'AGENTS.md', about: 'What this is, and where things are', adds: ['AGENTS.md'] },
    ],
    outcomes: [
      {
        id: 'readme', piece: 'readme', read: [], made: 'blue',
        says: 'I looked around and found README.md. It’s a site for booking classes.',
        lesson: 'README.md is written for people',
        why: 'An AI may find it and read it, as it did here. But many AI tools open another file first, by themselves. That’s the one you can count on.',
      },
      {
        id: 'early', piece: 'early', read: [], made: 'nothing',
        says: 'There’s a file called DESIGN.md here. Is it for this?',
        lesson: 'Good file, too early',
        why: 'It holds your rules, but nothing says what they’re for or when to use them. You’ll need it soon, just not first.',
      },
      {
        id: 'agents-inside', piece: 'agents', read: [], made: 'nothing',
        says: 'Which site? I only found some assets.',
        lesson: 'Right file, wrong place',
        why: 'AI tools look for AGENTS.md at the top of the folder when they start. In assets, they may only find it while working on something in there.',
      },
      {
        id: 'agents', piece: 'agents', places: [''], best: true, read: ['AGENTS.md'], made: 'blue',
        says: 'A site for booking classes, got it. Nothing says how it looks, so I chose blue.',
        lesson: 'AGENTS.md says where things are',
        why: 'Many AI tools open this file first, by themselves. That’s the 1 beside it. Keep it short: what this is, and where to look.',
      },
    ],
  },
  {
    name: 'How it looks',
    ask: BUTTON,
    question: 'How should the AI learn your colours?',
    start: {
      made: 'blue',
      says: 'Nothing says how it looks, so I chose blue.',
      lesson: 'It knows the site, but chose its own blue',
      why: 'Your colours aren’t written down anywhere it can find them.',
    },
    pieces: [
      { id: 'colours', kind: 'lines', name: 'Your colours', about: 'A few lines, to go inside a file', adds: [] },
      { id: 'sample', kind: 'folder', name: 'output', about: 'With a finished button to copy', adds: ['output/button.svg'] },
      { id: 'design', kind: 'file', name: 'DESIGN.md', about: 'Your colours and shapes', adds: ['DESIGN.md'], link: ['How things look', 'DESIGN.md'] },
    ],
    linesIn: ['AGENTS.md'],
    outcomes: [
      {
        id: 'colours', piece: 'colours', places: ['AGENTS.md'], read: ['AGENTS.md'], made: 'red',
        says: 'I found your red in AGENTS.md.',
        lesson: 'Works now, causes trouble later',
        why: 'AI tools read AGENTS.md at the start, whatever you ask. Even to fix a typo, it reads your colours first. And the file keeps growing.',
      },
      {
        id: 'sample', piece: 'sample', read: ['AGENTS.md'], made: 'blue',
        says: 'There’s a red button in output. Is that the rule, or just one button?',
        lesson: 'An example isn’t a rule',
        why: 'It shows one button, but not why it’s red or what else should be. The AI may copy it, or may ignore it.',
      },
      {
        id: 'design-inside', piece: 'design', read: ['AGENTS.md', './DESIGN.md'], made: 'red',
        says: 'AGENTS.md sent me to assets, and I found your red there.',
        lesson: 'It works, but it’s hard to find',
        why: 'AGENTS.md can point anywhere, so the AI gets there. But assets is for logos and pictures. Rules for everything belong at the top, where people look too.',
      },
      {
        id: 'design', piece: 'design', places: [''], best: true, read: ['AGENTS.md', 'DESIGN.md'], made: 'red',
        says: 'AGENTS.md sent me to DESIGN.md. Your main colour is red, with round corners.',
        lesson: 'DESIGN.md holds the rules',
        why: 'They stay the same whatever you ask for, so they get their own file. AGENTS.md got one new line that points to it. That’s how files connect, and the numbers show the order the AI opened them.',
      },
    ],
  },
  {
    name: 'How each part works',
    ask: BUTTON,
    question: 'Where do the rules for each part go?',
    start: {
      made: 'red',
      says: 'The colour is yours. Nothing says what to write on it, so I wrote “Submit”.',
      lesson: 'It looks right, but says the wrong thing',
      why: 'Your labels say what happens, like “Book a class”. That rule isn’t written down. You have rules for cards and fields too.',
    },
    pieces: [
      { id: 'part-lines', kind: 'lines', name: 'Rules for every part', about: 'Lines, to go inside a file', adds: [] },
      { id: 'one-file', kind: 'file', name: 'components.md', about: 'One file with every part in it', adds: ['components.md'], link: ['How to use each part', 'components.md'] },
      { id: 'parts', kind: 'folder', name: 'components', about: 'A folder with one file for each part', adds: ['components/button.md', 'components/card.md', 'components/field.md'], link: ['How to use each part', 'components/'] },
    ],
    linesIn: ['AGENTS.md', 'DESIGN.md'],
    outcomes: [
      {
        id: 'parts-in-agents', piece: 'part-lines', places: ['AGENTS.md'], read: ['AGENTS.md', 'DESIGN.md'], made: 'right',
        says: 'I found the rule for buttons in AGENTS.md, with all the others.',
        lesson: 'AGENTS.md is for pointing',
        why: 'It works, but the AI now reads every rule for every part before it does anything. Let this file say where the rules are.',
      },
      {
        id: 'parts-in-design', piece: 'part-lines', places: ['DESIGN.md'], read: ['AGENTS.md', 'DESIGN.md'], made: 'right',
        says: 'I found the rule for buttons in DESIGN.md, after the ones for cards and fields.',
        lesson: 'Works with three parts, not with thirty',
        why: 'DESIGN.md is for what everything shares, like colour. With every part in it too, the AI reads about cards and fields to make a button.',
      },
      {
        id: 'one-file', piece: 'one-file', read: ['AGENTS.md', 'DESIGN.md', './components.md'], made: 'right',
        says: 'I read about buttons, cards and fields, and used the part about buttons.',
        lesson: 'Works with three parts, not with thirty',
        why: 'It’s good that parts have their own place. But to make one button, the AI still has to read about every part you have.',
      },
      {
        id: 'parts-inside', piece: 'parts', read: ['AGENTS.md', 'DESIGN.md', './components/button.md'], made: 'right',
        says: 'I found button.md inside assets.',
        lesson: 'Right folder, wrong place',
        why: 'One file for each part is right, and it works. But these are rules, not pictures, so people won’t look for them in assets.',
      },
      {
        id: 'parts', piece: 'parts', places: [''], best: true, read: ['AGENTS.md', 'DESIGN.md', 'components/button.md'], made: 'right',
        says: 'I only opened button.md. The label should say what happens.',
        lesson: 'Use a folder for many of the same',
        why: 'Every file in it has the same shape: one part, and how to use it. The AI opens the one it needs and leaves the rest closed.',
      },
    ],
  },
  {
    name: 'What comes first',
    ask: REVIEW,
    question: 'How will the AI know what comes first?',
    start: {
      made: 'at-once',
      says: 'Done! I changed the button, the field and a few other things.',
      lesson: 'It did everything at once',
      why: 'This is a new, bigger request. You wanted to read the review before anything changed, but nothing says these are two steps, or which comes first.',
    },
    pieces: [
      { id: 'plain', kind: 'folder', name: 'review and fix', about: 'Two folders, one for each step', adds: ['review/', 'fix/'] },
      { id: 'list', kind: 'file', name: 'steps.md', about: 'A file that lists the two steps', adds: ['steps.md'], link: ['Reviewing a page', 'steps.md'] },
      { id: 'numbered', kind: 'folder', name: '01_review and 02_fix', about: 'Two folders, with numbers', adds: ['01_review/', '02_fix/'], link: ['Reviewing a page', '01_review/'] },
    ],
    outcomes: [
      {
        id: 'plain', piece: 'plain', read: ['AGENTS.md', './fix'], made: 'at-once',
        says: 'I found two folders, fix and review. I started with fix.',
        lesson: 'Nothing says which one is first',
        why: 'Two folders for two jobs is a good start. But folders are listed by name, so fix comes before review.',
      },
      {
        id: 'list', piece: 'list', read: ['AGENTS.md', './steps.md'], made: 'vague',
        says: 'I reviewed first, as steps.md says. Here are my notes.',
        lesson: 'The order is clear, but the work has no place',
        why: 'A list is enough for a small job. Here each step also needs its own instructions, and somewhere to keep what it makes. A folder can hold both.',
      },
      {
        id: 'numbered-inside', piece: 'numbered', read: ['AGENTS.md', './01_review'], made: 'vague',
        says: 'I started with 01_review, inside another folder. Here are my notes.',
        lesson: 'Right folders, wrong place',
        why: 'The numbers work. But these steps are work to do, so they belong at the top, where you can see them at once.',
      },
      {
        id: 'numbered', piece: 'numbered', places: [''], best: true, read: ['AGENTS.md', '01_review'], opens: 'AGENTS.md', made: 'vague',
        says: 'I started with 01_review, and stopped before 02_fix. Here are my notes.',
        lesson: 'Numbers give the order',
        why: 'Each folder is one job. Between them there’s a moment to stop and check. The notes aren’t very good yet, though.',
      },
    ],
  },
  {
    name: 'How to do a job',
    ask: REVIEW,
    question: 'Where do the instructions for the review go?',
    start: {
      made: 'vague',
      says: 'Here’s my review. I think it looks good!',
      lesson: 'The notes are too vague to use',
      why: '“Looks clean and modern” doesn’t help anyone fix a page. The folder says when to review, but not how.',
    },
    pieces: [
      { id: 'example', kind: 'file', name: 'good-review.md', about: 'A review you liked, to copy', adds: ['good-review.md'] },
      { id: 'job-lines', kind: 'lines', name: 'Instructions', about: 'Lines, to go inside a file', adds: [] },
      { id: 'context', kind: 'file', name: 'CONTEXT.md', about: 'What one job reads, does and writes', adds: ['CONTEXT.md'] },
    ],
    linesIn: ['AGENTS.md', 'DESIGN.md'],
    outcomes: [
      {
        id: 'example', piece: 'example', read: ['AGENTS.md', '01_review'], made: 'vague',
        says: 'I wrote it like your example. I wasn’t sure what to check, though.',
        lesson: 'An example shows how it looks, not what to do',
        why: 'It helps, once the instructions are clear. By itself, the AI may copy the style, or even the old notes.',
      },
      {
        id: 'job-in-agents', piece: 'job-lines', places: ['AGENTS.md'], read: ['AGENTS.md', '01_review', 'DESIGN.md', ...PARTS], made: 'notes',
        says: 'I followed the instructions in AGENTS.md. Here are three notes.',
        lesson: 'Works now, causes trouble later',
        why: 'The notes are good. But now the AI reads how to review a page every time, even when you only want a button.',
      },
      {
        id: 'job-in-design', piece: 'job-lines', places: ['DESIGN.md'], read: ['AGENTS.md', '01_review', 'DESIGN.md', ...PARTS], made: 'notes',
        says: 'I found the instructions in DESIGN.md, after the colours. Here are three notes.',
        lesson: 'Two subjects in one file',
        why: 'DESIGN.md says how things look. How to do a review is something else, and nobody will search for it there.',
      },
      {
        id: 'context-in-fix', piece: 'context', places: ['02_fix'], read: ['AGENTS.md', '01_review'], made: 'vague',
        says: 'There’s nothing in 01_review, so I wrote what I thought.',
        lesson: 'Right file, wrong job',
        why: 'These are the instructions for the review. In 02_fix, the AI only finds them after the review is done.',
      },
      {
        id: 'context-elsewhere', piece: 'context', read: ['AGENTS.md', '01_review'], made: 'vague',
        says: 'There’s nothing in 01_review, so I wrote what I thought.',
        lesson: 'Right file, wrong place',
        why: 'CONTEXT.md explains the folder it’s in. These instructions are for one job, so put them in that job’s folder.',
      },
      {
        id: 'context', piece: 'context', places: ['01_review'], best: true, also: ['02_fix/CONTEXT.md'],
        read: ['AGENTS.md', '01_review/CONTEXT.md', 'DESIGN.md', ...PARTS], made: 'notes',
        says: 'CONTEXT.md told me what to read and what to check. Here are three notes.',
        lesson: 'CONTEXT.md explains one folder',
        why: 'What the job reads, does and writes, and who checks it. AGENTS.md is for the whole folder. 02_fix got its own CONTEXT.md too.',
      },
    ],
  },
  {
    name: 'Where work goes',
    ask: REVIEW,
    question: 'Where should the notes go?',
    start: {
      made: 'lost',
      says: 'The review is done. I started 02_fix, but I can’t find the notes.',
      lesson: 'The notes got lost',
      why: 'They were only in the chat. The next step needs them in a file, and you want to read them before anything is fixed.',
    },
    pieces: [
      { id: 'notes-lines', kind: 'lines', name: 'The notes', about: 'Lines, to go inside a file', adds: [] },
      { id: 'notes', kind: 'file', name: 'notes.md', about: 'The notes, as a file', adds: ['notes.md'] },
      { id: 'output', kind: 'folder', name: 'output', about: 'A folder for finished work, with the notes', adds: ['output/notes.md'] },
    ],
    linesIn: ['AGENTS.md', 'DESIGN.md', '01_review/CONTEXT.md'],
    outcomes: [
      {
        id: 'notes-lines', piece: 'notes-lines', read: ['AGENTS.md', '01_review/CONTEXT.md', 'DESIGN.md', ...PARTS, '02_fix/CONTEXT.md'], made: 'lost',
        says: 'I can’t tell which lines are rules, and which are notes about one page.',
        lesson: 'Work isn’t a rule',
        why: 'That file is read every time. Next month, the AI would still be reading notes about a page you already fixed.',
      },
      {
        id: 'notes-beside', piece: 'notes', places: ['01_review'], read: ['AGENTS.md', '01_review/CONTEXT.md', 'DESIGN.md', ...PARTS, '01_review/notes.md', '02_fix/CONTEXT.md'], made: 'fixed',
        says: 'I found the notes in 01_review, and fixed all three.',
        lesson: 'Nearly there',
        why: 'It’s the right job. But after a few reviews, the instructions and the results get mixed up. Give finished work its own folder.',
      },
      {
        id: 'notes-elsewhere', piece: 'notes', read: ['AGENTS.md', '01_review/CONTEXT.md', 'DESIGN.md', ...PARTS, './notes.md', '02_fix/CONTEXT.md'], made: 'fixed',
        says: 'I searched, found notes.md, and fixed all three.',
        lesson: 'Is it a rule, or an old review?',
        why: 'It worked this time. But in a month, nobody will know which job made this file, or if it still counts.',
      },
      {
        id: 'output-in-fix', piece: 'output', places: ['02_fix'], read: ['AGENTS.md', '01_review/CONTEXT.md', 'DESIGN.md', ...PARTS, './output/notes.md', '02_fix/CONTEXT.md'], made: 'fixed',
        says: 'I found the notes in 02_fix, and fixed all three.',
        lesson: 'Right folder, wrong job',
        why: 'An output folder holds what its own step made. The notes come from the review, so they belong in 01_review.',
      },
      {
        id: 'output-elsewhere', piece: 'output', read: ['AGENTS.md', '01_review/CONTEXT.md', 'DESIGN.md', ...PARTS, './output/notes.md', '02_fix/CONTEXT.md'], made: 'fixed',
        says: 'I found an output folder with notes in it, and fixed all three.',
        lesson: 'Right folder, but whose is it?',
        why: 'Keeping finished work apart is right. But here you can’t tell which step made it. Put it inside the step.',
      },
      {
        id: 'output', piece: 'output', places: ['01_review'], best: true, also: ['02_fix/output/'],
        read: ['AGENTS.md', '01_review/CONTEXT.md', 'DESIGN.md', ...PARTS, '01_review/output/notes.md', '02_fix/CONTEXT.md'], made: 'fixed',
        says: 'You checked the notes in 01_review/output. I fixed all three.',
        lesson: 'Keep the work apart from the rules',
        why: 'Rules guide the work. Output is the work: it’s new each time, and what one step writes, the next one reads. 02_fix got its own too.',
      },
    ],
  },
];

/** What to know before the first step. */
export const WORDS: { word: string; means: string; plain?: true }[] = [
  { word: 'AI agent', plain: true, means: 'An AI that opens files and does the work, like Claude Code or Codex.' },
  { word: 'Folder', plain: true, means: 'Keeps related files together. Its name says what’s inside.' },
  { word: '.md file', means: 'Plain text with simple headings and lists. People and AI can both read it.' },
  { word: 'AGENTS.md', means: 'Says what the project is, and where things are.' },
  { word: 'DESIGN.md', means: 'Says how everything looks, like colours, type and spacing.' },
  { word: 'CONTEXT.md', means: 'Says how to do one job: what to read, what to do, and what to write.' },
];

/** The ending: the whole folder, and what happens when something is taken out of it. */
export const FULL_READ = ['AGENTS.md', '01_review/CONTEXT.md', 'DESIGN.md', ...PARTS, '01_review/output/notes.md', '02_fix/CONTEXT.md'];
export type Missing = Reply & { id: string; name: string; paths: string[] };

export const FINISH: { ask: string; question: string; whole: Reply; missing: Missing[] } = {
  ask: REVIEW,
  question: 'What if something is missing?',
  whole: {
    made: 'fixed', read: FULL_READ,
    says: 'I’ve never seen this folder before. I started at AGENTS.md, and every file told me where to go next.',
    lesson: 'An AI can follow your folder',
    why: 'The numbers show the order it opened the files. It reviewed the page, you checked the notes, and it fixed them. A new person on your team can follow it the same way.',
  },
  missing: [
    {
      id: 'no-agents', name: 'AGENTS.md', paths: ['AGENTS.md'], read: [], made: 'vague',
      says: 'I see a lot of folders. Which one is for this?',
      lesson: 'It doesn’t know where to start',
      why: 'Everything is still there, but nothing says what it is. The AI has to search and guess.',
    },
    {
      id: 'no-design', name: 'DESIGN.md', paths: ['DESIGN.md'], read: FULL_READ.filter((path) => path !== 'DESIGN.md'), made: 'notes-no-design',
      says: 'Two notes. I couldn’t find any rules about colour.',
      lesson: 'It may miss the blue button',
      why: 'Nothing says which colours are yours, so a wrong one looks fine.',
    },
    {
      id: 'no-parts', name: 'components', paths: ['components'], read: FULL_READ.filter((path) => !path.startsWith('components')), made: 'notes-no-parts',
      says: 'One note, about the colour. I couldn’t find any rules about buttons or fields.',
      lesson: 'It may miss the label and the field',
      why: 'The colours are written down, but not how each part should work.',
    },
    {
      id: 'no-context', name: 'CONTEXT.md', paths: ['01_review/CONTEXT.md', '02_fix/CONTEXT.md'], read: ['AGENTS.md', '01_review'], made: 'vague',
      says: 'I’m in 01_review, but nothing says how to do it.',
      lesson: 'The notes may be vague again',
      why: 'It knows the order, but not what to read, what to check, or what to write.',
    },
    {
      id: 'no-output', name: 'output', paths: ['01_review/output', '02_fix/output'], read: FULL_READ.filter((path) => !path.includes('output')), made: 'lost',
      says: 'The review is done, but 02_fix can’t find the notes.',
      lesson: 'The work gets lost between steps',
      why: 'There’s no file for you to check, and nothing for the next step to read.',
    },
  ],
};
