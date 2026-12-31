import { codeFor, cssFor, difference, dotsOf, FINISHED, goal, LAST, learnedFrom, LEVELS, levelOf, matches, open, pageFor, restore, scoped, START, understand, withLessMotion, yours, type State } from './lesson.ts';
import { placeOf } from '../place.ts';

/** Asks the browser, so real CSS is never called unknown. */
const isReal = (key: string, text: string) =>
  key === 'what' ? text === 'none' || CSS.supports(text, 'initial')
  : key === 'ease' ? CSS.supports('transition-timing-function', text)
  : CSS.supports('transition', text) && (/\d/.test(text) || CSS.supports(text, 'initial'));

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

  const place = placeOf('motion');
  let state: State = restore(place.read(), isReal);
  /** Where you were, while you look at the finished code. */
  let kept: State | null = null;
  /** Where you were before Start again, until you start. */
  let before: State | null = null;
  const keep = () => place.keep(kept ?? state);
  /** Counts the plays, so an old one stops when a new one starts. */
  let play = 0;
  let playing = false;

  const settingsOf = (side: string) => (side === 'goal' ? goal(state) : yours(state));
  const isLevel = () => Boolean(levelOf(state));

  const renderCoach = () => {
    const level = levelOf(state);
    const end = state.at === LAST;
    text('[data-count]', level ? `Level ${state.at} of ${LEVELS.length}` : 'Five levels');
    show('[data-count]', !end);
    text('[data-title]', level?.title ?? (kept ? 'The finished code' : end ? 'You made it move well' : 'Learn to make things move, with code'));
    text('[data-why]', level?.why ?? (kept ? 'This is the code the five levels build. These are the parts that make the switch move well.' : end
      ? 'After level 1, the knob only jumped. Now it slides and stops gently. These are the parts of the code that do it.'
      : 'This switch moves well. In five short levels you’ll write the code that does it, one small change at a time. You don’t need to know any code.'));
    show('[data-recap]', end);
    show('[data-list]', !end);
    find('[data-list]').replaceChildren(...LEVELS.map(({ name }, i) => {
      const is = i + 1 < state.at ? 'done' : i + 1 === state.at ? 'now' : 'later';
      const item = make('li');
      item.dataset.state = is;
      if (is === 'now') item.setAttribute('aria-current', 'step');
      item.append(find<HTMLTemplateElement>('[data-tick]').content.cloneNode(true), make('span', 'sr-only', is === 'done' ? `${name}, done` : name));
      return item;
    }));
    show('[data-back]', state.at > 0 && !kept);
    show('[data-again]', state.at > 1 && !kept);
    show('[data-undo]', state.at === 0 && Boolean(before));
  };

  const renderCode = () => {
    const level = levelOf(state);
    const at = state.at || LAST;
    find('[data-code]').replaceChildren(...codeFor(at, yours(state)).map(({ parts, isNew }) => {
      const item = make('li');
      if (isNew) item.dataset.new = '';
      if (String(parts[0]).startsWith('/*')) item.className = 'note';
      let plain = '';
      // A word like ease-out; stays in one piece on a narrow screen.
      const flush = () => {
        item.append(...plain.split(/(\S+-\S+)/).map((piece) => (/\S-\S/.test(piece) ? make('span', 'whole', piece) : piece)));
        plain = '';
      };
      for (const part of parts) {
        if (typeof part === 'string') plain += part;
        else {
          flush();
          item.append(field(state.typed ?? part.value));
        }
      }
      flush();
      return item;
    }));
    text('[data-hint]', level?.hint ?? '');
    find('[data-words]').replaceChildren(...Object.entries(level?.words ?? {}).map(([word, means]) => {
      const row = make('div');
      row.append(make('dt', '', word), make('dd', '', means));
      return row;
    }));
    setRunning();
  };

  /** The one part of the code you write yourself. It starts with the value it has now. */
  const field = (value: string) => {
    const input = Object.assign(document.createElement('input'), { type: 'text', value, autocomplete: 'off', spellcheck: false });
    input.setAttribute('autocapitalize', 'off');
    input.setAttribute('autocorrect', 'off');
    input.setAttribute('aria-label', `The code to change: ${levelOf(state)!.name.toLowerCase()}`);
    input.setAttribute('aria-describedby', 'motion-hint motion-verdict');
    const fit = () => { input.style.width = `${Math.max(input.value.length, 4) + 1}ch`; };
    input.addEventListener('input', () => { fit(); state = { ...state, typed: input.value }; keep(); });
    input.addEventListener('focus', () => input.select());
    if (state.problem) input.setAttribute('aria-invalid', 'true');
    fit();
    return input;
  };
  const write = (written: string) => {
    const level = levelOf(state)!;
    const input = find<HTMLInputElement>('[data-code] input');
    const read = understand(level.key, written, isReal);
    const { problem, typed, ...rest } = state;
    if ('problem' in read) {
      play++;
      playing = false;
      state = { ...rest, tried: true, typed: written, problem: read.problem, misses: (state.misses ?? 0) + 1 };
      input.setAttribute('aria-invalid', 'true');
      input.focus({ preventScroll: true });
      renderDoing();
      toView(find('[data-answers]'));
      return;
    }
    state = { ...rest, pick: read.value, tried: true };
    if (!matches(state)) state.misses = (state.misses ?? 0) + 1;
    input.value = read.value;
    input.dispatchEvent(new Event('input'));
    input.removeAttribute('aria-invalid');
    // Closes the keyboard on a phone, so the switches can be seen.
    if (matchMedia('(pointer: coarse)').matches) input.blur();
    setRunning();
    run();
  };

  const setRunning = () => {
    const level = levelOf(state);
    const at = state.at || LAST;
    // On the start page and at the end, the other switch has its own code.
    const other = isLevel() ? state.at : LAST;
    running.textContent = [scoped(cssFor(other, goal(state)), 'goal', level?.calm), scoped(cssFor(at, yours(state)), 'yours', level?.calm)].join('\n');
  };

  /** The dots. They come as the knob gets to them. */
  const gauge = () => levelOf(state)?.gauge;
  const hasDots = () => state.at === LAST || gauge()?.kind === 'ruler' || Boolean(levelOf(state)?.trail) || (calm.matches && state.at >= 2 && !gauge());
  const renderDots = () => {
    show('.dots', hasDots());
    show('[data-dots-help]', hasDots() || Boolean(gauge()));
    text('[data-dots-help]', gauge()?.help ?? `The dots show where the knob ${calm.matches ? 'would be' : 'was'} every 50ms. Big gaps are fast, small gaps are slow.`);
    show('.gauge, [data-measured]', Boolean(gauge()));
    for (const [side, lane] of Object.entries(lanes)) {
      lane.querySelector('.dots')!.replaceChildren(...dotsOf(levelOf(state)?.calm ? withLessMotion(settingsOf(side)) : settingsOf(side)).map(({ ms, x }) => {
        const dot = make('span', 'dot');
        dot.dataset.ms = String(ms);
        dot.style.setProperty('--x', `${x}px`);
        return dot;
      }));
      renderGauge(lane.querySelector<HTMLElement>('.gauge')!);
    }
  };
  /** A line for every step, with a number on a few of them. The rest is counting. */
  const renderGauge = (element: HTMLElement) => {
    const measure = gauge();
    if (!measure) return element.replaceChildren();
    element.dataset.kind = measure.kind;
    element.replaceChildren(make('span', 'bar'), ...Array.from({ length: measure.lines + 1 }, (_, i) => {
      const line = make('span', 'line');
      line.style.setProperty('--at', String(i / measure.lines));
      if (measure.names.includes(i * measure.step)) line.append(make('span', 'name', i ? `${i * measure.step}${measure.unit}` : '0'));
      return line;
    }));
  };
  const measured = (side: string) => {
    const measure = gauge();
    const { end, ms } = settingsOf(side);
    return measure ? { part: parseInt(measure.kind === 'time' ? ms : end) / (measure.step * measure.lines), lines: parseInt(measure.kind === 'time' ? ms : end) / measure.step } : null;
  };
  const reveal = (side: string, ms: number) => {
    const lane = lanes[side as 'goal'];
    const measure = measured(side);
    if (measure) {
      const all = gauge()!.kind === 'time' ? parseInt(settingsOf(side).ms) : 1;
      lane.querySelector<HTMLElement>('.bar')?.style.setProperty('--part', String(Math.min(1.1, measure.part * Math.min(1, ms / all))));
      // The same measure for people who can't see it. It has to be counted there too.
      lane.querySelector('[data-measured]')!.textContent = ms === Infinity ? `${side === 'goal' ? 'The goal' : 'Yours'}: ${Math.round(measure.lines * 10) / 10} steps.` : '';
    }
    for (const dot of lanes[side as 'goal'].querySelectorAll<HTMLElement>('.dot')) dot.toggleAttribute('data-seen', Number(dot.dataset.ms) <= ms);
  };

  /** With less motion nothing slides here, so the page doesn't say it does. */
  const would = (words: string) => (calm.matches ? words.replace('Yours still slides', 'Yours would still slide') : words);

  /** What to press now, and what happened. */
  const renderDoing = () => {
    root.toggleAttribute('data-fresh', state.at !== LAST && !state.watched && !playing);
    const level = levelOf(state);
    const solved = matches(state) && !state.problem && state.watched && !playing;
    const { tried } = state;
    lanes.goal.hidden = state.at === 0;
    text("[data-side='goal'] .who", state.at === LAST ? 'Level 1' : 'Goal');
    text("[data-side='yours'] .who", state.at === LAST ? 'Finished' : state.at ? 'Yours' : 'The switch');
    // The start page has one button, which says it all.
    show('h3', state.at > 0);
    show('[data-number]', isLevel());
    text('[data-number]', state.watched ? '2' : '1');
    text('[data-step]', !level ? 'The code' : state.watched ? 'Make yours match the goal' : 'Watch both switches');
    const main = find('[data-play]');
    main.textContent = !state.at ? (state.watched ? 'Play again' : 'Play') : state.watched ? 'Play both again' : 'Play both';
    main.className = state.watched || state.at === LAST ? 'outlined' : 'solid';
    show('[data-slow]', !calm.matches && (state.at === LAST || (state.watched && Boolean(level?.trail))));
    text('[data-saw]', level && state.watched && !tried && !playing ? would(level.saw) : '');
    const writing = Boolean(level) && state.watched;
    show('[data-code]', state.at === LAST || writing);
    show('[data-help], [data-try]', writing);
    find('[data-try]').className = solved ? 'outlined' : 'solid';
    show('[data-answer]', Boolean(level && (state.misses ?? 0) > 1 && !playing && !solved));
    const verdict = find('[data-verdict]');
    verdict.replaceChildren();
    verdict.dataset.is = solved ? 'match' : '';
    if (level && tried && !playing) {
      if (solved) verdict.append(find<HTMLTemplateElement>('[data-tick]').content.cloneNode(true), make('strong', '', 'It matches.'), ' ', learnedFrom(state));
      else verdict.append(make('strong', '', state.problem ? 'Check the box.' : 'Not yet.'), ' ', state.problem ?? would(difference(level.key, state.pick)));
    }
    show('[data-start]', !state.at && solved);
    show('[data-next]', isLevel() && solved);
    text('[data-next]', state.at === LEVELS.length ? 'See what you made' : `Go to level ${state.at + 1}`);
    show('[data-copy], [data-copy-help]', state.at === LAST);
    show('[data-onward]', state.at === LAST && !kept);
    show('[data-return]', Boolean(kept));
    find('[data-copy]').className = kept ? 'outlined' : 'solid';
    text('[data-return]', kept?.at ? `Back to level ${kept.at}` : 'Back to the start');
    show('[data-finished]', state.at !== LAST);
    keep();
  };

  const put = (on: boolean) => {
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
    put(false);
    renderDots();
    renderDoing();
    // On a small screen, the switches come into view before they move.
    toView(lanes.yours);
    if (state.at) toView(lanes.goal);
    const [scrolled] = await Promise.all([standsStill(), wait(350)]);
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
    // Time to look, before the page goes back down to the answer.
    await wait(scrolled ? 900 : 250);
    if (mine !== play) return;
    playing = false;
    const first = !state.watched;
    state = { ...state, watched: true };
    renderDoing();
    // The answer and the next thing to press are on screen.
    if (isLevel() && (first || state.tried)) toView(find('[data-answers]'));
    // The keyboard goes to what's new, which is before Play in a level and after it on the start page.
    if (first && document.activeElement === find('[data-play]')) find(isLevel() ? 'h3' : '[data-start]').focus({ preventScroll: true });
  }
  /** Waits for the page to stop scrolling. Says if it moved. */
  const standsStill = async () => {
    const top = () => Math.round(lanes.yours.getBoundingClientRect().top);
    const first = top();
    for (let last = first, still = 0, n = 0; still < 3 && n < 40; n++) {
      await new Promise((done) => setTimeout(done, 50));
      const now = top();
      still = now === last ? still + 1 : 0;
      last = now;
    }
    return Math.abs(top() - first) > 8;
  };
  const toView = (element: HTMLElement) => element.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });

  const render = () => {
    root.dataset.at = String(state.at);
    // At the end there's a lot of code, so Play is above it, near the switches.
    const plays = all('[data-play], [data-slow]');
    if (state.at === LAST) find('[data-replay]').append(...plays);
    else find('[data-start]').before(...plays);
    renderCoach();
    renderCode();
    renderDots();
    renderDoing();
    // What you've watched is still there: where the knobs stopped, and the measures.
    const seen = state.at === LAST || state.watched;
    put(seen);
    if (seen) for (const side of Object.keys(lanes)) reveal(side, Infinity);
  };

  /** Opens a level, and starts reading it from the top. */
  function go(to: State) {
    play++;
    playing = false;
    state = to;
    render();
    text('[data-status]', '');
    find('[data-title]').focus({ preventScroll: true });
    if (root.getBoundingClientRect().top < 0 || find('[data-play]').getBoundingClientRect().bottom > innerHeight) root.scrollIntoView();
  }

  find('[data-play]').addEventListener('click', () => run());
  find('[data-change]').addEventListener('submit', (event) => { event.preventDefault(); if (isLevel() && state.watched) write(find<HTMLInputElement>('[data-code] input').value); });
  find('[data-answer]').addEventListener('click', () => { write(FINISHED[levelOf(state)!.key]); find('[data-try]').focus({ preventScroll: true }); });
  find('[data-slow]').addEventListener('click', () => run(true));
  for (const one of all('[data-start], [data-next]')) one.addEventListener('click', () => { before = null; go(open(state.at + 1)); });
  find('[data-back]').addEventListener('click', () => go(open(state.at - 1)));
  find('[data-again]').addEventListener('click', () => { before = state; go(START); });
  find('[data-undo]').addEventListener('click', () => { const to = before!; before = null; go(to); });
  find('[data-finished]').addEventListener('click', () => { const from = state; kept = from; go(open(LAST)); });
  find('[data-return]').addEventListener('click', () => { const to = kept!; kept = null; go(to); });
  find('[data-copy]').addEventListener('click', async () => {
    const worked = await navigator.clipboard.writeText(pageFor(FINISHED)).then(() => true, () => false);
    text('[data-status]', worked ? 'Copied.' : 'Your browser didn’t allow copying. Select the code above instead.');
  });

  const setCalm = () => { root.toggleAttribute('data-calm', calm.matches); render(); };
  calm.addEventListener('change', setCalm);
  setCalm();
  root.dataset.ready = '';
}
