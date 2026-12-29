import type { Point } from './geometry.ts';
import { createOverlay } from './overlay.ts';
import type { CanvasObject, State, Store } from './store.ts';

const SETTLE_MS = 150;

type Options = { onResize?: () => void; onFrame?: () => void };

export type View = ReturnType<typeof createView>;

/**
 * Draws the store into the DOM, at most once per animation frame, and only what changed.
 * It never reads layout while drawing: the stage's position is cached.
 */
export function createView(stage: HTMLElement, store: Store, { onResize, onFrame }: Options = {}) {
  const layer = stage.querySelector<HTMLElement>('[data-layer]')!;
  const overlay = createOverlay(stage.querySelector<HTMLElement>('[data-overlay]')!);
  const elements = new Map<string, HTMLElement>();
  let drawn: State | null = null;
  let frame = 0;
  let settle = 0;
  let bounds = stage.getBoundingClientRect();

  const drawObject = (object: CanvasObject, previous: CanvasObject | undefined) => {
    let element = elements.get(object.id);
    if (!element) {
      element = document.createElement('div');
      element.dataset.object = object.id;
      element.id = `canvas-${object.id}`;
      element.setAttribute('role', 'img');
      element.setAttribute('aria-label', object.label);
      elements.set(object.id, element);
    }
    if (!previous || previous.x !== object.x || previous.y !== object.y) {
      element.style.transform = `translate(${object.x}px, ${object.y}px)`;
    }
    if (!previous || previous.w !== object.w || previous.h !== object.h) {
      element.style.width = `${object.w}px`;
      element.style.height = `${object.h}px`;
    }
    return element;
  };

  const drawObjects = (state: State) => {
    const before = drawn?.objects ?? [];
    const sameOrder =
      before.length === state.objects.length &&
      state.objects.every((o, i) => o.id === before[i]!.id);
    if (sameOrder) {
      state.objects.forEach((o, i) => {
        if (o !== before[i]) drawObject(o, before[i]);
      });
      return;
    }
    // Objects were added, deleted or restored.
    const previous = new Map(before.map((o) => [o.id, o]));
    const ids = new Set(state.objects.map((o) => o.id));
    for (const [id, element] of elements) {
      if (ids.has(id)) continue;
      element.remove();
      elements.delete(id);
    }
    layer.append(...state.objects.map((o) => drawObject(o, previous.get(o.id))));
  };

  const drawSelection = (state: State) => {
    for (const id of drawn?.selection ?? []) {
      if (!state.selection.has(id)) elements.get(id)?.removeAttribute('data-selected');
    }
    for (const id of state.selection) elements.get(id)?.setAttribute('data-selected', '');
  };

  const draw = () => {
    frame = 0;
    onFrame?.();
    const state = store.get();
    if (state.camera !== drawn?.camera) {
      const { x, y, zoom } = state.camera;
      // A promoted layer moves cheaply but goes soft when scaled, so it's only promoted while moving.
      layer.style.willChange = 'transform';
      layer.style.transform = `translate(${x}px, ${y}px) scale(${zoom})`;
      clearTimeout(settle);
      settle = window.setTimeout(() => (layer.style.willChange = ''), SETTLE_MS);
    }
    if (state.objects !== drawn?.objects) drawObjects(state);
    if (state.selection !== drawn?.selection || state.objects !== drawn.objects) drawSelection(state);
    if (state.activeId !== drawn?.activeId) {
      if (state.activeId === null) stage.removeAttribute('aria-activedescendant');
      else stage.setAttribute('aria-activedescendant', `canvas-${state.activeId}`);
    }
    overlay.draw(state);
    drawn = state;
  };

  const schedule = () => {
    frame ||= requestAnimationFrame(draw);
  };

  const measure = () => {
    bounds = stage.getBoundingClientRect();
  };
  const observer = new ResizeObserver(() => {
    measure();
    onResize?.();
  });
  observer.observe(stage);
  window.addEventListener('resize', measure);
  window.addEventListener('scroll', measure, { passive: true });
  const unsubscribe = store.subscribe(schedule);
  schedule();

  return {
    measure,
    size: () => ({ w: bounds.width, h: bounds.height }),
    toLocal: (e: { clientX: number; clientY: number }): Point => ({
      x: e.clientX - bounds.left,
      y: e.clientY - bounds.top,
    }),
    destroy() {
      unsubscribe();
      observer.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure);
      cancelAnimationFrame(frame);
      clearTimeout(settle);
    },
  };
}
