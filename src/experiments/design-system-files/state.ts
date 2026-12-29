import { STEPS, type Outcome, type PieceId, type PlaceId } from './steps.ts';

export type Placed = { piece: PieceId; place: PlaceId };
/** The step on screen, and what was put where in each one. */
export type State = { at: number; picks: (Placed | null)[] };
/** `rows` and `read` name a row by its folder and what it is, like `assets/logo`. */
export type View = { key: string; rows: string[]; read: string[]; done: boolean };
export type Line = { text: string; added?: true };

export const START: State = { at: 0, picks: STEPS.map(() => null) };

const pieceOf = (at: number, id: PieceId) => STEPS[at]!.pieces.find((piece) => piece.id === id)!;

const outcomeOf = ({ picks }: State, at: number): Outcome | undefined => {
  const pick = picks[at];
  return pick ? STEPS[at]!.outcomes.find(({ piece, place }) => piece === pick.piece && (!place || place === pick.place)) : undefined;
};
const isDone = (state: State, at: number) => Boolean(outcomeOf(state, at)?.best);

/** A step opens when every step before it is right. */
export const isOpen = (state: State, at: number) => at < STEPS.length && STEPS.slice(0, at).every((_, i) => isDone(state, i));

export const go = (state: State, at: number): State => (isOpen(state, at) ? { ...state, at } : state);

/** Lines go inside a file. Files and folders go in a folder. */
export const placesFor = ({ at }: State, piece: PieceId): PlaceId[] => (pieceOf(at, piece).kind === 'lines' ? ['agents'] : ['root', 'assets']);

/** Puts a piece somewhere. The one this step had before goes back. */
export const put = (state: State, piece: PieceId, place: PlaceId): State =>
  placesFor(state, piece).includes(place) ? { ...state, picks: state.picks.map((pick, i) => (i === state.at ? { piece, place } : pick)) } : state;

/** Everything in the folder at this step. */
const placedIn = ({ at, picks }: State) => picks.slice(0, at + 1).filter((pick): pick is Placed => pick !== null);

export function viewOf(state: State): View {
  const placed = placedIn(state);
  const outcome = outcomeOf(state, state.at);
  const read = (outcome ?? outcomeOf(state, state.at - 1))?.read ?? [];
  return {
    key: `${state.at}-${outcome?.id ?? 'start'}`,
    rows: ['root/assets', 'assets/logo', ...placed.filter(({ piece }) => piece !== 'lines').map(({ piece, place }) => `${place}/${piece}`)],
    read: read.map((id) => `${placed.find(({ piece }) => piece === id)!.place}/${id}`),
    done: isDone(state, state.at),
  };
}

const plain = (text: string): Line[] => text.split('\n').map((line) => ({ text: line }));
const added = (text: string): Line[] => text.split('\n').map((line) => ({ text: line, added: true }));
const COLOURS = '## Colors\nMain: #a63d24\nFor the one thing we want people to do.\n\n## Shapes\nCorners: 8px';

/** What's written in a file now, or null when it isn't text. */
export function textOf(state: State, row: string): Line[] | null {
  const id = row.split('/')[1];
  if (id === 'design') return plain(COLOURS);
  if (id === 'readme') return plain('# Class booking site\nThe design system for our site.\n\nNew here? Ask the design team to show you around.');
  if (id !== 'agents') return null;
  const placed = placedIn(state);
  const design = placed.find(({ piece }) => piece === 'design');
  return [
    ...plain('# Our design system\nFor a site where people book classes.\n\n## Where things are\n- Logo: assets/logo.svg'),
    ...(design ? added(`- How things look: ${design.place === 'assets' ? 'assets/' : ''}DESIGN.md`) : []),
    ...(placed.some(({ piece }) => piece === 'lines') ? added(`\n${COLOURS}`) : []),
  ];
}
