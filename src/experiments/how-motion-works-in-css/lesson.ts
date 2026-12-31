export type Ease = 'linear' | 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out';
/** Every value in the code that a level can change. */
export type Settings = { end: string; what: string; ms: string; ease: Ease; less: string };
type Key = keyof Settings;

const FIRST: Settings = { end: '0px', what: 'opacity', ms: '900ms', ease: 'linear', less: '300ms' };
export const FINISHED: Settings = { end: '200px', what: 'translate', ms: '300ms', ease: 'ease-out', less: 'none' };

export type Gauge = { kind: 'ruler' | 'time'; step: number; lines: number; names: number[]; unit: string; help: string };

export type Level = {
  name: string;
  title: string;
  why: string;
  /** What you just saw, said after playing both. */
  saw: string;
  /** The one value this level is about. */
  key: Key;
  /** How to write it, and the words there are. */
  hint: string;
  words?: Record<string, string>;
  learned: string;
  /** Measures both switches, so a number can be read instead of guessed. */
  gauge?: Gauge;
  /** Draws where the knob was, when the difference is hard to see. */
  trail?: true;
  /** Plays as if the device asks for less motion. */
  calm?: true;
};

export const LEVELS: Level[] = [
  {
    name: 'Where it ends', title: 'Move the knob to the other side', key: 'end',
    why: 'The code has two parts: where the knob is when the switch is off, and where it is when it’s on. px means pixels, the tiny squares that make up your screen.',
    saw: 'The goal ends on the right. Yours stays on the left.',
    hint: 'How far did the goal go? Count the steps on its ruler. Then write the number and px together, like 50px.',
    gauge: { kind: 'ruler', step: 50, lines: 4, names: [0, 100], unit: 'px', help: 'The rulers show how far each knob goes. Each step is 50px.' },
    learned: 'You write where it starts and where it ends. Here, it ends 200 pixels to the right.',
  },
  {
    name: 'What changes', title: 'Make it slide', key: 'what',
    why: 'There’s a new line: transition. It tells the browser what to change little by little. Without the right word there, the knob jumps.',
    saw: 'The goal slides. Yours jumps.',
    hint: 'Write one of these words. What changes when the switch moves?',
    words: { opacity: 'how see-through it is', color: 'the colour of its text', translate: 'its position' },
    learned: 'translate is the position, and that’s what changes. You wrote the start and the end, and the browser drew everything between.',
  },
  {
    name: 'How long', title: 'Make it quicker', key: 'ms',
    why: 'The number says how long the slide takes. ms means milliseconds, and 1000ms is one second.',
    saw: 'The goal arrives first. Yours is still on its way.',
    hint: 'How long did the goal take? Count the steps its bar filled. Then write the number and ms together, like 500ms.',
    gauge: { kind: 'time', step: 100, lines: 10, names: [0, 500], unit: 'ms', help: 'The bars show how long each one takes. Each step is 100ms.' },
    learned: '300ms is less than a third of a second. You can follow it with your eyes, and you don’t have to wait.',
  },
  {
    name: 'How it stops', title: 'Make it stop gently', key: 'ease', trail: true,
    why: 'Both take 300ms, but the goal feels softer. The last word says how the speed changes on the way.',
    saw: 'The goal slows down, so its dots get closer near the end. Yours are all the same distance apart.',
    hint: 'Write one of these words. Which one slows down at the end?',
    words: { linear: 'the same speed all the way', 'ease-in': 'slow first, then fast', 'ease-out': 'fast first, then slow' },
    learned: 'ease-out starts fast and slows down at the end. It answers your press at once, then stops gently.',
  },
  {
    name: 'Less motion', title: 'Let people turn it off', key: 'less', calm: true,
    why: 'Movement can make some people feel ill, so they ask their device for less of it. The new part of the code is only for them. In this level, both switches act as if you had asked for that too.',
    saw: 'The goal just jumps, and here that’s right. Yours still slides.',
    hint: 'Write one of these. Which one stops the slide?',
    words: { '100ms': 'slide, but quicker', none: 'no transition at all' },
    learned: 'none means no transition. The switch still works, it just doesn’t slide.',
  },
];

const EASES: Record<Ease, [number, number, number, number]> = {
  linear: [0, 0, 1, 1], ease: [0.25, 0.1, 0.25, 1], 'ease-in': [0.42, 0, 1, 1], 'ease-out': [0, 0, 0.58, 1], 'ease-in-out': [0.42, 0, 0.58, 1],
};

/** Reads what someone wrote. Only values that are understood here ever get into the page's code. */
export function understand(key: Key, written: string, isReal: (key: Key, text: string) => boolean = () => false): { value: string } | { problem: string } {
  const text = written.trim().replace(/\s*;$/, '').replace(/\s+/g, ' ').toLowerCase();
  if (!text) return { problem: 'The box is empty. Write a value in it.' };
  const [, number, unit] = /^(-?\d*\.?\d+) ?([a-z%]*)$/.exec(text) ?? [];
  if (key === 'end' || key === 'ms') {
    const units = key === 'end' ? ['px'] : ['ms', 's'];
    if (!number) return { problem: `This needs a number and ${units[0]}, like ${key === 'end' ? '50px' : '500ms'}.` };
    if (!unit) return { problem: `Add ${units[0]} after the number: ${number}${units[0]}. The browser needs to know what the number means.` };
    if (!units.includes(unit)) return { problem: `Use ${units[0]} here, not ${unit}.` };
    if (text.includes(' ')) return { problem: `Take out the space: ${number}${unit}.` };
    const size = Math.round(Number(number) * (unit === 's' ? 1000 : 1));
    if (key === 'ms' && size < 0) return { problem: 'Time can’t be less than 0.' };
    if (key === 'ms' && size > 5000) return { problem: 'That’s a long wait. Try something under 5000ms.' };
    return { value: `${size}${units[0]}` };
  }
  if (key === 'ease' && Object.hasOwn(EASES, text)) return { value: text };
  if (key === 'what' && ['opacity', 'color', 'translate', 'all'].includes(text)) return { value: text };
  if (key === 'less') {
    const [, before = '', time, seconds] = /^(translate |all )?(\d{0,4}\.?\d+)(m?s)$/.exec(text) ?? [];
    const ms = Math.round(Number(time) * (seconds === 's' ? 1000 : 1));
    if (text === 'none') return { value: text };
    if (ms <= 5000) return { value: `${before}${ms}ms` };
  }
  if (text.length <= 24 && isReal(key, text)) return { problem: `“${text}” is real CSS, but it isn’t what this level needs. Use one of the words in the list.` };
  return { problem: `The browser doesn’t know “${text.length > 24 ? `${text.slice(0, 24)}…` : text}” here. Check the spelling with the words in the list.` };
}

/** What's different, when a value works but doesn't match. */
export function difference(key: Key, value: string): string {
  const size = parseInt(value);
  if (key === 'end') return size === 0 ? 'Yours stays on the left. 0px means it doesn’t move at all.' : size < 0 ? 'Yours goes the wrong way. A number below 0 moves it to the left.' : size < 200 ? 'Yours stops too early. It has to go further.' : 'Yours goes too far. It leaves the switch.';
  if (key === 'what') return `Yours still jumps. ${value} doesn’t change here, so there’s nothing to do little by little.`;
  if (key === 'ms') return size > 300 ? 'Yours is slower than the goal. It needs less time.' : 'Yours is quicker than the goal. It needs more time.';
  if (key === 'less') return 'Yours still slides. For these people it shouldn’t move at all.';
  return {
    linear: 'Yours has the same speed all the way, then stops hard. The dots are all the same distance apart.',
    'ease-in': 'Yours does the opposite. It starts slowly and stops at full speed.',
    ease: 'Close! ease also slows down at the end, but it starts more slowly than the goal.',
    'ease-in-out': 'Yours stops gently, but it also starts slowly. The goal starts fast.',
    'ease-out': '',
  }[value as Ease];
}

/** 0 is the start page, then the levels, then the end. */
export type State = { at: number; watched: boolean; pick: string; tried?: boolean; problem?: string; misses?: number; /** In the box, but not tried yet. */ typed?: string };
export const LAST = LEVELS.length + 1;
export const levelOf = ({ at }: State): Level | undefined => LEVELS[at - 1];
export const open = (at: number): State => ({ at, watched: false, pick: LEVELS[at - 1] ? FIRST[LEVELS[at - 1]!.key] : '' });
export const START = open(0);
/** A place that was kept. What makes no sense is a new start, because the value goes into the page's CSS. */
export function restore(kept: string | null, isReal?: (key: Key, text: string) => boolean): State {
  try {
    const { at, watched, pick, tried, problem, misses, typed } = JSON.parse(kept ?? '');
    if (!Number.isInteger(at) || at < 0 || at > LAST) return START;
    const level = LEVELS[at - 1];
    const read = level ? understand(level.key, String(pick), isReal) : { value: '' };
    if (!('value' in read)) return open(at);
    return {
      at, watched: watched === true, pick: read.value,
      ...(tried === true && { tried }),
      ...(typeof problem === 'string' && { problem }),
      ...(Number.isInteger(misses) && { misses }),
      ...(typeof typed === 'string' && { typed }),
    };
  } catch {
    return START;
  }
}
/** Values that move just like the goal, and why the goal's own is better. */
function alsoRight(state: State): string | undefined {
  const key = levelOf(state)?.key;
  if (key === 'what' && state.pick === 'all') return 'all means everything that changes, so it slides too. It’s safer to name only what should move, so the next level says translate.';
  if (key === 'less' && /\b0ms$/.test(state.pick)) return '0ms is no time at all, so it doesn’t slide. none says that more clearly, so the finished code says none.';
}
export const matches = (state: State) => !levelOf(state) || state.pick === FINISHED[levelOf(state)!.key] || Boolean(alsoRight(state));
/** What to say when it matches. */
export const learnedFrom = (state: State) => alsoRight(state) ?? levelOf(state)?.learned ?? '';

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

/** The finished code in a small page of its own, so it does something wherever it's pasted. */
export const pageFor = (settings: Settings) => `<!DOCTYPE html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>A switch that moves well</title>
<style>
/* how it moves */
${cssFor(LAST, settings)}

/* how it looks */
.switch {
  box-sizing: border-box;
  width: 256px;
  height: 56px;
  padding: 2px;
  color: #020617;
  background: none;
  border: 2px solid;
  border-radius: 28px;
  cursor: pointer;
}
.knob {
  display: block;
  width: 48px;
  height: 48px;
  background: currentcolor;
  border-radius: 50%;
}
</style>

<button class="switch" type="button" role="switch" aria-checked="false" aria-label="Move the knob">
  <span class="knob"></span>
</button>

<script>
// Pressing the switch adds .on, and pressing it again takes it away.
const button = document.querySelector('.switch');
button.addEventListener('click', () => {
  const on = button.classList.toggle('on');
  button.setAttribute('aria-checked', on);
});
<\/script>
</html>
`;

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
  const [x1, y1, x2, y2] = EASES[ease];
  const curve = (a: number, b: number, t: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t ** 2 * (1 - t) + t ** 3;
  let [low, high] = [0, 1];
  for (let n = 0; n < 30; n++) {
    const middle = (low + high) / 2;
    if (curve(x1, x2, middle) < at) low = middle;
    else high = middle;
  }
  return curve(y1, y2, low);
}

/** How the knob moves for people who ask for less motion: only the last part of the code counts. */
export function withLessMotion(settings: Settings): Settings {
  const ms = parseInt(settings.less.replace(/^\D+/, '')) || 0;
  return { ...settings, what: ms ? 'all' : 'opacity', ms: `${ms}ms`, ease: 'ease' };
}

export type Dot = { ms: number; x: number };
/** Where the knob is every 50 ms. When it jumps, there's only the start and the end. */
export function dotsOf({ end, what, ms, ease }: Settings): Dot[] {
  const [far, long] = [parseInt(end), parseInt(ms)];
  if (what !== 'translate' && what !== 'all') return [{ ms: 0, x: 0 }, { ms: 0, x: far }];
  const times = Array.from({ length: Math.ceil(long / EVERY) }, (_, i) => i * EVERY);
  return [...times, long].map((ms) => ({ ms, x: long ? far * progress(ease, ms / long) : far }));
}
