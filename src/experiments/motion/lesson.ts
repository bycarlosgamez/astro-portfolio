export type Ease = 'linear' | 'ease-out' | 'ease-in';
/** What a word in the code is about. It's also the part of the drawing that lights up. */
export type Word = 'start' | 'end' | 'opacity' | 'distance' | 'transition' | 'time' | 'ease' | 'less';
export type Settings = { ms: number; ease: Ease; moves: boolean; less: boolean };

export const TIMES = [120, 240, 480];
export const EASES: Ease[] = ['linear', 'ease-out', 'ease-in'];
/** One little menu in the drawing for every one of these. */
export const EVERY = 40;

export const WORDS: Record<Word, string> = {
  start: 'How the menu looks while it’s closed. This is the start.',
  end: 'How it looks when it’s open. This is the end. The page adds the word “open” when you press the button.',
  opacity: 'How solid it is: 0 is invisible, 1 is solid. In the drawing, the little menus fill up.',
  distance: 'How far it is from its own place. 0 -16px is 16 pixels higher, and 0 0 is exactly in place.',
  transition: 'Asks the browser to draw everything between the start and the end. After it comes what changes, for how long, and how.',
  time: 'How long it takes. 1000ms is one second. More time makes the drawing longer.',
  ease: '',
  less: 'For people who ask their device for less motion. The menu still opens, but it doesn’t move.',
};
export const EASE_WORDS: Record<Ease, string> = {
  linear: 'The same speed all the way, so every step is the same size.',
  'ease-out': 'Starts fast and slows down at the end. Good for things that come in, because they react at once.',
  'ease-in': 'Starts slowly and gets faster. Good for things that leave. When something comes in, it can feel late.',
};
export const explain = (word: Word, { ease }: Settings) => (word === 'ease' ? EASE_WORDS[ease] : WORDS[word]);

type Part = string | { text: string; word: Word };
export type Line = Part[];
export const textOf = (line: Line) => line.map((part) => (typeof part === 'string' ? part : part.text)).join('');

/** The code on the page. The same text is what moves the menu. */
export function codeFor({ ms, ease, moves, less }: Settings): Line[] {
  const change = (what: string, word: Word, end: string): Line => ['    ', { text: what, word }, ' ', { text: `${ms}ms`, word: 'time' }, ' ', { text: ease, word: 'ease' }, end];
  return [
    [{ text: '.menu', word: 'start' }, ' {'],
    ['  ', { text: 'opacity', word: 'opacity' }, ': 0;'],
    ['  ', { text: 'translate', word: 'distance' }, ': 0 -16px;'],
    ...(moves ? [['  ', { text: 'transition', word: 'transition' }, ':'] as Line, change('opacity', 'opacity', ','), change('translate', 'distance', ';')] : []),
    ['}'],
    [''],
    [{ text: '.menu.open', word: 'end' }, ' {'],
    ['  ', { text: 'opacity', word: 'opacity' }, ': 1;'],
    ['  ', { text: 'translate', word: 'distance' }, ': 0 0;'],
    ['}'],
    ...(less ? [[''], ['@media (', { text: 'prefers-reduced-motion', word: 'less' }, ': reduce) {'], ['  .menu { transition: none; }'], ['}']] as Line[] : []),
  ];
}

/** Both versions as one list: what stays, what goes, and what's new under it. */
export function compare(now: Line[], then: Line[]): { line: Line; is: 'same' | 'old' | 'new' }[] {
  const [has, gets] = [now, then].map((lines) => new Set(lines.map(textOf)));
  const list: ReturnType<typeof compare> = [];
  let i = 0;
  let j = 0;
  while (i < now.length || j < then.length) {
    if (i < now.length && !gets!.has(textOf(now[i]!))) list.push({ line: now[i++]!, is: 'old' });
    else if (j < then.length && (i === now.length || !has!.has(textOf(then[j]!)))) list.push({ line: then[j++]!, is: 'new' });
    else { list.push({ line: then[j++]!, is: 'same' }); i++; }
  }
  return list;
}

/** Where a movement is at a moment, both from 0 to 1. The same curves the browser uses for these words. */
export function progress(ease: Ease, at: number): number {
  if (ease === 'linear' || at <= 0 || at >= 1) return Math.min(1, Math.max(0, at));
  const [x1, x2, y1, y2] = ease === 'ease-out' ? [0, 0.58, 0, 1] : [0.42, 1, 0, 1];
  const curve = (a: number, b: number, t: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t ** 2 * (1 - t) + t ** 3;
  let [low, high] = [0, 1];
  for (let n = 0; n < 30; n++) {
    const middle = (low + high) / 2;
    if (curve(x1!, x2!, middle) < at) low = middle;
    else high = middle;
  }
  return curve(y1!, y2!, low);
}

export type Moment = { ms: number; done: number };
/** The little menus: where the menu is every 40 ms. Without a transition there's only the start and the end. */
export const momentsOf = ({ ms, ease, moves }: Settings): Moment[] =>
  moves ? Array.from({ length: ms / EVERY + 1 }, (_, i) => ({ ms: i * EVERY, done: progress(ease, (i * EVERY) / ms) })) : [{ ms: 0, done: 0 }, { ms: 0, done: 1 }];

type Lesson = { title: string; why: string; next?: string; word?: Word };
/** Playing it, or changing the code. The lesson comes after it. */
export type Action = { step: number; title: string; why: string; kind: 'play' | 'change'; lesson?: Lesson };

export const STEPS = ['Start and end', 'Time', 'Speed'];
export const ACTIONS: Action[] = [
  {
    step: 0, kind: 'play', title: 'Open a menu',
    why: 'The code has two rules for the same menu. The first says how it looks closed, the second how it looks open. You always write the start and the end.',
    lesson: { title: 'It jumps', why: 'It went from the start to the end, with nothing between. The code says where to go, but not how to get there.', next: 'Next: give it time' },
  },
  {
    step: 1, kind: 'change', title: 'Give it time',
    why: 'The word transition asks the browser to draw what’s between. After it you say what changes, how long it takes, and how.',
  },
  {
    step: 1, kind: 'play', title: 'Open it again',
    why: 'The start and the end are the same as before. Only the way between them is new.',
    lesson: { title: 'The browser drew the rest', why: 'In the drawing, each little menu is 40 ms later than the one before. Press 120ms or 480ms, and see the drawing get shorter or longer.', next: 'Next: change the speed', word: 'time' },
  },
  {
    step: 2, kind: 'change', title: 'Change the speed on the way',
    why: 'With linear, the speed is the same from start to end, like a machine. Most things you see slow down before they stop. One word does that.',
  },
  {
    step: 2, kind: 'play', title: 'Open it again',
    why: 'The start, the end and the time are the same. Look at the steps between the little menus.',
    lesson: { title: 'Same time, different feeling', why: 'Big steps first, small ones at the end: it reacts at once, then arrives gently. Now press ease-in. It takes the same time, but it can feel late.', next: 'Next: one last rule', word: 'ease' },
  },
  {
    step: 2, kind: 'change', title: 'Let people turn it off',
    why: 'Movement can make some people feel ill, so they ask their device for less of it. This rule listens to that.',
    lesson: { title: 'A movement you can explain', why: 'Where it starts and ends, how long it takes, and how the speed changes. Press any word in the code to see its part in the drawing.', word: 'less' },
  },
];

export type State = { at: number; done: boolean; ms: number; ease: Ease };
export const START: State = { at: 0, done: false, ms: 240, ease: 'ease-out' };
export const END: State = { ...START, at: ACTIONS.length - 1, done: true };
export const actionOf = ({ at }: State) => ACTIONS[at]!;
export const isEnd = ({ at, done }: State) => done && at === ACTIONS.length - 1;
const CHANGES = ACTIONS.flatMap(({ kind }, i) => (kind === 'change' ? [i] : []));

/** What the code says now. */
export function settingsOf({ at, done, ms, ease }: State): Settings {
  const [moves, eased, less] = CHANGES.map((i) => at > i || (at === i && done));
  return { ms, ease: eased ? ease : 'linear', moves: moves!, less: less! };
}
export const act = (state: State): State => (state.done ? state : actionOf(state).lesson ? { ...state, done: true } : { ...state, at: state.at + 1 });
export const next = (state: State): State => (state.done && !isEnd(state) ? { ...state, at: state.at + 1, done: false } : state);
export function back(state: State): State {
  if (state.done) return { ...state, done: false };
  if (!state.at) return state;
  const at = state.at - 1;
  return { ...state, at, done: Boolean(ACTIONS[at]!.lesson) };
}
/** The code after the action on screen, when it changes the code. */
export const settingsAfter = (state: State) => settingsOf(act(state));
/** Other values to try for a word, once it's been explained. */
export const choicesFor = (word: Word | null, { moves, ease }: Settings, state: State): (number | Ease)[] =>
  word === 'time' && moves ? TIMES : word === 'ease' && (ease !== 'linear' || state.at > CHANGES[1]!) ? EASES : [];
