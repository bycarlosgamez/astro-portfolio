import { codeFor, cssFor, dotsOf, FINISHED, goal, LAST, LEVELS, levelOf, matches, open, scoped, START, yours, type State } from './lesson.ts';

export function mountMotion(root: HTMLElement) {
  const find = <T extends Element = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const all = (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)];
  const make = (tag: string, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
  const text = (selector: string, words: string) => { find(selector).textContent = words; };
  const show = (selector: string, on: boolean) => { for (const one of all(selector)) one.hidden = !on; };
  const lanes = { goal: find("[data-side='goal']"), yours: find("[data-side='yours']") };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  /** The code on the page is the code that moves the knob. */
  const running = document.head.appendChild(document.createElement('style'));

  let state: State = START;
  /** Where you were, while you look at the finished code. */
  let kept: State | null = null;
  /** Counts the plays, so an old one stops when a new one starts. */
  let play = 0;
  let playing = false;

  const settingsOf = (side: string) => (side === 'goal' ? goal(state) : yours(state));
  const isLevel = () => Boolean(levelOf(state));

  const renderCoach = () => {
    const level = levelOf(state);
    const end = state.at === LAST;
    text('[data-count]', level ? `Level ${state.at} of ${LEVELS.length}` : '');
    show('[data-count]', Boolean(level));
    text('[data-title]', level?.title ?? (kept ? 'The finished code' : end ? 'You made it move well' : 'Learn to make things move, with code'));
    text('[data-why]', level?.why ?? (kept ? 'This is the code the five levels build. These are the parts that make the switch move well.' : end
      ? 'After level 1, the knob only jumped. Now it slides and stops gently. These are the parts of the code that do it.'
      : 'This switch moves well. In five short levels you’ll write the code that does it, one small change at a time. You don’t need to know any code.'));
    show('[data-recap]', end);
    show('[data-levels]', !end);
    find('[data-list]').replaceChildren(...LEVELS.map(({ name }, i) => {
      const is = i + 1 < state.at ? 'done' : i + 1 === state.at ? 'now' : 'later';
      const item = make('li');
      item.dataset.state = is;
      if (is === 'now') item.setAttribute('aria-current', 'step');
      item.append(find<HTMLTemplateElement>('[data-tick]').content.cloneNode(true), name);
      if (is === 'done') item.append(make('span', 'sr-only', ', done'));
      return item;
    }));
    show('[data-back]', state.at > 0 && !kept);
    show('[data-again]', state.at > 1 && !kept);
  };

  const renderCode = () => {
    const level = levelOf(state);
    const at = state.at || LAST;
    find('[data-code]').replaceChildren(...codeFor(at, yours(state)).map(({ parts, isNew }) => {
      const item = make('li');
      if (isNew) item.dataset.new = '';
      if (String(parts[0]).startsWith('/*')) item.className = 'note';
      item.append(...parts.map((part) => (typeof part === 'string' ? part : make('mark', '', part.value))));
      return item;
    }));
    find('[data-options]').replaceChildren(...Object.keys(level?.options ?? {}).map((value) => {
      const button = Object.assign(make('button', 'choice', value) as HTMLButtonElement, { type: 'button' });
      button.setAttribute('aria-pressed', String(value === state.pick));
      button.addEventListener('click', () => {
        state = { ...state, pick: value, tried: true };
        renderCode();
        [...find('[data-options]').children].forEach((one) => { if (one.textContent === value) (one as HTMLElement).focus({ preventScroll: true }); });
        run();
      });
      return button;
    }));
    // On the start page and at the end, the other switch has its own code.
    const other = isLevel() ? state.at : LAST;
    running.textContent = [scoped(cssFor(other, goal(state)), 'goal', level?.calm), scoped(cssFor(at, yours(state)), 'yours', level?.calm)].join('\n');
  };

  /** The dots. They come as the knob gets to them. */
  const hasDots = () => state.at === LAST || Boolean(levelOf(state)?.trail) || (calm.matches && state.at >= 2 && !levelOf(state)?.calm);
  const renderDots = () => {
    show('.dots, [data-dots-help]', hasDots());
    for (const [side, lane] of Object.entries(lanes)) {
      lane.querySelector('.dots')!.replaceChildren(...dotsOf(settingsOf(side)).map(({ ms, x }) => {
        const dot = make('span', 'dot');
        dot.dataset.ms = String(ms);
        dot.style.setProperty('--x', `${x}px`);
        return dot;
      }));
    }
  };
  const reveal = (side: string, ms: number) => {
    for (const dot of lanes[side as 'goal'].querySelectorAll<HTMLElement>('.dot')) dot.toggleAttribute('data-seen', Number(dot.dataset.ms) <= ms);
  };

  /** What to press now, and what happened. */
  const renderDoing = () => {
    const level = levelOf(state);
    const solved = matches(state) && state.watched && !playing;
    const { tried } = state;
    lanes.goal.hidden = state.at === 0;
    text("[data-side='goal'] .who", state.at === LAST ? 'Level 1' : 'Goal');
    text("[data-side='yours'] .who", state.at === LAST ? 'Finished' : state.at ? 'Yours' : 'The switch');
    show('[data-number]', isLevel());
    text('[data-watch]', level ? 'Watch both switches' : state.at === LAST ? 'Compare them' : 'Try it');
    const main = find('[data-play]');
    main.textContent = !state.at ? (state.watched ? 'Play again' : 'Play') : state.watched ? 'Play both again' : 'Play both';
    main.className = state.watched || state.at === LAST ? 'outlined' : 'solid';
    show('[data-slow]', state.at === LAST || (state.watched && Boolean(level?.trail)));
    text('[data-saw]', level && state.watched && !tried && !playing ? level.saw : '');
    show('[data-change]', state.at === LAST || (Boolean(level) && state.watched));
    text('[data-ask]', level ? 'Change the marked part until yours matches the goal' : 'The code');
    show('[data-options]', Boolean(level));
    find('[data-options]').setAttribute('aria-label', 'Values to try');
    const verdict = find('[data-verdict]');
    verdict.replaceChildren();
    verdict.dataset.is = solved ? 'match' : '';
    if (level && tried && !playing) {
      if (solved) verdict.append(find<HTMLTemplateElement>('[data-tick]').content.cloneNode(true), make('strong', '', 'It matches.'), ' ', level.learned);
      else verdict.append(make('strong', '', 'Not yet.'), ' ', level.options[state.pick]!);
    }
    show('[data-start]', !state.at && solved);
    show('[data-next]', isLevel() && solved);
    text('[data-next]', state.at === LEVELS.length ? 'See what you made' : `Go to level ${state.at + 1}`);
    show('[data-copy]', state.at === LAST);
    show('[data-return]', Boolean(kept));
    find('[data-copy]').className = kept ? 'outlined' : 'solid';
    text('[data-return]', kept?.at ? `Back to level ${kept.at}` : 'Back to the start');
    show('[data-finished]', state.at !== LAST);
  };

  const place = (on: boolean) => {
    for (const lane of Object.values(lanes)) {
      const knob = lane.querySelector<HTMLElement>('.knob')!;
      knob.style.transition = 'none';
      lane.classList.toggle('on', on);
      knob.getBoundingClientRect();
      knob.style.transition = '';
    }
  };

  /** Both go back to the start, wait a moment, and go at the same time. */
  async function run(slowly = false) {
    const mine = ++play;
    const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
    playing = true;
    place(false);
    renderDots();
    renderDoing();
    // On a small screen, the switches come into view before they move.
    toView(lanes.yours);
    if (state.at) toView(lanes.goal);
    await wait(350);
    if (mine !== play) return;
    for (const lane of Object.values(lanes)) lane.classList.add('on');
    await Promise.all(Object.entries(lanes).map(async ([side, lane]) => {
      const [movement] = lane.querySelector('.knob')!.getAnimations();
      if (movement) {
        movement.playbackRate = slowly ? 0.15 : 1;
        while (mine === play && movement.playState === 'running') {
          reveal(side, Number(movement.currentTime));
          await new Promise(requestAnimationFrame);
        }
      }
      if (mine === play) reveal(side, Infinity);
    }));
    await wait(250);
    if (mine !== play) return;
    playing = false;
    const first = !state.watched;
    state = { ...state, watched: true };
    renderDoing();
    // The next thing to press is on screen.
    const next = find('[data-next]');
    if (!next.hidden) toView(next);
    else if (first && isLevel()) toView(find('[data-options]'));
  }
  const toView = (element: HTMLElement) => element.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });

  const render = () => {
    root.dataset.at = String(state.at);
    renderCoach();
    renderCode();
    renderDots();
    renderDoing();
  };

  /** Opens a level, and starts reading it from the top. */
  function go(to: State) {
    play++;
    playing = false;
    state = to;
    render();
    place(state.at === LAST);
    if (state.at === LAST) for (const side of Object.keys(lanes)) reveal(side, Infinity);
    text('[data-status]', '');
    find('[data-title]').focus({ preventScroll: true });
    if (root.getBoundingClientRect().top < 0 || find('[data-play]').getBoundingClientRect().bottom > innerHeight) root.scrollIntoView();
  }

  find('[data-play]').addEventListener('click', () => run());
  find('[data-slow]').addEventListener('click', () => run(true));
  for (const one of all('[data-start], [data-next]')) one.addEventListener('click', () => go(open(state.at + 1)));
  find('[data-back]').addEventListener('click', () => go(open(state.at - 1)));
  find('[data-again]').addEventListener('click', () => go(START));
  find('[data-finished]').addEventListener('click', () => { const from = state; kept = from; go(open(LAST)); });
  find('[data-return]').addEventListener('click', () => { const to = kept!; kept = null; go(to); });
  find('[data-copy]').addEventListener('click', async () => {
    const worked = await navigator.clipboard.writeText(cssFor(LAST, FINISHED)).then(() => true, () => false);
    text('[data-status]', worked ? 'Copied.' : 'Your browser didn’t allow copying. Select the code instead.');
  });

  const setCalm = () => { root.toggleAttribute('data-calm', calm.matches); render(); };
  calm.addEventListener('change', setCalm);
  setCalm();
  place(false);
  root.dataset.ready = '';
}
