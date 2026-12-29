import { folderToTake, zip } from './download.ts';
import { FINISH, STEPS } from './steps.ts';
import { END, FINISHED, go, isOpen, pieceOf, placesFor, put, replyOf, START, takeOut, textOf, treeOf, viewOf, type Node } from './state.ts';

/** How far the pointer moves before a press becomes a drag. */
const DRAG_PX = 5;
const TOP = 'design-system';
const placeName = (place: string) => place || TOP;

/** Makes an element with attributes and what goes inside it. */
function make<K extends keyof HTMLElementTagNameMap>(tag: K, attributes: Record<string, string> = {}, ...inside: (Element | string)[]): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  element.append(...inside);
  return element;
}

export function mountFolder(root: HTMLElement) {
  const find = <T extends Element = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const all = (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)];
  const seen = (selector: string) => all(selector).find((element) => element.checkVisibility());
  const tree = find('[data-tree]');
  const list = find('[data-list]');
  const path = find<SVGPathElement>('[data-path]');
  const status = find('[data-status]');
  const page = find('[data-page]');

  let state = START;
  /** The open file, the piece being placed, and the folders that are closed. */
  let open: string | null = null;
  let held: string | null = null;
  const closed = new Set<string>();

  const rowOf = (at: string) => all('[data-row]').find((row) => row.dataset.row === at);
  /** The rows this step's piece added, or the file its lines went in. */
  const placedRows = () => {
    const pick = state.picks[state.at];
    if (!pick) return [];
    const piece = pieceOf(state.at, pick.piece);
    if (piece.kind === 'lines') return [pick.place];
    return [...new Set(piece.adds.map((one) => [pick.place, one.split('/')[0]].filter(Boolean).join('/')))];
  };

  /** The line runs through the files, in the order they're read. */
  const draw = () => {
    const frame = tree.getBoundingClientRect();
    const points = viewOf(state).read
      .map((one) => rowOf(one)?.querySelector('[data-number]')?.getBoundingClientRect())
      .filter((box): box is DOMRect => Boolean(box?.width))
      .map(({ x, y, width, height }) => [x + width / 2 - frame.x, y + height / 2 - frame.y] as const);
    path.setAttribute('d', points.length ? `M${points[0]![0]} 0${points.map(([x, y]) => `L${x} ${y}`).join('')}` : '');
  };
  /** Draws it again from the start, and the numbers appear in order. */
  const follow = () => {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      viewOf(state).read.forEach((one, i) => {
        rowOf(one)?.querySelector('[data-number]')?.animate({ opacity: [0, 1] }, { duration: 200, delay: i * (state.at === END ? 220 : 110), fill: 'backwards' });
      });
    }
    for (const animation of path.getAnimations()) {
      animation.cancel();
      animation.play();
    }
  };

  const makeRow = ({ path: at, name, folder, children }: Node): HTMLLIElement => {
    const label = make('span', { class: 'name' }, name);
    const button = make('button', { type: 'button', class: 'open', ...(folder ? { 'data-fold': '', 'aria-expanded': 'true' } : { 'data-open': at }) });
    if (folder) button.append(find<HTMLTemplateElement>('[data-arrow]').content.cloneNode(true));
    button.append(label, make('span', { class: 'sr-only', 'data-said': '' }));
    const put = make('button', { type: 'button', class: 'here', 'data-put': at, hidden: '' }, 'Put here');
    const row = make('li', { 'data-row': at, 'data-target': at }, make('div', { class: 'row' }, button, put, make('span', { class: 'number', 'data-number': '', 'aria-hidden': 'true' })));
    if (folder) row.append(make('ul', { role: 'list' }, ...children.map(makeRow)));
    return row;
  };

  let shape = '';
  const renderTree = () => {
    const { paths, read } = viewOf(state);
    const next = [...paths].sort().join('\n');
    if (next !== shape) {
      const before = new Set(shape.split('\n').flatMap((one) => one.split('/').map((_, i, parts) => parts.slice(0, i + 1).join('/'))));
      list.replaceChildren(...treeOf(paths).map(makeRow));
      // Only what's new settles into place.
      if (shape) for (const row of all('[data-row]')) row.toggleAttribute('data-new', !before.has(row.dataset.row!));
      shape = next;
    }
    const places = held ? placesFor(state, held) : [];
    for (const row of all('[data-row]')) {
      const at = row.dataset.row!;
      const order = read.indexOf(at) + 1;
      row.dataset.order = order ? String(order) : '';
      row.querySelector('[data-number]')!.textContent = order ? String(order) : '';
      row.querySelector('[data-said]')!.textContent = order ? `, opened by the AI, ${order} of ${read.length}` : '';
      const fold = row.querySelector<HTMLElement>(':scope > .row [data-fold]');
      fold?.setAttribute('aria-expanded', String(!closed.has(at)));
      if (fold) row.querySelector<HTMLElement>(':scope > ul')!.hidden = closed.has(at);
      row.querySelector('[data-open]')?.setAttribute('aria-pressed', String(at === open));
    }
    for (const button of all('[data-put]')) {
      button.hidden = !places.includes(button.dataset.put!);
      if (held) button.setAttribute('aria-label', `Put here: ${pieceOf(state.at, held).name} in ${placeName(button.dataset.put!)}`);
    }
    for (const target of all('[data-target]')) target.toggleAttribute('data-can', places.includes(target.dataset.target!));
    draw();
  };

  const renderText = () => {
    const text = open ? textOf(state, open) : null;
    find('[data-file-name]').textContent = open ?? 'No file open';
    const picture = !open ? 'none' : text ? '' : open.endsWith('logo.svg') ? 'logo' : 'button';
    for (const one of all('[data-picture]')) one.hidden = one.dataset.picture !== picture;
    const lines = find('[data-lines]');
    lines.hidden = !text;
    lines.replaceChildren(...(text ?? []).map(({ text: words, added }) => make('li', added && words ? { 'data-added': '' } : {}, words)));
    find('[data-added-note]').hidden = !text?.some(({ added }) => added);
    page.scrollTop = 0;
    // New lines are often at the end of the file.
    const first = lines.querySelector<HTMLElement>('[data-added]');
    if (first && page.scrollHeight > page.clientHeight) page.scrollTop = first.offsetTop - page.clientHeight / 3;
    for (const button of all('[data-open]')) button.setAttribute('aria-pressed', String(button.dataset.open === open));
  };

  const render = () => {
    const { at } = state;
    const { key, paths, done } = viewOf(state);
    const pick = state.picks[at];
    if (open && !paths.includes(open)) open = null;
    // The ending starts where the AI does.
    if (at === END && !open && paths.includes('AGENTS.md')) open = 'AGENTS.md';

    for (const view of all('[data-view]')) view.hidden = view.dataset.view !== key;
    for (const group of all('[data-pieces]')) group.hidden = Number(group.dataset.pieces) !== at;
    for (const piece of all('[data-piece]')) {
      const mine = Number(piece.dataset.of) === at;
      const placed = mine && pick?.piece === piece.dataset.piece;
      piece.setAttribute('aria-pressed', String(mine && held === piece.dataset.piece));
      piece.toggleAttribute('data-placed', Boolean(placed));
      const about = piece.querySelector<HTMLElement>('[data-about]')!;
      about.textContent = placed ? `In ${placeName(pick!.place)}` : about.dataset.about!;
    }
    for (const button of all('[data-out]')) {
      const out = button.dataset.out === state.out;
      button.toggleAttribute('data-placed', out);
      button.querySelector('[data-does]')!.textContent = out ? 'Put it back' : 'Take it out';
    }
    all('[data-step]').forEach((button, i) => {
      (button as HTMLButtonElement).disabled = !isOpen(state, i);
      if (i === at) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    find('[data-ask]').textContent = (STEPS[at] ?? FINISH).ask;
    const next = find('[data-next]');
    next.hidden = !done || at === END;
    next.textContent = at === END - 1 ? 'See an AI follow it' : 'Next step';
    find('[data-end]').hidden = at !== END;
    root.toggleAttribute('data-ended', at === END);
    find('[data-step-name]').textContent = at === END ? 'All six steps done' : `Step ${at + 1} of ${END}: ${STEPS[at]!.name}`;
    find('[data-again]').hidden = at === 0 && !state.picks[0];
    renderTree();
    renderText();
  };

  const hold = (piece: string | null) => {
    held = piece;
    if (held) for (const place of placesFor(state, held)) unfold(place);
    renderTree();
    for (const one of all('[data-piece]')) one.setAttribute('aria-pressed', String(Number(one.dataset.of) === state.at && one.dataset.piece === held));
  };
  /** Opens the folders around something, so it can be seen. */
  const unfold = (at: string) => at.split('/').forEach((_, i, parts) => closed.delete(parts.slice(0, i).join('/')));

  /** Where columns are stacked, the answer may be above the screen. */
  const showAnswer = () => {
    const chat = find('[data-top]');
    const { top } = chat.getBoundingClientRect();
    const { bottom } = chat.lastElementChild!.getBoundingClientRect();
    if (top < 0 || bottom > innerHeight) chat.scrollIntoView({ block: bottom - top > innerHeight || top < 0 ? 'start' : 'nearest' });
  };
  const announce = (what: string) => {
    const { says, lesson, why } = replyOf(state);
    status.textContent = `${what} The AI says: ${says} ${lesson.replace(/[.?]?$/, (end) => end || '.')} ${why}`;
  };

  const place = (id: string, where: string) => {
    state = put(state, id, where);
    held = null;
    const piece = pieceOf(state.at, id);
    const best = STEPS[state.at]!.outcomes.find(({ id: one }) => viewOf(state).key === `${state.at}-${one}`)!;
    const first = piece.adds.find((one) => !one.endsWith('/'));
    open = piece.kind === 'lines' ? where : best.opens ?? (first ? [where, first].filter(Boolean).join('/') : null);
    const rows = placedRows();
    for (const row of rows) {
      unfold(row);
      closed.delete(row);
    }
    render();
    follow();
    // When it's right, the way on is the next thing to press.
    (viewOf(state).done ? find('[data-next]') : rowOf(rows[0]!)!.querySelector('button')!).focus({ preventScroll: true });
    showAnswer();
    announce(`${piece.name} is in ${placeName(where)}.`);
  };

  const show = (next: typeof state) => {
    root.removeAttribute('data-opening');
    state = next;
    held = null;
    render();
    follow();
    seen('[data-view] h2')!.focus({ preventScroll: true });
    showAnswer();
    if (state.at === END) announce('The folder is finished.');
    else status.textContent = `Step ${state.at + 1} of ${END}: ${STEPS[state.at]!.name}.`;
  };

  // Dragging, with a mouse or a pen. Touch selects and then puts, so the page still scrolls.
  let drag: { id: string; x: number; y: number; ghost: HTMLElement | null; over: string | null } | null = null;
  let dragged = false;
  const placeAt = (x: number, y: number, id: string): string | null => {
    const places = placesFor(state, id);
    let target = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-target]');
    while (target && !places.includes(target.dataset.target!)) target = target.parentElement?.closest<HTMLElement>('[data-target]');
    return target?.dataset.target ?? null;
  };
  const markOver = (over: string | null) => {
    for (const target of all('[data-target]')) target.toggleAttribute('data-over', target.dataset.target === over);
  };
  const endDrag = () => {
    drag?.ghost?.remove();
    drag = null;
    markOver(null);
    root.removeAttribute('data-dragging');
  };
  root.addEventListener('pointerdown', (event) => {
    dragged = false;
    if (state.at === END || event.pointerType === 'touch' || event.button !== 0) return;
    const from = event.target as Element;
    const row = from.closest('.open')?.closest<HTMLElement>('[data-row]')?.dataset.row;
    const pick = state.picks[state.at];
    // A piece, or what this step put in the folder.
    const id = from.closest<HTMLElement>('[data-piece]')?.dataset.piece
      ?? (row && pick && pieceOf(state.at, pick.piece).kind !== 'lines' && placedRows().includes(row) ? pick.piece : null);
    if (id) drag = { id, x: event.clientX, y: event.clientY, ghost: null, over: null };
  });
  window.addEventListener('pointermove', (event) => {
    if (!drag) return;
    if (!drag.ghost) {
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < DRAG_PX) return;
      const ghost = find('[data-ghost]').cloneNode() as HTMLElement;
      ghost.textContent = pieceOf(state.at, drag.id).name;
      ghost.hidden = false;
      root.append(ghost);
      drag.ghost = ghost;
      dragged = true;
      root.setAttribute('data-dragging', '');
      hold(drag.id);
    }
    drag.ghost.style.translate = `${event.clientX + 8}px ${event.clientY + 8}px`;
    drag.over = placeAt(event.clientX, event.clientY, drag.id);
    markOver(drag.over);
  });
  window.addEventListener('pointerup', () => {
    if (!drag) return;
    const { id, over, ghost } = drag;
    endDrag();
    // If a click follows, it does so before this.
    setTimeout(() => (dragged = false));
    if (!ghost) return;
    if (over !== null) place(id, over);
    else hold(null);
  });
  const cancel = () => {
    endDrag();
    if (held) hold(null);
  };
  window.addEventListener('pointercancel', cancel);
  window.addEventListener('blur', () => drag && cancel());
  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !held) return;
    const from = all('[data-piece]').find((piece) => piece.checkVisibility() && piece.dataset.piece === held);
    cancel();
    from?.focus();
  });
  // A drag ends with a click on whatever it started from. That click means nothing.
  root.addEventListener('click', (event) => {
    if (!dragged) return;
    dragged = false;
    event.stopPropagation();
    event.preventDefault();
  }, true);

  tree.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLElement>('button');
    if (!button) return;
    const at = button.closest<HTMLElement>('[data-row]')?.dataset.row ?? '';
    if (held && placesFor(state, held).includes(at)) return place(held, at);
    if (button.dataset.open) {
      open = at;
      renderText();
      find('[data-text]').scrollIntoView({ block: 'nearest' });
    } else if (button.hasAttribute('data-fold')) {
      if (!closed.delete(at)) closed.add(at);
      renderTree();
    }
  });
  for (const piece of all('[data-piece]')) {
    piece.addEventListener('click', (event) => {
      hold(held === piece.dataset.piece ? null : piece.dataset.piece!);
      // From the keyboard, go straight to where it can be put.
      if (held && event.detail === 0) seen('[data-put]')?.focus();
      if (held) find('[data-files]').scrollIntoView({ block: 'nearest' });
    });
  }
  for (const button of all('[data-out]')) {
    button.addEventListener('click', () => {
      state = takeOut(state, button.dataset.out!);
      render();
      follow();
      showAnswer();
      announce(`${FINISH.missing.find(({ id }) => id === button.dataset.out)!.name} is ${state.out ? 'out of the folder' : 'back'}.`);
    });
  }
  all('[data-step]').forEach((button, i) => button.addEventListener('click', () => show(go(state, i))));
  find('[data-next]').addEventListener('click', () => show(go(state, state.at + 1)));
  for (const button of all('[data-start]')) button.addEventListener('click', () => show(state));
  // Back to the goal and the words. What's been built stays.
  find('[data-words]').addEventListener('click', () => {
    hold(null);
    root.setAttribute('data-opening', '');
    for (const button of all('[data-start]')) button.textContent = 'Keep building';
    find('[data-opening-title]').focus({ preventScroll: true });
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView();
  });
  find('[data-skip]').addEventListener('click', () => show(FINISHED));
  find('[data-again]').addEventListener('click', () => {
    closed.clear();
    show(START);
  });
  find('[data-download]').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([zip(folderToTake())], { type: 'application/zip' }));
    make('a', { href: url, download: 'design-system.zip' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  const copy = find('[data-copy]');
  copy.addEventListener('click', async () => {
    const words = find('[data-prompt]');
    try {
      await navigator.clipboard.writeText(words.textContent!);
      copy.textContent = 'Copied';
      setTimeout(() => (copy.textContent = 'Copy'), 2000);
    } catch {
      // No access to the clipboard: select it, ready to copy by hand.
      getSelection()?.selectAllChildren(words);
    }
  });

  new ResizeObserver(draw).observe(tree);
  void document.fonts.ready.then(draw);
  render();
  root.dataset.ready = '';
}
