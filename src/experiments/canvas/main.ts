import { createActions, type Action } from './actions.ts';
import { createFrameMeter } from './frame-meter.ts';
import { attachKeyboard } from './keyboard.ts';
import { attachPointer } from './pointer.ts';
import { CHAIR } from './scene.ts';
import { createStore, type Store } from './store.ts';
import { createView } from './view.ts';

declare global {
  interface Window {
    /** Only with #test in the URL, for the browser checks. */
    canvasStore?: Store;
  }
}

/** Repeated keys announce only where things ended up. */
const SETTLE_MS = 500;

function createAnnouncer(region: HTMLElement) {
  let timer = 0;
  return (text: string, { settle = false } = {}) => {
    clearTimeout(timer);
    // Emptied first, so the same words twice in a row are still announced twice.
    region.textContent = '';
    timer = window.setTimeout(() => (region.textContent = text), settle ? SETTLE_MS : 50);
  };
}

export function mountCanvas(root: HTMLElement): () => void {
  const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const stage = find('[data-stage]');
  const status = find('[data-status]');
  const zoomLabel = find('[data-zoom]');
  const undo = find('[data-action="undo"]');
  const redo = find('[data-action="redo"]');
  const help = find<HTMLDialogElement>('dialog[data-help]');

  const store = createStore(CHAIR);
  let reading: number | null = null;

  const setText = (element: HTMLElement, text: string) => {
    if (element.textContent !== text) element.textContent = text;
  };
  const showState = () => {
    const { objects, camera } = store.get();
    const count = `${objects.length} ${objects.length === 1 ? 'object' : 'objects'}`;
    setText(status, reading === null ? count : `${count} · ${reading.toFixed(1)} ms per frame`);
    setText(zoomLabel, `${Math.round(camera.zoom * 100)}%`);
    undo.setAttribute('aria-disabled', String(!store.canUndo()));
    redo.setAttribute('aria-disabled', String(!store.canRedo()));
  };

  const meter = createFrameMeter((p95) => {
    reading = p95;
    showState();
  });
  const view = createView(stage, store, {
    onFrame() {
      meter.frame();
      showState();
    },
    onResize: () => actions.refit(),
  });
  const actions = createActions(store, view, createAnnouncer(find('[data-live]')));

  const controller = new AbortController();
  root.addEventListener(
    'click',
    (e) => {
      const button = (e.target as Element).closest<HTMLElement>('button[data-action]');
      if (!button) return;
      const action = button.dataset.action!;
      if (action === 'help') help.showModal();
      else if (action === 'close-help') help.close();
      else actions.run({ type: action } as Action);
    },
    { signal: controller.signal },
  );

  const detachPointer = attachPointer(stage, store, view, actions.report);
  const detachKeyboard = attachKeyboard(stage, actions.run);
  actions.fit();
  showState();
  if (location.hash === '#test') window.canvasStore = store;
  root.dataset.canvasReady = '';

  return () => {
    controller.abort();
    detachPointer();
    detachKeyboard();
    view.destroy();
    meter.destroy();
  };
}
