import { QUESTIONS, STEPS } from './steps.ts';
import { choose, go, isOpen, START, viewOf } from './state.ts';

type Point = [number, number];
const half = (n: number) => Math.round(n * 2) / 2;
const toPath = (points: Point[]) => `M${points.map(([x, y]) => `${half(x)} ${half(y)}`).join('L')}`;
/** From the result back to the upright part of the line that leads to it. */
const GUTTER_PX = 16;
/** How far inside the result's top and bottom the line may end. */
const INSET_PX = 24;

export function mountFolder(root: HTMLElement) {
  const find = <T extends Element = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const all = (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)];
  const path = find<SVGPathElement>('[data-path]');
  const guess = find<SVGPathElement>('[data-guess]');
  const status = find('[data-status]');
  let state = START;

  const draw = () => {
    const frame = root.getBoundingClientRect();
    const box = (element: Element) => {
      const { x, y, width: w, height: h } = element.getBoundingClientRect();
      return { x: x - frame.x - root.clientLeft, y: y - frame.y - root.clientTop, w, h };
    };
    const numbers = viewOf(state).read.map((id) => box(find(`[data-row='${id}'] [data-number]`)));
    const tree = box(find('[data-tree]'));
    const result = box(find('[data-outcome]'));
    const last = numbers.at(-1);
    // Side by side, the line goes on to the result. Stacked, it stays in the folder.
    const beside = result.x > tree.x + 100;
    const gutter = result.x - GUTTER_PX;

    const points: Point[] = [];
    if (last) {
      const [x, y] = [last.x + last.w / 2, last.y + last.h / 2];
      points.push([x, tree.y], ...numbers.map((number): Point => [x, number.y + number.h / 2]));
      if (beside) {
        const end = Math.min(Math.max(y, result.y + INSET_PX), result.y + result.h - INSET_PX);
        points.push([gutter, y], [gutter, end], [result.x, end]);
      }
    }
    path.setAttribute('d', points.length ? toPath(points) : '');
    // Nothing to read: the request goes straight to the result.
    const middle = result.y + result.h / 2;
    guess.setAttribute('d', !last && beside ? toPath([[gutter, tree.y], [gutter, middle], [result.x, middle]]) : '');
  };

  const render = () => {
    const { key, rows, extra, read, done } = viewOf(state);
    for (const view of all('[data-view]')) view.hidden = view.dataset.view !== key;
    for (const group of all('[data-choices]')) group.hidden = Number(group.dataset.choices) !== state.at;
    for (const option of all('[data-option]')) {
      option.setAttribute('aria-pressed', String(state.picks[Number(option.dataset.of)] === option.dataset.option));
    }
    for (const row of all('[data-row]')) {
      const id = row.dataset.row as (typeof rows)[number];
      const at = read.indexOf(id);
      row.hidden = !rows.includes(id);
      row.dataset.order = at < 0 ? '' : String(at + 1);
      row.querySelector('[data-number]')!.textContent = at < 0 ? '' : String(at + 1);
      row.querySelector<HTMLElement>('[data-extra]')!.hidden = id !== extra;
      row.querySelector('[data-said]')!.textContent = at < 0 ? 'not read' : `read ${at + 1} of ${read.length}`;
    }
    find('[data-empty]').hidden = rows.length > 0;
    all('[data-step]').forEach((step, i) => {
      const button = step.querySelector('button')!;
      const finished = isOpen(state, i) && viewOf({ ...state, at: i }).done;
      button.disabled = !isOpen(state, i);
      if (i === state.at) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
      step.querySelector<HTMLElement>('[data-answer]')!.hidden = !finished;
    });
    find('[data-ask]').textContent = `“${STEPS[state.at]!.ask}”`;
    find('[data-now]').textContent = `Step ${state.at + 1} of ${QUESTIONS.length}: ${QUESTIONS[state.at]!.asks}`;
    find('[data-next]').hidden = !done || !isOpen(state, state.at + 1);
    find('[data-end]').hidden = !done || state.at + 1 < STEPS.length;
    find('[data-again]').hidden = state.at === 0 && !state.picks[0];
    draw();
  };

  /** Draws the line again from the start. */
  const follow = () => {
    for (const animation of path.getAnimations()) {
      animation.cancel();
      animation.play();
    }
  };
  const visible = (selector: string) => all(selector).find((element) => element.checkVisibility());

  const show = (at: number) => {
    state = go(state, at);
    render();
    follow();
    const title = visible('[data-view] h2')!;
    title.focus({ preventScroll: true });
    find('[data-top]').scrollIntoView({ block: 'nearest' });
    status.textContent = `Step ${state.at + 1} of ${QUESTIONS.length}.`;
  };

  for (const option of all('[data-option]')) {
    option.addEventListener('click', () => {
      state = choose(state, option.dataset.option!);
      render();
      follow();
      const { title, lesson, why } = STEPS[state.at]!.options.find(({ id }) => id === option.dataset.option)!;
      status.textContent = `${title}. ${lesson}${/[.!?]$/.test(lesson) ? '' : '.'} ${why}`;
    });
  }
  all('[data-step] button').forEach((button, i) => button.addEventListener('click', () => show(i)));
  find('[data-next]').addEventListener('click', () => show(state.at + 1));
  find('[data-again]').addEventListener('click', () => {
    state = START;
    show(0);
  });

  const observer = new ResizeObserver(draw);
  for (const element of [root, find('[data-tree]'), find('[data-outcome]')]) observer.observe(element);
  void document.fonts.ready.then(draw);
  render();
  root.dataset.ready = '';
}
