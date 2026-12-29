import { QUESTIONS, STEPS, type PieceId, type PlaceId } from './steps.ts';
import { go, isOpen, placesFor, put, START, textOf, viewOf } from './state.ts';

/** How far the pointer moves before a press becomes a drag. */
const DRAG_PX = 5;
const PLACE_NAMES: Record<PlaceId, string> = { root: 'design-system', assets: 'assets', agents: 'AGENTS.md' };

export function mountFolder(root: HTMLElement) {
  const find = <T extends Element = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const all = (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)];
  const tree = find('[data-tree]');
  const path = find<SVGPathElement>('[data-path]');
  const status = find('[data-status]');
  const again = find('[data-again]');

  let state = START;
  let open: string | null = null;
  let held: PieceId | null = null;

  const nameOf = (id: PieceId) => STEPS[state.at]!.pieces.find((piece) => piece.id === id)!.name;
  const rowOf = (id: PieceId) => (id === 'lines' ? 'root/agents' : `${state.picks[state.at]!.place}/${id}`);
  const placedHere = () => state.picks[state.at];

  /** The line runs down through the files, in the order they're read. */
  const draw = () => {
    const frame = tree.getBoundingClientRect();
    const points = viewOf(state).read
      .map((row) => find(`[data-row='${row}'] [data-number]`).getBoundingClientRect())
      .filter(({ width }) => width > 0)
      .map(({ x, y, width, height }) => [x + width / 2 - frame.x, y + height / 2 - frame.y] as const);
    path.setAttribute('d', points.length ? `M${points[0]![0]} 0${points.map(([x, y]) => `L${x} ${y}`).join('')}` : '');
  };
  /** Draws it again from the start. */
  const follow = () => {
    for (const animation of path.getAnimations()) {
      animation.cancel();
      animation.play();
    }
  };

  const renderText = () => {
    const [place, id] = open?.split('/') ?? [];
    const names: Record<string, string> = { agents: 'AGENTS.md', design: 'DESIGN.md', logo: 'logo.svg', sample: 'button.svg', components: 'components', output: 'output' };
    const text = open ? textOf(state, open) : null;
    find('[data-file-name]').textContent = id ? `${place === 'root' ? '' : `${place}/`}${names[id]}` : 'No file open';
    for (const picture of all('[data-picture]')) picture.hidden = picture.dataset.picture !== (id ?? 'none');
    const lines = find('[data-lines]');
    lines.hidden = !text;
    lines.replaceChildren(...(text ?? []).map(({ text: words, added }) => {
      const line = document.createElement('li');
      line.textContent = words;
      line.toggleAttribute('data-added', Boolean(added && words));
      return line;
    }));
    find('[data-added-note]').hidden = !text?.some(({ added }) => added);
    for (const button of all('[data-open]')) button.setAttribute('aria-pressed', String(button.dataset.open === open));
  };

  const render = () => {
    const { key, rows, read, done } = viewOf(state);
    const pick = placedHere();
    for (const view of all('[data-view]')) view.hidden = view.dataset.view !== key;
    for (const row of all('[data-row]')) {
      const id = row.dataset.row!;
      // What's always inside a folder comes and goes with it.
      const fixed = id === 'output/sample';
      const at = read.indexOf(id);
      row.hidden = !fixed && !rows.includes(id);
      row.dataset.order = at < 0 ? '' : String(at + 1);
      row.querySelector(':scope > .row [data-number]')!.textContent = at < 0 ? '' : String(at + 1);
      const said = row.querySelector(':scope > .row [data-said]');
      if (said) said.textContent = at < 0 ? ', not opened by the AI' : `, opened by the AI, ${at + 1} of ${read.length}`;
    }
    for (const group of all('[data-pieces]')) group.hidden = Number(group.dataset.pieces) !== state.at;
    for (const piece of all('[data-piece]')) {
      const id = piece.dataset.piece as PieceId;
      const mine = Number(piece.dataset.of) === state.at;
      const placed = mine && pick?.piece === id;
      piece.setAttribute('aria-pressed', String(mine && held === id));
      piece.toggleAttribute('data-placed', Boolean(placed));
      const about = piece.querySelector<HTMLElement>('[data-about]')!;
      about.textContent = placed ? `In ${PLACE_NAMES[pick!.place]}` : about.dataset.about!;
    }
    const places = held ? placesFor(state, held) : [];
    for (const button of all('[data-put]')) {
      const place = button.dataset.put as PlaceId;
      button.hidden = !places.includes(place);
      if (held) button.setAttribute('aria-label', `Put here: ${nameOf(held)} in ${PLACE_NAMES[place]}`);
    }
    for (const target of all('[data-target]')) target.toggleAttribute('data-can', places.includes(target.dataset.target as PlaceId));

    all('[data-step]').forEach((button, i) => {
      (button as HTMLButtonElement).disabled = !isOpen(state, i);
      if (i === state.at) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    find('[data-asks]').textContent = `The AI wonders: “${QUESTIONS[state.at]}”`;
    find('[data-next]').hidden = !done || !isOpen(state, state.at + 1);
    find('[data-end]').hidden = !done || state.at + 1 < STEPS.length;
    again.hidden = state.at === 0 && !state.picks[0];
    renderText();
    draw();
  };

  const unfold = (row: HTMLElement) => {
    for (let folder = row.parentElement?.closest<HTMLElement>('[data-row]'); folder; folder = folder.parentElement?.closest<HTMLElement>('[data-row]')) fold(folder, true);
  };
  const fold = (row: HTMLElement, expanded: boolean) => {
    row.querySelector('[data-fold]')!.setAttribute('aria-expanded', String(expanded));
    row.querySelector<HTMLElement>(':scope > ul')!.hidden = !expanded;
    draw();
  };

  const hold = (id: PieceId | null) => {
    held = id;
    render();
  };

  const place = (id: PieceId, where: PlaceId) => {
    state = put(state, id, where);
    held = null;
    const row = rowOf(id);
    open = id === 'output' ? 'output/sample' : row;
    const element = find(`[data-row='${row}']`);
    render();
    unfold(element);
    follow();
    element.querySelector('button')!.focus({ preventScroll: true });
    const reply = STEPS[state.at]!.outcomes.find(({ id: one }) => `${state.at}-${one}` === viewOf(state).key)!;
    status.textContent = `${nameOf(id)} is in ${PLACE_NAMES[where]}. The AI says: ${reply.says} ${reply.lesson.replace(/[.]?$/, '.')} ${reply.why}`;
  };

  const show = (at: number) => {
    state = go(state, at);
    held = null;
    if (open && open !== 'output/sample' && !viewOf(state).rows.includes(open)) open = null;
    if (open === 'output/sample' && !viewOf(state).rows.some((row) => row.endsWith('/output'))) open = null;
    render();
    follow();
    all('[data-view] h2').find((title) => title.checkVisibility())!.focus({ preventScroll: true });
    find('[data-top]').scrollIntoView({ block: 'nearest' });
    status.textContent = `Step ${state.at + 1} of ${QUESTIONS.length}.`;
  };

  // Dragging, with a mouse or a pen. Touch selects and then puts, so the page still scrolls.
  let drag: { id: PieceId; x: number; y: number; ghost: HTMLElement | null; over: PlaceId | null } | null = null;
  let dragged = false;
  const placeAt = (x: number, y: number, id: PieceId): PlaceId | null => {
    const places = placesFor(state, id);
    let target = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-target]');
    while (target && !places.includes(target.dataset.target as PlaceId)) target = target.parentElement?.closest<HTMLElement>('[data-target]');
    return (target?.dataset.target as PlaceId | undefined) ?? null;
  };
  const markOver = (over: PlaceId | null) => {
    for (const target of all('[data-target]')) target.toggleAttribute('data-over', target.dataset.target === over);
  };
  const endDrag = () => {
    drag?.ghost?.remove();
    drag = null;
    markOver(null);
    root.removeAttribute('data-dragging');
  };
  const startsDrag = (element: HTMLElement, id: () => PieceId | null) => {
    element.addEventListener('pointerdown', (event) => {
      dragged = false;
      const piece = id();
      if (!piece || event.pointerType === 'touch' || event.button !== 0) return;
      drag = { id: piece, x: event.clientX, y: event.clientY, ghost: null, over: null };
    });
  };
  window.addEventListener('pointermove', (event) => {
    if (!drag) return;
    if (!drag.ghost) {
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < DRAG_PX) return;
      const ghost = find('[data-ghost]').cloneNode() as HTMLElement;
      ghost.textContent = nameOf(drag.id);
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
    if (!ghost) return;
    if (over) place(id, over);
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

  for (const piece of all('[data-piece]')) {
    const id = piece.dataset.piece as PieceId;
    startsDrag(piece, () => id);
    piece.addEventListener('click', (event) => {
      hold(held === id ? null : id);
      // From the keyboard, go straight to where it can be put.
      if (held && event.detail === 0) all('[data-put]').find((button) => button.checkVisibility())?.focus();
    });
  }
  for (const button of all('[data-put]')) button.addEventListener('click', () => held && place(held, button.dataset.put as PlaceId));
  for (const row of all('[data-row]')) {
    // What this step put in the folder can be dragged somewhere else.
    startsDrag(row.querySelector<HTMLElement>('button')!, () => {
      const pick = placedHere();
      return pick && pick.piece !== 'lines' && rowOf(pick.piece) === row.dataset.row ? pick.piece : null;
    });
  }
  for (const button of all('[data-fold]')) {
    button.addEventListener('click', () => {
      const row = button.closest<HTMLElement>('[data-row]')!;
      const target = row.dataset.target as PlaceId;
      if (held && placesFor(state, held).includes(target)) place(held, target);
      else fold(row, button.getAttribute('aria-expanded') !== 'true');
    });
  }
  for (const button of all('[data-open]')) {
    button.addEventListener('click', () => {
      if (held && button.dataset.open === 'root/agents' && placesFor(state, held).includes('agents')) return place(held, 'agents');
      open = button.dataset.open!;
      renderText();
      find('[data-text]').scrollIntoView({ block: 'nearest' });
    });
  }
  all('[data-step]').forEach((button, i) => button.addEventListener('click', () => show(i)));
  find('[data-next]').addEventListener('click', () => show(state.at + 1));
  again.addEventListener('click', () => {
    state = START;
    open = null;
    show(0);
  });

  new ResizeObserver(draw).observe(tree);
  void document.fonts.ready.then(draw);
  render();
  root.dataset.ready = '';
}
