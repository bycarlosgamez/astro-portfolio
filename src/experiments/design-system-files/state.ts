import { STEPS, type Option, type RowId } from './steps.ts';

/** The step on screen, and what was chosen in each one. */
export type State = { at: number; picks: (string | null)[] };
export type View = { key: string; rows: RowId[]; extra: RowId | null; read: RowId[]; done: boolean };

export const START: State = { at: 0, picks: STEPS.map(() => null) };

const picked = ({ picks }: State, at: number): Option | undefined => STEPS[at]?.options.find(({ id }) => id === picks[at]);
const isDone = (state: State, at: number) => Boolean(picked(state, at)?.best);

/** A step opens when every step before it has its best choice. */
export const isOpen = (state: State, at: number) => at < STEPS.length && STEPS.slice(0, at).every((_, i) => isDone(state, i));

export const choose = (state: State, id: string): State => ({ ...state, picks: state.picks.map((pick, i) => (i === state.at ? id : pick)) });

export const go = (state: State, at: number): State => (isOpen(state, at) ? { ...state, at } : state);

export function viewOf(state: State): View {
  const option = picked(state, state.at);
  // What the earlier steps left in the folder, and what this one adds.
  const rows = [...STEPS.slice(0, state.at).map((_, i) => picked(state, i)), option].flatMap((one) => one?.adds ?? []);
  const before = state.at > 0 ? picked(state, state.at - 1)!.read : [];
  return {
    key: `${state.at}-${option?.id ?? 'start'}`,
    rows,
    extra: option?.extra ?? null,
    read: option?.read ?? before,
    done: isDone(state, state.at),
  };
}
