import { FINISH, STEPS, type Outcome, type Piece, type Reply } from './steps.ts';
import { AGENTS, ALL_PARTS, COLOURS, fixContext, JOB, NOTES, reviewContext, TEXTS } from './texts.ts';

/** A place is a path from the top of the folder. The top is ''. */
export type Placed = { piece: string; place: string };
/** The step on screen, what was put where in each one, and what's taken out at the end. */
export type State = { at: number; picks: (Placed | null)[]; out: string | null };
/** `paths` are the files. An empty folder ends with '/'. */
export type View = { key: string; paths: string[]; read: string[]; done: boolean };
export type Line = { text: string; added?: true };
export type Node = { path: string; name: string; folder: boolean; children: Node[] };

export const END = STEPS.length;
export const START: State = { at: 0, picks: STEPS.map(() => null), out: null };
const ALWAYS = ['assets/logo.svg'];

const join = (place: string, path: string) => (place ? `${place}/${path}` : path);
const nameOf = (path: string) => path.split('/').at(-1)!;
export const pieceOf = (at: number, id: string): Piece => STEPS[at]!.pieces.find((piece) => piece.id === id)!;

export function outcomeOf({ picks }: State, at: number): Outcome | undefined {
  const pick = picks[at];
  if (!pick) return undefined;
  const mine = STEPS[at]!.outcomes.filter(({ piece }) => piece === pick.piece);
  return mine.find(({ places }) => places?.includes(pick.place)) ?? mine.find(({ places }) => !places);
}
const isDone = (state: State, at: number) => Boolean(outcomeOf(state, at)?.best);

/** A step opens when every step before it is right. After the last one comes the ending. */
export const isOpen = (state: State, at: number) => at <= END && STEPS.slice(0, at).every((_, i) => isDone(state, i));
export const go = (state: State, at: number): State => (isOpen(state, at) ? { ...state, at, out: null } : state);

/** What a step's piece put in the folder, wherever it went. */
const addedAt = (state: State, at: number): string[] => {
  const pick = state.picks[at];
  if (!pick) return [];
  return [...pieceOf(at, pick.piece).adds.map((path) => join(pick.place, path)), ...(outcomeOf(state, at)?.also ?? [])];
};

const pathsBefore = (state: State, at: number) => [...ALWAYS, ...STEPS.slice(0, at).flatMap((_, i) => addedAt(state, i))];

const folderPaths = (paths: string[]) => [...new Set(paths.flatMap((path) => path.split('/').slice(0, -1).map((_, i, parts) => parts.slice(0, i + 1).join('/'))))];

/** Lines go inside a file. Files and folders go in a folder that was there before. */
export const placesFor = (state: State, piece: string): string[] =>
  pieceOf(state.at, piece).kind === 'lines' ? STEPS[state.at]!.linesIn! : ['', ...folderPaths(pathsBefore(state, state.at)).sort()];

/** Puts a piece somewhere. The one this step had before goes back. */
export const put = (state: State, piece: string, place: string): State =>
  placesFor(state, piece).includes(place) ? { ...state, picks: state.picks.map((pick, i) => (i === state.at ? { piece, place } : pick)) } : state;

/** At the end: takes something out, or puts it back. */
export const takeOut = (state: State, id: string): State => ({ ...state, out: state.out === id ? null : id });

/** Every step with its best choice. */
export const FINISHED: State = {
  at: END,
  picks: STEPS.map(({ outcomes }) => {
    const { piece, places } = outcomes.find(({ best }) => best)!;
    return { piece, place: places![0]! };
  }),
  out: null,
};

export function replyOf(state: State): Omit<Reply, 'read'> {
  if (state.at === END) return FINISH.missing.find(({ id }) => id === state.out) ?? FINISH.whole;
  return outcomeOf(state, state.at) ?? STEPS[state.at]!.start;
}

export function viewOf(state: State): View {
  const { at } = state;
  if (at === END) {
    const missing = FINISH.missing.find(({ id }) => id === state.out);
    const gone = (path: string) => missing?.paths.some((one) => path === one || path.startsWith(`${one}/`));
    // What was taken out of a folder leaves the folder behind.
    const kept = pathsBefore(state, END).flatMap((path) => (gone(path) ? (path.startsWith('0') ? [`${path.split('/')[0]}/`] : []) : [path]));
    return { key: `end-${state.out ?? 'whole'}`, paths: [...new Set(kept)], read: (missing ?? FINISH.whole).read, done: true };
  }
  const outcome = outcomeOf(state, at);
  const place = state.picks[at]?.place ?? '';
  return {
    key: `${at}-${outcome?.id ?? 'start'}`,
    paths: [...pathsBefore(state, at), ...addedAt(state, at)],
    read: outcome ? outcome.read.map((path) => (path.startsWith('./') ? join(place, path.slice(2)) : path)) : (outcomeOf(state, at - 1)?.read ?? []),
    done: Boolean(outcome?.best),
  };
}

/** The folder as a tree, the way editors show it: folders first, then files, by name. */
export function treeOf(paths: string[]): Node[] {
  const top: Node[] = [];
  for (const path of paths) {
    let level = top;
    const parts = path.split('/').filter(Boolean);
    parts.forEach((name, i) => {
      const here = parts.slice(0, i + 1).join('/');
      let node = level.find((one) => one.path === here);
      if (!node) level.push((node = { path: here, name, folder: i < parts.length - 1 || path.endsWith('/'), children: [] }));
      node.folder ||= i < parts.length - 1;
      level = node.children;
    });
  }
  const sort = (nodes: Node[]): Node[] => {
    for (const node of nodes) sort(node.children);
    return nodes.sort((a, b) => Number(b.folder) - Number(a.folder) || a.name.localeCompare(b.name, 'en'));
  };
  return sort(top);
}

const plain = (text: string): Line[] => text.split('\n').map((line) => ({ text: line }));
const added = (text: string): Line[] => text.split('\n').map((line) => ({ text: line, added: true }));
const LINES: Record<string, string> = { colours: COLOURS, 'part-lines': ALL_PARTS, 'job-lines': JOB, 'notes-lines': `## Notes on the booking page\n${NOTES}` };

/** What's written in a file now, or null when it isn't text. */
export function textOf(state: State, path: string): Line[] | null {
  const { at, picks } = state;
  const name = nameOf(path);
  const here = picks[at];
  const extra = here?.place === path && LINES[here.piece] ? added(`\n${LINES[here.piece]}`) : [];

  if (name === 'AGENTS.md') {
    // One line for each thing it points to. This step's line is marked.
    const links = picks.slice(0, at + 1).flatMap((pick, i): Line[] => {
      const link = pick && pieceOf(i, pick.piece).link;
      if (!link) return [];
      const text = `- ${link[0]}: ${join(pick.place, link[1])}`;
      return i === at ? added(text) : plain(text);
    });
    return [...plain(AGENTS), ...links, ...extra];
  }
  if (name === 'CONTEXT.md') {
    const hasOutput = isDone(state, END - 1) && at >= END - 1;
    const isFix = path === '02_fix/CONTEXT.md' && isDone(state, END - 2);
    const text = isFix
      ? fixContext(hasOutput ? '../01_review/output/notes.md' : 'The notes from 01_review', hasOutput ? 'output/changes.md' : 'What changed')
      : reviewContext(hasOutput ? 'output/notes.md' : 'The notes');
    const marked = at === END - 1 && hasOutput;
    return [...plain(text).map((line): Line => (marked && line.text.includes('output/') ? { ...line, added: true } : line)), ...extra];
  }
  return TEXTS[name] ? [...plain(TEXTS[name]), ...extra] : null;
}
