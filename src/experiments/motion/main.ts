import { act, ACTIONS, actionOf, back, choicesFor, codeFor, compare, END, explain, isEnd, momentsOf, next, progress, settingsAfter, settingsOf, START, STEPS, textOf, type Ease, type Line, type State, type Word } from './lesson.ts';

export function mountMotion(root: HTMLElement) {
  const find = <T extends Element = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const all = (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)];
  const make = (tag: string, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
  const menu = find('[data-menu]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  /** The code on the page is the code that moves the menu. */
  const running = document.head.appendChild(document.createElement('style'));

  let state: State = START;
  /** Where you were, while you look at the finished code. */
  let kept: State | null = null;
  let word: Word | null = null;
  /** Counts the plays, so an old one stops when a new one starts. */
  let play = 0;

  const label = () => {
    const { kind } = actionOf(state);
    if (kind === 'play') return state.at ? 'Open it again' : 'Open it';
    return compare(codeFor(settingsOf(state)), codeFor(settingsAfter(state))).some(({ is }) => is === 'old') ? 'Change these lines' : 'Add these lines';
  };

  const renderCoach = () => {
    const action = actionOf(state);
    const lesson = state.done ? action.lesson! : null;
    find('[data-title]').textContent = kept ? 'The finished code' : (lesson?.title ?? action.title);
    find('[data-why]').textContent = kept ? 'This is all it takes to open the menu. Press any word in the code to see what it does, and its part in the drawing.' : (lesson?.why ?? action.why);
    const todo = find('[data-todo]');
    todo.hidden = Boolean(lesson);
    todo.replaceChildren(action.kind === 'play' ? 'Under the menu, press ' : 'Under the code, press ', make('strong', '', label()), '.');
    find('[data-next]').hidden = !lesson?.next || Boolean(kept);
    find('[data-next]').textContent = lesson?.next ?? '';
    find('[data-return]').hidden = !kept;
    find('[data-return]').textContent = kept === START ? 'Make it step by step' : 'Back to where you were';
    const copy = find('[data-copy]');
    copy.hidden = !isEnd(state);
    copy.className = kept ? 'outlined' : 'solid';
    for (const one of all('[data-back], [data-again]')) one.hidden = Boolean(kept) || (!state.at && !state.done);
    find('[data-progress]').hidden = Boolean(kept);
    find('[data-steps]').replaceChildren(...STEPS.map((name, step) => {
      const done = step < action.step || isEnd(state);
      const item = make('li');
      item.dataset.state = done ? 'done' : step === action.step ? 'now' : 'later';
      if (step === action.step) item.setAttribute('aria-current', 'step');
      item.append(find<HTMLTemplateElement>('[data-tick]').content.cloneNode(true), name);
      if (done) item.append(make('span', 'sr-only', ', done'));
      return item;
    }));
  };

  const renderCode = () => {
    const action = actionOf(state);
    const now = codeFor(settingsOf(state));
    const changing = action.kind === 'change' && !state.done;
    const before = ACTIONS[state.at - 1];
    // What was just added is marked, until you play it.
    const shown = changing ? compare(now, codeFor(settingsAfter(state)))
      : !state.done && before?.kind === 'change' ? compare(codeFor(settingsOf({ ...state, at: state.at - 1 })), now).filter(({ is }) => is !== 'old').map(({ line, is }) => ({ line, is: is === 'new' ? 'added' : is }))
      : isEnd(state) && !kept ? compare(codeFor(settingsOf({ ...state, done: false })), now).map(({ line, is }) => ({ line, is: is === 'new' ? 'added' : is }))
      : now.map((line) => ({ line, is: 'same' }));
    const parts = (line: Line, live: boolean) => line.map((part) => {
      if (typeof part === 'string') return part;
      if (!live) return make('span', 'word', part.text);
      const button = Object.assign(make('button', 'word', part.text) as HTMLButtonElement, { type: 'button' });
      button.dataset.word = part.word;
      button.setAttribute('aria-pressed', String(part.word === word));
      return button;
    });
    find('[data-code]').replaceChildren(...shown.map(({ line, is }) => {
      const item = make('li');
      item.dataset.is = is;
      if (is === 'old') {
        const text = textOf(line);
        item.append(/^ */.exec(text)![0], make('del', '', text.trimStart()));
      } else item.append(...parts(line, is !== 'new'));
      return item;
    }));
    find('[data-change]').hidden = !changing;
    find('[data-change]').textContent = changing ? label() : '';
    running.textContent = now.map(textOf).join('\n').replaceAll('.menu', '[data-motion] .menu');
  };

  const renderWord = () => {
    const settings = settingsOf(state);
    const code = codeFor(settings).flat().filter((part) => typeof part !== 'string');
    if (!code.some((part) => part.word === word)) word = null;
    const at = code.find((part) => part.word === word);
    root.dataset.lit = word ?? '';
    find('[data-hint]').hidden = Boolean(word);
    find('[data-explain]').hidden = !word;
    find('[data-name]').textContent = at?.text ?? '';
    find('[data-means]').textContent = word ? explain(word, settings) : '';
    for (const one of all('[data-word]')) one.setAttribute('aria-pressed', String(one.dataset.word === word));
    const choices = choicesFor(word, settings, state);
    const list = find('[data-choices]');
    list.hidden = !choices.length;
    list.setAttribute('aria-label', word === 'time' ? 'Other times to try' : 'Other speeds to try');
    list.replaceChildren(...choices.map((choice) => {
      const button = Object.assign(make('button', 'choice', typeof choice === 'number' ? `${choice}ms` : choice) as HTMLButtonElement, { type: 'button' });
      button.setAttribute('aria-pressed', String(choice === settings.ms || choice === settings.ease));
      button.addEventListener('click', () => {
        state = { ...state, ...(typeof choice === 'number' ? { ms: choice } : { ease: choice as Ease }) };
        renderCode();
        renderWord();
        renderDrawing();
        [...list.querySelectorAll('button')].find((one) => one.textContent === button.textContent)!.focus();
        run();
      });
      return button;
    }));
  };

  /** Whether the menu has played with this code. Before that, only the start and the end are known. */
  const isSeen = () => state.done || actionOf(state).kind === 'change';

  const renderDrawing = () => {
    const settings = settingsOf(state);
    const moments = momentsOf(settings);
    const last = moments.at(-1)!.ms;
    const x = (ms: number) => ms / 480;
    find('[data-frames]').replaceChildren(...moments.map(({ ms, done }, i) => {
      const frame = make('span', 'frame');
      frame.dataset.ms = String(ms);
      frame.dataset.is = i === 0 ? 'start' : i === moments.length - 1 ? 'end' : 'between';
      frame.style.cssText = `--x: ${x(ms)}; --y: ${done}`;
      return frame;
    }));
    const points = settings.moves ? Array.from({ length: 41 }, (_, i) => [x((last * i) / 40) * 100, progress(settings.ease, i / 40) * 100]) : [[0, 0], [0, 100]];
    find('[data-curve]').setAttribute('points', points.map((point) => point.join()).join(' '));
    find('[data-time]').style.setProperty('--x', String(x(last)));
    find('[data-time]').textContent = settings.moves ? `${last} ms` : '0 ms';
    find('[data-trace]').setAttribute('aria-label', settings.moves
      ? `The movement from left to right: ${moments.length} little menus, one every 40 milliseconds, over ${last} milliseconds. The steps down are ${{ linear: 'all the same', 'ease-out': 'big at first and small at the end', 'ease-in': 'small at first and big at the end' }[settings.ease]}.`
      : 'Only the start and the end, at the same moment. Nothing between.');
    find('[data-caption]').textContent = settings.moves ? 'One little menu every 40 ms. The distance is drawn larger than it is.' : 'Only the start and the end. There’s nothing between them yet.';
    reveal(isSeen() ? Infinity : -1);
  };
  /** The start and the end are always there. The rest comes as the menu gets to it. */
  const reveal = (ms: number) => {
    for (const frame of all('.frame')) frame.toggleAttribute('data-seen', frame.dataset.is !== 'between' || Number(frame.dataset.ms) <= ms);
    root.toggleAttribute('data-drawn', ms === Infinity);
  };

  const place = (open: boolean) => {
    menu.style.transition = 'none';
    menu.classList.toggle('open', open);
    menu.getBoundingClientRect();
    menu.style.transition = '';
  };

  const renderPlay = () => {
    const waiting = actionOf(state).kind === 'play' && !state.done;
    const main = find('[data-play]');
    main.className = waiting ? 'solid' : 'outlined';
    main.textContent = waiting ? label() : 'Play again';
    find('[data-slow]').hidden = !settingsOf(state).moves;
  };

  /** Plays the menu with the code on the page, and draws where it is on the way. */
  function run(slowly = false) {
    const mine = ++play;
    place(false);
    reveal(-1);
    menu.classList.add('open');
    const [movement, ...others] = menu.getAnimations();
    const finish = () => {
      reveal(Infinity);
      if (actionOf(state).kind === 'play' && !state.done) show(act(state));
    };
    if (!movement) return finish();
    for (const one of [movement, ...others]) one.playbackRate = slowly ? 0.125 : 1;
    const follow = () => {
      if (mine !== play) return;
      if (movement.playState !== 'running') return finish();
      reveal(Number(movement.currentTime));
      requestAnimationFrame(follow);
    };
    follow();
  }

  const render = () => {
    root.toggleAttribute('data-peek', Boolean(kept));
    renderCoach();
    renderCode();
    renderWord();
    renderDrawing();
    renderPlay();
    const doing = !state.done && !kept ? (actionOf(state).kind === 'play' ? 'menu' : 'code') : (actionOf(state).kind === 'play' || kept ? 'menu' : 'code');
    root.dataset.doing = doing;
    for (const one of all('[data-pane]')) one.toggleAttribute('data-now', one.dataset.pane === doing);
  };

  /** Shows a new moment, and starts reading it from the top. */
  function show(to: State) {
    play++;
    state = to;
    if (state.done && actionOf(state).lesson!.word) word = actionOf(state).lesson!.word!;
    else if (!state.done) word = null;
    render();
    place(isSeen());
    find('[data-status]').textContent = '';
    find('[data-title]').focus({ preventScroll: true });
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView();
    const press = all('.solid').find((button) => button.checkVisibility())!;
    if (press.getBoundingClientRect().bottom - find('[data-title]').getBoundingClientRect().top < innerHeight - 16) press.scrollIntoView({ block: 'nearest' });
  }

  find('[data-play]').addEventListener('click', () => run());
  find('[data-slow]').addEventListener('click', () => run(true));
  find('[data-change]').addEventListener('click', () => show(act(state)));
  find('[data-next]').addEventListener('click', () => show(next(state)));
  find('[data-back]').addEventListener('click', () => show(back(state)));
  find('[data-again]').addEventListener('click', () => show(START));
  find('[data-finished]').addEventListener('click', () => {
    kept = state;
    show({ ...END, ms: state.ms, ease: state.ease });
    word = 'ease';
    renderWord();
  });
  find('[data-return]').addEventListener('click', () => {
    const to = kept!;
    kept = null;
    show(to);
  });
  find('[data-code]').addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLElement>('[data-word]');
    if (!button) return;
    word = button.dataset.word === word ? null : (button.dataset.word as Word);
    renderWord();
  });
  find('[data-copy]').addEventListener('click', async () => {
    const text = codeFor(settingsOf(state)).map(textOf).join('\n');
    const worked = await navigator.clipboard.writeText(text).then(() => true, () => false);
    find('[data-status]').textContent = worked ? 'Copied.' : 'Your browser didn’t allow copying. Select the code instead.';
  });

  root.toggleAttribute('data-calm', calm.matches);
  calm.addEventListener('change', () => root.toggleAttribute('data-calm', calm.matches));
  render();
  place(false);
  root.dataset.ready = '';
}
