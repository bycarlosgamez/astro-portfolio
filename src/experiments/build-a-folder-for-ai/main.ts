import { ABOUT, act, ACTIONS, actionOf, back, END, filesToTake, isEnd, isFirstFolder, isStop, nameProblem, next, restore, START, STEPS, viewOf } from './lesson.ts';
import { placeOf } from '../place.ts';
import { zip } from './zip.ts';

export function mountFolder(root: HTMLElement) {
  const find = <T extends Element = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const all = (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)];
  const name = find<HTMLInputElement>('[data-name]');
  const naming = find<HTMLFormElement>('[data-naming]');
  const problem = find('[data-problem]');

  let state = START;
  /** Where you were, while you look at the finished folder. */
  let kept: typeof state | null = null;
  /** Where you were before Start again, until you go on. */
  let before: typeof state | null = null;
  const place = placeOf('folder');
  let open = '';
  /** Whether the name is being typed. */
  let typing = false;

  const code = (text: string) => Object.assign(document.createElement('span'), { className: 'name', textContent: text });
  const bold = (text: string) => Object.assign(document.createElement('strong'), { textContent: text });

  /** The words on the button to press in the panels. */
  const pressLabel = () => {
    const action = actionOf(state);
    return action.kind === 'ask' ? askLabel() : action.kind === 'open' ? openLabel() : action.kind === 'lines' ? addLabel(action) : action.kind === 'folder' ? 'New folder' : 'New file';
  };
  /** Says what to press, with the words that are on the button. */
  const todo = (): (Node | string)[] => {
    const action = actionOf(state);
    if (action.kind === 'ask') return ['In the AI panel, press ', bold(askLabel()), '.'];
    if (action.kind === 'open') return ['In the AI panel, press ', bold(openLabel()), '.'];
    if (action.kind === 'lines') return ['In ', code(action.file), ', press ', bold(addLabel(action)), '.'];
    const make = action.kind === 'folder' ? 'New folder' : 'New file';
    const where = isFirstFolder(action) ? ['In ', code('Documents'), ', press '] : ['In ', code(action.inside || state.folder), ', press '];
    return [...where, bold(make), isFirstFolder(action) ? ' and give it a name, like:' : ' and name it exactly:'];
  };
  const addLabel = ({ lines, instead }: { lines: string[]; instead?: string }) => (instead ? 'Change this line' : lines.filter(Boolean).length === 1 ? 'Add this line' : 'Add these lines');
  const openLabel = () => `Open ${state.folder}`;
  const stepNow = () => (actionOf(state) as (typeof ACTIONS)[number]).step;
  const question = () => STEPS[stepNow()]!.ask;
  /** The first time for each question. */
  const isNewQuestion = () => ACTIONS.findIndex(({ step }) => STEPS[step]!.ask === question()) === state.at;
  const askLabel = () => (isNewQuestion() ? 'Ask the AI' : 'Ask again');

  const renderCoach = () => {
    const action = actionOf(state);
    const answer = state.answered && action.kind === 'ask' ? action.answer : null;
    find('[data-title]').textContent = answer?.lesson ?? action.title;
    find('[data-why]').textContent = answer?.why ?? action.why;
    const what = find('[data-todo]');
    what.hidden = Boolean(answer);
    what.replaceChildren(...todo());
    const named = !answer && 'name' in action ? action : null;
    find('[data-exact]').hidden = !named;
    find('[data-exact]').toggleAttribute('data-free', isFirstFolder(action));
    find('[data-exact-name]').textContent = named?.name ?? '';
    find('[data-because]').textContent = named?.because ?? '';
    const go = find('[data-next]');
    go.hidden = !answer?.next;
    go.textContent = answer?.next ?? '';
    root.toggleAttribute('data-peek', Boolean(kept));
    if (kept) {
      find('[data-title]').textContent = 'The finished folder';
      find('[data-why]').textContent = 'Press a file to read it. The numbers show the order the AI opens them in when you ask for a page.';
      find('[data-return]').textContent = kept.at === 0 && !kept.answered ? 'Make it step by step' : 'Back to where you were';
    }
    find('[data-jump]').hidden = state.answered || Boolean(kept);
    find('[data-jump]').textContent = `Go to “${pressLabel()}”`;
    find('[data-undo]').hidden = !before || Boolean(kept);
    find('[data-end]').hidden = !isStop(state) || Boolean(kept);
    find('[data-grow]').hidden = !isEnd(state);
    find('[data-more]').hidden = isEnd(state);
    for (const one of all('[data-question]')) one.textContent = question();
    for (const one of all('[data-again], [data-back]')) one.hidden = Boolean(kept) || (state.at === 0 && !state.answered);

    const step = stepNow();
    // Part 2 is extra, so part 1 doesn't count it.
    const steps = STEPS.filter(({ ask }) => step >= STEPS.findIndex((one) => one.ask === ask)).length;
    find('[data-step-name]').textContent = `Step ${step + 1} of ${steps}: ${STEPS[step]!.name}`;
    const first = ACTIONS.findIndex((one) => one.step === step);
    find('[data-actions]').replaceChildren(...STEPS[step]!.actions.map(({ title }, i) => {
      const at = first + i;
      const done = at < state.at || (at === state.at && state.answered);
      const item = document.createElement('li');
      item.dataset.state = done ? 'done' : at === state.at ? 'now' : 'later';
      if (at === state.at) item.setAttribute('aria-current', 'step');
      item.append(find<HTMLTemplateElement>('[data-tick]').content.cloneNode(true), title);
      if (done) item.append(Object.assign(document.createElement('span'), { className: 'sr-only', textContent: ', done' }));
      return item;
    }));
  };

  const renderFolder = () => {
    const action = actionOf(state);
    const { files, folders, top, read } = viewOf(state);
    const makes = !state.answered && (action.kind === 'folder' || action.kind === 'file');
    find('[data-folder-name]').textContent = state.folder;
    find('[data-folder-row]').hidden = !state.folder;
    find('[data-empty]').hidden = Boolean(state.folder) || makes;
    // The rows from top to bottom, to know where the line starts, passes and ends.
    const rows = top.flatMap((path) => [path, ...files.filter(({ inside }) => inside === path).map((file) => file.path)]);
    const stops = read.map((path) => rows.indexOf(path));
    const row = (path: string, label: string, isFolder: boolean) => {
      const at = rows.indexOf(path);
      const order = read.indexOf(path) + 1;
      const [from, to] = [Math.min(...stops), Math.max(...stops)];
      const line = Object.assign(document.createElement('div'), { className: 'row' });
      const lane = Object.assign(document.createElement('span'), { className: 'lane', ariaHidden: 'true' });
      if (at > from && at <= to) lane.dataset.above = '';
      if (at >= from && at < to) lane.dataset.below = '';
      const about = kept ? [Object.assign(document.createElement('span'), { className: 'about', textContent: ABOUT[path] })] : [];
      if (order) lane.append(Object.assign(document.createElement('span'), { className: 'number', textContent: String(order) }));
      if (isFolder) {
        const name = Object.assign(document.createElement('span'), { className: 'folder-name' });
        name.append(find<HTMLTemplateElement>('[data-folder-icon]').content.cloneNode(true), code(label), ...about);
        line.append(name, lane);
      } else {
        const button = Object.assign(document.createElement('button'), { type: 'button', className: 'file' });
        button.dataset.open = path;
        button.setAttribute('aria-pressed', String(path === open));
        button.append(code(label), ...about);
        if (order) button.append(Object.assign(document.createElement('span'), { className: 'sr-only', textContent: `, opened by the AI, ${order} of ${read.length}` }));
        line.append(button, lane);
      }
      return line;
    };
    const item = (...inside: Node[]) => { const one = document.createElement('li'); one.append(...inside); return one; };
    const fileItems = (folder: string) => files.filter(({ inside }) => inside === folder).map(({ path, name: label }) => item(row(path, label, false)));
    find('[data-list]').replaceChildren(...top.map((folder) => {
      if (!folders.includes(folder)) return item(row(folder, folder, false));
      const list = document.createElement('ul');
      list.setAttribute('role', 'list');
      list.append(...fileItems(folder));
      return item(row(folder, folder, true), list);
    }));
    const add = find('[data-new]');
    add.hidden = !makes || typing;
    add.textContent = action.kind === 'folder' ? 'New folder' : 'New file';
    naming.hidden = !makes || !typing;
    // What goes in a folder inside yours is made further in.
    for (const one of [add, naming]) one.toggleAttribute('data-inside', 'inside' in action && Boolean(action.inside));
    find('[data-name-label]').textContent = action.kind === 'folder' ? 'Name of the folder' : 'Name of the file';
    if ('name' in action) {
      const how = action.name === action.name.toLowerCase() ? ', all in small letters' : ', with the capital letters';
      find('[data-rule]').replaceChildren(...(isFirstFolder(action) ? ['Any name works, like ', code(action.name)] : ['Exactly ', code(action.name), how]));
    }
  };

  const renderFile = () => {
    const action = actionOf(state);
    const file = viewOf(state).files.find((one) => one.path === open);
    root.toggleAttribute('data-has-file', Boolean(file));
    if (!file) return;
    find('[data-file-name]').textContent = file.path;
    const change = action.kind === 'lines' && action.file === file.path ? action : null;
    const waiting = change ? [...change.lines] : [];
    const line = (text: string, kind: string) => {
      const item = document.createElement('li');
      if (kind) item.dataset[kind] = '';
      item.append(...text.split(/( +)/).filter(Boolean).map((part) => (part.trim() ? Object.assign(document.createElement('span'), { textContent: part }) : part)));
      return item;
    };
    find('[data-lines]').replaceChildren(
      ...file.lines.flatMap(({ text, added }) => {
        if (!change?.instead || text !== change.instead) return [line(text, added ? 'added' : '')];
        // The old line is crossed out, with the new one under it.
        const old = line('', 'old');
        old.append(Object.assign(document.createElement('del'), { textContent: text }));
        return [old, line(waiting.shift()!, 'waiting')];
      }),
      ...waiting.map((text) => line(text, 'waiting')),
    );
    find('[data-add]').hidden = !change;
    if (change) find('[data-add]').textContent = addLabel(change);
    find('[data-blank]').hidden = Boolean(file.lines.length || change);
  };

  const renderAi = () => {
    const action = actionOf(state);
    const { answer } = viewOf(state);
    const asking = action.kind === 'ask' && !state.answered;
    const { isOpen } = viewOf(state);
    const opening = action.kind === 'open';
    find('[data-open-folder]').hidden = !opening;
    find('[data-open-folder]').textContent = openLabel();
    find('[data-chat]').hidden = opening;
    find('[data-which]').replaceChildren(...(isOpen ? [code(state.folder), ' is open'] : ['No folder open']));
    find('[data-ask]').hidden = !asking;
    find('[data-ask]').textContent = askLabel();
    find('[data-answer]').hidden = !answer;
    find('[data-says]').textContent = answer?.says ?? '';
    for (const made of all('[data-made]')) made.hidden = made.dataset.made !== answer?.made;
  };

  const render = () => {
    renderCoach();
    renderFolder();
    renderFile();
    renderAi();
    const { pane } = viewOf(state);
    const doing = kept ? 'folder' : pane;
    root.dataset.doing = doing;
    for (const one of all('[data-pane]')) one.toggleAttribute('data-now', one.dataset.pane === doing);
  };

  const settle = (to: typeof state) => {
    state = to;
    place.keep(kept ?? state);
    if (!kept && (state.at || state.answered)) before = null;
    typing = false;
    name.value = '';
    problem.textContent = '';
    name.removeAttribute('aria-invalid');
    const action = actionOf(state);
    const { files } = viewOf(state);
    // The file this is about: the one to write in, or the newest.
    if (action.kind === 'lines') open = action.file;
    else if (!files.some((file) => file.path === open)) open = files.at(-1)?.path ?? '';
    root.removeAttribute('data-opening');
    render();
  };

  /** Shows a new moment, and starts reading it from the top. */
  const show = (to: typeof state) => {
    settle(to);
    find('[data-title]').focus({ preventScroll: true });
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView();
    // The button to press is on screen too, unless that would hide what to do.
    const press = all('.solid').find((button) => button.checkVisibility())!;
    if (press.getBoundingClientRect().bottom - find('[data-title]').getBoundingClientRect().top < innerHeight - 16) press.scrollIntoView({ block: 'nearest' });
    find('[data-status]').textContent = state.answered && !kept ? `The AI says: ${viewOf(state).answer!.says}` : '';
  };

  find('[data-new]').addEventListener('click', () => {
    typing = true;
    renderFolder();
    name.focus();
  });
  naming.addEventListener('submit', (event) => {
    event.preventDefault();
    const wrong = nameProblem(actionOf(state), name.value);
    if (!wrong) return show(act(state, name.value));
    problem.textContent = wrong;
    name.setAttribute('aria-invalid', 'true');
    name.focus();
  });
  name.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    typing = false;
    name.value = problem.textContent = '';
    renderFolder();
    find('[data-new]').focus();
  });
  find('[data-fill]').addEventListener('click', () => {
    const action = actionOf(state);
    if (!('name' in action)) return;
    name.value = action.name;
    problem.textContent = '';
    name.removeAttribute('aria-invalid');
    find('[data-create]').focus();
  });
  for (const button of all('[data-add], [data-ask], [data-open-folder]')) button.addEventListener('click', () => show(act(state)));
  for (const button of all('[data-next], [data-more]')) button.addEventListener('click', () => show(next(state)));
  find('[data-back]').addEventListener('click', () => show(back(state)));
  for (const button of all('[data-start]')) button.addEventListener('click', () => show(state));
  for (const button of all('[data-finished]')) button.addEventListener('click', () => {
    kept = state;
    open = 'AGENTS.md';
    show({ ...END, folder: state.folder || END.folder });
  });
  find('[data-return]').addEventListener('click', () => {
    const to = kept!;
    kept = null;
    show(to);
  });
  find('[data-again]').addEventListener('click', () => {
    before = state;
    show(START);
  });
  find('[data-undo]').addEventListener('click', () => show(before!));
  // By keyboard, straight to the button, past everything in between.
  find('[data-jump]').addEventListener('click', () => (typing ? name : all('.body .solid').find((button) => button.checkVisibility()))?.focus());
  for (const button of all('[data-download]')) button.addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([zip(filesToTake(state))], { type: 'application/zip' }));
    Object.assign(document.createElement('a'), { href: url, download: `${state.folder}.zip` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  find('[data-list]').addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLElement>('[data-open]');
    if (!button) return;
    open = button.dataset.open!;
    renderFile();
    for (const one of all('[data-open]')) one.setAttribute('aria-pressed', String(one === button));
    // On a phone the file may be below the screen.
    const file = find('[data-pane="file"]');
    if (file.getBoundingClientRect().top > innerHeight - 120) file.scrollIntoView();
  });
  // Back to the goal and the words. What's been made stays.
  find('[data-words]').addEventListener('click', () => {
    root.setAttribute('data-opening', '');
    for (const button of all('[data-start]')) button.textContent = 'Keep going';
    find('[data-opening-title]').focus({ preventScroll: true });
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView();
  });

  const from = restore(place.read());
  if (from) settle(from);
  else render();
  root.dataset.ready = '';
}
