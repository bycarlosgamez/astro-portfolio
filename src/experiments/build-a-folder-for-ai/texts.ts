/** What's written in each file, by its name. The page shows these, and the download holds them. */
export const COLOURS = '## Colors\nMain: #a63d24\nFor the one thing we want people to do.\n\n## Shapes\nCorners: 8px';
export const BUTTON_RULE = 'Use it for the one thing we want people to do.\nThe label says what happens: “Book a class”, not “Submit”.';
const CARD_RULE = 'Use it for one class: its name, day and price.\nOne button in each card.';
const FIELD_RULE = 'Every field has a label you can always see.\nA hint inside the field is not a label.';
export const ALL_PARTS = `## Button\n${BUTTON_RULE}\n\n## Card\n${CARD_RULE}\n\n## Field\n${FIELD_RULE}`;
export const JOB = '## Reviewing a page\n1. Compare it with DESIGN.md and components.\n2. Write a note for each problem, and name the rule.';
export const NOTES = '1. The field has no label. (field.md)\n2. The button is blue, not our red. (DESIGN.md)\n3. The label says “Submit”. (button.md)';

export const AGENTS = '# Our design system\nFor a site where people book classes.\n\n## Where things are\n- Logo: assets/logo.svg';

/** The review's instructions. Until there's an output folder, they can't say where the notes go. */
export const reviewContext = (writes: string) => `# 01_review
One job: check a page against our rules.

## Reads
- ../DESIGN.md
- ../components/button.md
- ../components/field.md

## Does
1. Compare the page with one rule at a time.
2. Write a note for each problem, and name the rule.

## Writes
- ${writes}

## Check
A person reads the notes before 02_fix starts.`;

export const fixContext = (reads: string, writes: string) => `# 02_fix
One job: fix what the notes say, and nothing else.

## Reads
- ${reads}
- ../DESIGN.md

## Does
1. Fix one note at a time.
2. Say what changed, and for which note.

## Writes
- ${writes}

## Check
A person compares the page with the notes.`;

export const TEXTS: Record<string, string> = {
  'README.md': '# Class booking site\nThe design system for our site.\n\nNew here? Ask the design team to show you around.',
  'DESIGN.md': COLOURS,
  'components.md': `# Every part\n\n${ALL_PARTS}`,
  'button.md': `# Button\n${BUTTON_RULE}\n\n## States\nNormal, hover, focus, disabled`,
  'card.md': `# Card\n${CARD_RULE}`,
  'field.md': `# Field\n${FIELD_RULE}`,
  'steps.md': '# Reviewing a page\n1. Review it\n2. Fix it',
  'good-review.md': '# Review of the home page\n1. The title is too long.\n2. The second button isn’t needed.',
  'notes.md': `# Notes on the booking page\n${NOTES}`,
};

export const LOGO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path fill="#faf5ee" d="M0 0h96v96H0z"/><circle cx="48" cy="48" r="30" fill="#a63d24"/><path fill="#e9c9b0" d="M18 48a30 30 0 0 0 60 0z"/></svg>\n';
