export type Ease = 'linear' | 'ease-out' | 'ease-in';
/** Every value in the code that a level can change. */
export type Settings = { end: string; what: string; ms: string; ease: Ease; less: string };
type Key = keyof Settings;

const FIRST: Settings = { end: '0px', what: 'opacity', ms: '900ms', ease: 'linear', less: 'translate 300ms' };
export const FINISHED: Settings = { end: '200px', what: 'translate', ms: '300ms', ease: 'ease-out', less: 'none' };

export type Level = {
  name: string;
  title: string;
  why: string;
  /** What you just saw, said after playing both. */
  saw: string;
  /** The one value this level is about. */
  key: Key;
  /** Every value to try. The ones that don't match say what's different. */
  options: Record<string, string>;
  learned: string;
  /** Draws where the knob was, when the difference is hard to see. */
  trail?: true;
  /** Plays as if the device asks for less motion. */
  calm?: true;
};

export const LEVELS: Level[] = [
  {
    name: 'Where it ends', title: 'Move the knob to the other side', key: 'end',
    why: 'The code has two parts. The first says where the knob is when the switch is off. The second says where it is when the switch is on.',
    saw: 'The goal ends on the right. Yours stays on the left.',
    options: { '0px': 'Yours stays on the left. 0px means it doesn’t move at all.', '100px': 'Yours stops halfway. It has to go further.', '200px': '' },
    learned: 'You write where it starts and where it ends. Here, it ends 200 pixels to the right.',
  },
  {
    name: 'What changes', title: 'Make it slide', key: 'what',
    why: 'There’s a new line: transition. It tells the browser what to change little by little. Without the right word there, the knob jumps.',
    saw: 'The goal slides. Yours jumps.',
    options: { opacity: 'Yours still jumps. opacity is how see-through something is, and that doesn’t change here.', color: 'Yours still jumps. The colour of the knob doesn’t change, so there’s nothing to do slowly.', translate: '' },
    learned: 'translate is the position, and that’s what changes. You wrote the start and the end, and the browser drew everything between.',
  },
  {
    name: 'How long', title: 'Make it quicker', key: 'ms',
    why: 'The number says how long the slide takes. ms means milliseconds, and 1000ms is one second.',
    saw: 'The goal arrives first. Yours is still on its way.',
    options: { '900ms': 'Yours is too slow. It takes almost a second.', '300ms': '', '100ms': 'Yours is too quick now. It arrives before the goal, and it’s hard to see that it moved.' },
    learned: '300ms is less than a third of a second. You can follow it with your eyes, and you don’t have to wait.',
  },
  {
    name: 'How it stops', title: 'Make it stop gently', key: 'ease', trail: true,
    why: 'Both take 300ms, but the goal feels softer. The last word says how the speed changes on the way.',
    saw: 'The goal slows down, so its dots get closer near the end. Yours are all the same distance apart.',
    options: { linear: 'Yours has the same speed all the way, then stops hard. The dots are all the same distance apart.', 'ease-in': 'Yours does the opposite. It starts slowly and stops at full speed.', 'ease-out': '' },
    learned: 'ease-out starts fast and slows down at the end. It answers your press at once, then stops gently.',
  },
  {
    name: 'Less motion', title: 'Let people turn it off', key: 'less', calm: true,
    why: 'Movement can make some people feel ill, so they ask their device for less of it. The new part of the code is only for them. In this level, both switches act as if you had asked for that too.',
    saw: 'The goal just jumps, and here that’s right. Yours still slides.',
    options: { 'translate 300ms': 'Yours still slides. For these people it shouldn’t move at all.', 'translate 100ms': 'Yours is quicker, but it still slides.', none: '' },
    learned: 'none means no transition. The switch still works, it just doesn’t slide.',
  },
];

/** 0 is the start page, then the levels, then the end. */
export type State = { at: number; watched: boolean; pick: string; tried?: boolean };
export const LAST = LEVELS.length + 1;
export const levelOf = ({ at }: State): Level | undefined => LEVELS[at - 1];
export const open = (at: number): State => ({ at, watched: false, pick: LEVELS[at - 1] ? FIRST[LEVELS[at - 1]!.key] : '' });
export const START = open(0);
export const matches = (state: State) => !levelOf(state) || state.pick === FINISHED[levelOf(state)!.key];

/** Earlier levels are solved, later ones haven't happened. */
function until(at: number, pick: (key: Key) => string): Settings {
  return Object.fromEntries(LEVELS.map(({ key }, i) => [key, i + 1 < at ? FINISHED[key] : i + 1 === at ? pick(key) : FIRST[key]])) as Settings;
}
export const yours = ({ at, pick }: State): Settings => until(at || LAST, () => pick);
export const goal = ({ at }: State): Settings => (at === LAST ? until(1, (key) => FINISHED[key]) : until(at || LAST, (key) => FINISHED[key]));

export type Part = string | { value: string };
export type Line = { parts: Part[]; isNew?: boolean };
export const textOf = ({ parts }: Line) => parts.map((part) => (typeof part === 'string' ? part : part.value)).join('');

/** The code at a level. The value to change is marked, and what the level adds is new. */
export function codeFor(at: number, { end, what, ms, ease, less }: Settings): Line[] {
  const now = LEVELS[at - 1]?.key;
  const value = (key: Key, text: string): Part => (key === now ? { value: text } : text);
  return [
    { parts: ['/* off: where it starts */'] },
    { parts: ['.knob {'] },
    { parts: ['  translate: 0px;'] },
    ...(at >= 2 ? [{ parts: ['  transition: ', value('what', what), ' ', value('ms', ms), ' ', value('ease', ease), ';'], isNew: at === 2 }] : []),
    { parts: ['}'] },
    { parts: ['/* on: where it ends */'] },
    { parts: ['.on .knob {'] },
    { parts: ['  translate: ', value('end', end), ';'] },
    { parts: ['}'] },
    ...(at >= 5
      ? [
          { parts: ['/* for people who ask for less motion */'], isNew: at === 5 },
          { parts: ['@media (prefers-reduced-motion: reduce) {'], isNew: at === 5 },
          { parts: ['  .knob { transition: ', value('less', less), '; }'], isNew: at === 5 },
          { parts: ['}'], isNew: at === 5 },
        ]
      : []),
  ];
}
export const cssFor = (at: number, settings: Settings) => codeFor(at, settings).map(textOf).join('\n');

/** The same code, for one of the two switches on the page. */
export function scoped(css: string, side: string, calm = false) {
  const here = `[data-side='${side}']`;
  const own = css.replaceAll('.on .knob', '\0').replaceAll('.knob', `${here} .knob`).replaceAll('\0', `${here}.on .knob`);
  return calm ? own.replace('(prefers-reduced-motion: reduce)', 'all') : own;
}

/** One dot for every one of these, in milliseconds. */
export const EVERY = 50;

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

export type Dot = { ms: number; x: number };
/** Where the knob is every 50 ms. When it jumps, there's only the start and the end. */
export function dotsOf({ end, what, ms, ease }: Settings): Dot[] {
  const [far, long] = [parseInt(end), parseInt(ms)];
  if (what !== 'translate') return [{ ms: 0, x: 0 }, { ms: 0, x: far }];
  return Array.from({ length: long / EVERY + 1 }, (_, i) => ({ ms: i * EVERY, x: far * progress(ease, (i * EVERY) / long) }));
}
