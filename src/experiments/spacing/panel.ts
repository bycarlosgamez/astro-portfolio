import type { AppState } from './main.ts';
import { changedCss } from './output.ts';
import { lockReason, notesFor, plural, rowsFor, type Row } from './rows.ts';
import { isOnScale, nearest, step, type Token } from './scale.ts';
import type { Value } from './trace.ts';

export const MIN_WIDTH = 240;
export const MAX_WIDTH = 1440;

/** Repeated keys announce only where things ended up. */
const SETTLE_MS = 500;

export type Actions = {
  load(html: string, css: string): Promise<void>;
  setWidth(px: number): Promise<void>;
  /** Returns what's wrong with the text, or null after applying it. */
  setScale(text: string): string | null;
  stop(): void;
  /** Ends any drag or glide, so that sizes can be read and changed. */
  settle(): void;
  /** Brings the component back into view. */
  center(): void;
  zoomBy(steps: 1 | -1): void;
  zoomReset(): void;
  /** Whether a value has an area on the canvas. */
  isDrawn(id: string): boolean;
};

type DrawnRow = { row: Row; element: HTMLElement; slider: HTMLInputElement | null; size: HTMLElement; mark: HTMLElement; note: HTMLElement };

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = text;
  return element;
};
const setText = (element: HTMLElement, text: string) => {
  if (element.textContent !== text) element.textContent = text;
};
const rounded = (px: number) => Number(px.toFixed(2));

/** The scale, the list of values and everything you can do without dragging on the canvas. */
export function createPanel(root: HTMLElement, state: AppState, actions: Actions) {
  const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const count = find('[data-count]');
  const zoom = find('[data-zoom]');
  const status = find('[data-status]');
  const notes = find('[data-notes]');
  const list = find('[data-list]');
  const changes = find('[data-changes]');
  const manual = find<HTMLTextAreaElement>('[data-manual]');
  const progress = find('[data-progress]');
  const scale = find<HTMLTextAreaElement>('#spacing-scale');
  const scaleError = find('[data-scale-error]');
  const width = find<HTMLInputElement>('#spacing-width');
  const dialog = find<HTMLDialogElement>('dialog');
  const html = find<HTMLTextAreaElement>('#spacing-html');
  const css = find<HTMLTextAreaElement>('#spacing-css');
  const codeError = find('[data-code-error]');
  const lost = find('[data-lost]');
  const button = (action: string) => find(`button[data-action="${action}"]`);

  const controller = new AbortController();
  const { signal } = controller;

  let timer = 0;
  const say = (text: string, wait = 50) => {
    clearTimeout(timer);
    // Emptied first, so the same words twice in a row are still announced twice.
    status.textContent = '';
    timer = window.setTimeout(() => (status.textContent = text), wait);
  };

  let drawn: DrawnRow[] = [];
  let drawnFor: { edits: unknown; tokens: unknown; ids: string } | null = null;

  const valueOf = (row: Row): Value | undefined => state.get().values.find(({ id }) => id === row.id);
  const sizesOf = (row: Row) => state.get().values.filter(({ id }) => row.ids.includes(id)).map(({ px }) => px);
  const isOff = (row: Row) => sizesOf(row).some((px) => !isOnScale(px, state.get().tokens));
  const countText = () => {
    const off = drawn.filter(({ row }) => isOff(row)).length;
    if (!state.get().frame) return '';
    if (state.get().progress || state.get().check === 'checking') return 'Checking…';
    if (state.get().check === 'stopped') return 'Not checked at this width';
    if (drawn.length === 0) return 'No padding or gap found';
    return off ? `${plural(off, 'value')} off the scale` : 'Everything is on the scale';
  };

  // ---- The list

  const show = (row: Row) => {
    const id = row.ids.find(actions.isDrawn) ?? row.id;
    if (state.get().activeId !== id || !state.get().fromList) state.set({ activeId: id, fromList: true });
  };

  const change = (row: Row, px: number, commit = true) => {
    actions.settle();
    const { edits, tokens } = state.get();
    const value = valueOf(row);
    if (!edits || !value) return;
    if (sizesOf(row).some((size) => Math.abs(size - px) > 0.001)) edits.setPx(value, px, tokens);
    if (commit) edits.commit();
    show(row);
    say(`${row.element}, ${row.part}: ${rounded(px)} pixels. ${countText()}.`, SETTLE_MS);
  };

  const makeSlider = (row: Row, tokens: readonly Token[]) => {
    const slider = make('input');
    slider.type = 'range';
    slider.min = '0';
    slider.step = 'any';
    slider.id = `spacing-${row.id}`;
    slider.setAttribute('aria-label', `${row.element}, ${row.part}`);
    let pointing = false;
    const release = () => {
      if (!pointing) return;
      pointing = false;
      state.get().edits?.commit();
    };
    slider.addEventListener('pointerdown', () => {
      pointing = true;
      // On the window, because the release can happen anywhere. One drag is one undo step.
      for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, release, { once: true, signal });
    });
    slider.addEventListener('focus', () => show(row));
    slider.addEventListener('blur', () => {
      release();
      if (row.ids.includes(state.get().activeId ?? '')) state.set({ activeId: null, fromList: false });
    });
    slider.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const px = valueOf(row)?.px ?? 0;
      const to: Record<string, () => Token> = {
        ArrowRight: () => step(px, tokens, 1),
        ArrowUp: () => step(px, tokens, 1),
        PageUp: () => step(px, tokens, 1),
        ArrowLeft: () => step(px, tokens, -1),
        ArrowDown: () => step(px, tokens, -1),
        PageDown: () => step(px, tokens, -1),
        Home: () => tokens[0]!,
        End: () => tokens.at(-1)!,
      };
      const token = to[e.key]?.();
      if (!token) return;
      e.preventDefault();
      change(row, token.px);
    });
    // By pointer it goes to the nearest token. A screen reader's swipe only gives a direction.
    slider.addEventListener('input', () => {
      const px = valueOf(row)?.px ?? 0;
      const wanted = Number(slider.value);
      if (wanted === px) return;
      const token = pointing ? nearest(wanted, tokens) : step(px, tokens, wanted > px ? 1 : -1);
      change(row, token.px, !pointing);
      render();
    });
    return slider;
  };

  const makeRow = (row: Row, max: number): DrawnRow => {
    const { tokens } = state.get();
    const element = make('li', 'spacing-row');
    element.dataset.row = row.id;
    const name = make('p', 'spacing-row__name');
    name.append(make('span', '', row.element), ` ${row.part}`);
    const reading = make('p', 'spacing-row__size font-mono');
    const mark = make('span', 'spacing-row__mark', 'off scale');
    const size = make('span');
    reading.append(mark, ' ', size);
    element.append(name, reading);
    let slider: HTMLInputElement | null = null;
    if (!row.locked) {
      const track = make('div', 'spacing-row__track');
      const ticks = make('div', 'spacing-row__ticks');
      ticks.setAttribute('aria-hidden', 'true');
      for (const { px } of tokens) {
        const tick = make('i');
        tick.style.left = `${(px / max) * 100}%`;
        ticks.append(tick);
      }
      slider = makeSlider(row, tokens);
      slider.max = String(max);
      track.append(ticks, slider);
      element.append(track);
    }
    const note = make('p', 'spacing-row__note');
    note.id = `spacing-note-${row.id}`;
    slider?.setAttribute('aria-describedby', note.id);
    element.append(note);
    return { row, element, slider, size, mark, note };
  };

  const rebuild = () => {
    const { values, edits, tokens } = state.get();
    const rows = edits ? rowsFor(values, edits) : [];
    const max = Math.max(tokens.at(-1)?.px ?? 0, ...values.map(({ px }) => px), 1);
    drawn = rows.map((row) => makeRow(row, max));
    list.replaceChildren(...drawn.map(({ element }) => element));
  };

  const noteFor = (row: Row, value: Value): string => {
    const words: string[] = [];
    if (row.locked) words.push(lockReason(value, state.get().edits) ?? row.locked);
    else if (value.kind === 'variable' && row.variables.length) words.push(`Uses ${row.variables.join(' and ')}`);
    const others = row.elements.length - 1;
    if (!row.locked && others) words.push(`Also changes ${plural(others, 'other')}`);
    return words.join('. ');
  };

  const drawChanges = () => {
    const all = state.get().edits?.changes() ?? [];
    changes.replaceChildren(
      ...all.map(({ source, element, prop, before, after }) => {
        const item = make('li');
        item.append(
          make('span', 'spacing-change__where', source.selector ?? `<${element?.localName}> style`),
          make('del', '', `${prop}: ${before}`),
          make('ins', '', `${prop}: ${after}`),
        );
        return item;
      }),
    );
    find('[data-changes-section]').hidden = all.length === 0;
    return all.length;
  };

  let frame = 0;
  const render = () => {
    frame = 0;
    const { values, edits, tokens, moving, progress: checking } = state.get();
    // Sizes are in between during a drag. The label on the canvas has the one it's heading for.
    setText(zoom, `${Math.round(state.get().camera.zoom * 100)}%`);
    if (moving) return;
    const ids = values.map(({ id }) => id).join();
    if (drawnFor?.edits !== edits || drawnFor?.tokens !== tokens || drawnFor?.ids !== ids) {
      rebuild();
      drawnFor = { edits, tokens, ids };
      const { html: pasted, css: styles } = state.get();
      notes.replaceChildren(...notesFor(pasted, styles).map((note) => make('p', '', note)));
      notes.hidden = !notes.childElementCount;
    }
    for (const { row, element, slider, size, mark, note } of drawn) {
      const value = valueOf(row)!;
      const off = isOff(row);
      const sizes = sizesOf(row);
      const [least, most] = [Math.min(...sizes), Math.max(...sizes)].map(rounded) as [number, number];
      element.toggleAttribute('data-off', off);
      mark.hidden = !off;
      setText(size, least === most ? `${least}px` : `${least}–${most}px`);
      setText(note, noteFor(row, value));
      note.hidden = !note.textContent;
      if (slider) {
        // Alt + drag can go past the largest token.
        if (value.px > Number(slider.max)) slider.max = String(value.px);
        slider.value = String(value.px);
        slider.setAttribute('aria-valuetext', `${least === most ? least : `${least} to ${most}`} ${most === 1 ? 'pixel' : 'pixels'}, ${off ? 'off' : 'on'} the scale`);
      }
    }
    setText(count, countText());
    const changed = drawChanges();
    const enable = (action: string, on: boolean) => button(action).setAttribute('aria-disabled', String(!on));
    enable('fix', drawn.some(({ row }) => isOff(row) && !row.locked));
    enable('copy', changed > 0);
    enable('undo', !!edits?.canUndo());
    enable('redo', !!edits?.canRedo());
    const stopped = state.get().check === 'stopped';
    progress.hidden = !checking && !stopped;
    button('stop').hidden = !checking;
    button('retry').hidden = !!checking || !stopped;
    setText(find('[data-progress-text]'), checking ? `Checked ${checking.done} of ${checking.total} declarations` : 'Stopped before the end.');
  };
  const schedule = () => {
    // The visible CSS copy is out of date as soon as something changes.
    if (!manual.hidden && document.activeElement !== manual) manual.hidden = true;
    frame ||= requestAnimationFrame(render);
  };

  // ---- Buttons

  const fixAll = () => {
    actions.settle();
    const { edits, values, tokens } = state.get();
    if (!edits) return;
    const { fixed, skipped } = edits.fixAll(values, tokens);
    render();
    const rows = drawn.map(({ row }) => row).filter((row) => skipped.some(({ id }) => row.ids.includes(id)));
    const names = rows.map((row) => row.variables.join(' and ') || `${row.element}, ${row.part}`);
    if (!fixed && !rows.length) say('Nothing to fix. Everything is on the scale.');
    else say(`Fixed ${fixed}.${rows.length ? ` Skipped ${rows.length}: ${names.join('; ')}.` : ''}`);
  };

  const travel = (back: boolean) => {
    actions.settle();
    const { edits } = state.get();
    const done = back ? edits?.undo() : edits?.redo();
    render();
    say(done ? `${back ? 'Undone' : 'Redone'}. ${countText()}.` : `Nothing to ${back ? 'undo' : 'redo'}.`);
  };

  const copy = async () => {
    actions.settle();
    const text = changedCss(state.get().edits?.changes() ?? []);
    if (!text) return say('Nothing to copy yet. Change a value first.');
    try {
      await navigator.clipboard.writeText(text);
      say('Copied. Replace the original declarations with these.');
    } catch {
      manual.hidden = false;
      manual.value = text;
      manual.focus();
      manual.select();
      say('The browser blocked the copy. The CSS is selected: press Ctrl or Cmd + C.');
    }
  };

  /** Code whose check was stopped, so it isn't lost. */
  let draft: { html: string; css: string } | null = null;

  const openCode = () => {
    actions.settle();
    const { html: pasted, css: styles, edits } = state.get();
    const changed = edits?.changes().length ?? 0;
    html.value = draft?.html ?? pasted;
    css.value = draft?.css ?? styles;
    codeError.textContent = '';
    html.removeAttribute('aria-invalid');
    lost.hidden = !changed;
    lost.textContent = `Checking new code drops your ${plural(changed, 'change')}. Copy the CSS first if you need ${changed === 1 ? 'it' : 'them'}.`;
    dialog.showModal();
    // From the top, not from the end of the code.
    html.focus();
    html.setSelectionRange(0, 0);
    html.scrollTop = css.scrollTop = 0;
  };

  const applyCode = () => {
    if (!html.value.trim()) {
      codeError.textContent = 'Paste some HTML first. The CSS needs something to style.';
      html.setAttribute('aria-invalid', 'true');
      html.focus();
      return;
    }
    dialog.close();
    const { edits } = state.get();
    draft = { html: html.value, css: css.value };
    void actions.load(html.value, css.value).then(() => {
      if (state.get().edits === edits) return; // stopped
      draft = null;
      render();
      say(`${countText()}.`);
    });
  };

  const run: Record<string, () => void> = {
    fix: fixAll,
    copy: () => void copy(),
    undo: () => travel(true),
    redo: () => travel(false),
    edit: openCode,
    apply: applyCode,
    'close-code': () => dialog.close(),
    center: actions.center,
    zoomIn: () => actions.zoomBy(1),
    zoomOut: () => actions.zoomBy(-1),
    zoomReset: actions.zoomReset,
    retry: () => {
      count.tabIndex = -1;
      count.focus();
      checkWidth(state.get().width);
    },
    stop: () => {
      actions.stop();
      count.tabIndex = -1;
      count.focus();
      say('Stopped. Nothing in the code was changed.');
    },
  };
  root.addEventListener('click', (e) => {
    const action = (e.target as Element).closest<HTMLElement>('button[data-action]')?.dataset.action;
    if (action) run[action]?.();
  }, { signal });

  window.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.key.toLowerCase() !== 'z' || dialog.open) return;
    const focus = document.activeElement;
    // Text fields have their own undo.
    if (focus instanceof HTMLTextAreaElement || (focus instanceof HTMLInputElement && focus.type !== 'range')) return;
    e.preventDefault();
    travel(!e.shiftKey);
  }, { signal });

  // ---- Fields

  const checkWidth = (px: number) => {
    void actions.setWidth(px).then(() => {
      if (state.get().width !== px || state.get().check !== 'done') return;
      render();
      say(`Checked at ${px} pixels wide. ${countText()}.`);
    });
  };

  scale.addEventListener('change', () => {
    actions.settle();
    const problem = actions.setScale(scale.value);
    scaleError.textContent = problem ?? '';
    scaleError.hidden = !problem;
    if (problem) scale.setAttribute('aria-invalid', 'true');
    else {
      scale.removeAttribute('aria-invalid');
      render();
      say(`${countText()}.`);
    }
  }, { signal });
  // One line is the usual case, so Enter applies it. Shift + Enter still makes a new line.
  scale.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
    e.preventDefault();
    scale.dispatchEvent(new Event('change'));
  }, { signal });

  width.addEventListener('change', () => {
    const wanted = Math.round(width.valueAsNumber);
    const px = Number.isFinite(wanted) ? Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, wanted)) : state.get().width;
    width.value = String(px);
    if (px !== state.get().width || state.get().check === 'stopped') checkWidth(px);
  }, { signal });

  const unsubscribe = state.subscribe(schedule);
  schedule();

  return {
    destroy() {
      controller.abort();
      unsubscribe();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    },
  };
}
