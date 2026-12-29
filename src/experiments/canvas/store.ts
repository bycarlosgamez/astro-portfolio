import type { Camera, Rect } from './geometry.ts';
import { SETTINGS } from './settings.ts';

export type CanvasObject = Readonly<Rect & { id: string; label: string }>;

export type State = Readonly<{
  objects: readonly CanvasObject[];
  selection: ReadonlySet<string>;
  /** The object the keyboard is on. */
  activeId: string | null;
  camera: Camera;
  guides: { x: number | null; y: number | null };
  /** The selection box being drawn, in world units. */
  box: Rect | null;
  hoverId: string | null;
}>;

export type Store = ReturnType<typeof createStore>;

type Scene = Pick<State, 'objects' | 'selection' | 'activeId'>;
type Step = { before: Scene; after: Scene; groupKey?: string; time: number };

const NO_GUIDES = { x: null, y: null };

const sameRect = (a: Rect, b: Rect) =>
  a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;

/**
 * Objects are never mutated. An object that didn't change keeps its reference,
 * so the view can find changes by comparing references, and history is cheap.
 */
export function createStore(objects: readonly CanvasObject[]) {
  let state: State = {
    objects,
    selection: new Set(),
    activeId: null,
    camera: { x: 0, y: 0, zoom: 1 },
    guides: NO_GUIDES,
    box: null,
    hoverId: null,
  };
  let past: Step[] = [];
  let future: Step[] = [];
  let gestureStart: Scene | null = null;
  const listeners = new Set<() => void>();

  const set = (change: Partial<State>) => {
    state = { ...state, ...change };
    for (const listener of listeners) listener();
  };

  const scene = (): Scene => ({
    objects: state.objects,
    selection: state.selection,
    activeId: state.activeId,
  });

  const record = (step: Step) => {
    past.push(step);
    if (past.length > SETTINGS.historyLimit) past.shift();
    future = [];
  };

  const cancel = () => {
    if (!gestureStart) return;
    const start = gestureStart;
    gestureStart = null;
    set({ ...start, guides: NO_GUIDES, box: null });
  };

  return {
    get: () => state,

    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },

    setCamera(camera: Camera) {
      set({ camera });
    },

    select(ids: Iterable<string>, activeId?: string | null) {
      const selection = new Set(ids);
      set({ selection, activeId: activeId === undefined ? ([...selection].at(-1) ?? null) : activeId });
    },

    setOverlay(overlay: Partial<Pick<State, 'guides' | 'box' | 'hoverId'>>) {
      set(overlay);
    },

    begin() {
      cancel();
      gestureStart = scene();
    },

    /** A live change during a gesture. It reaches history only at `end`. */
    update(rects: ReadonlyMap<string, Rect>) {
      set({
        objects: state.objects.map((o) => {
          const next = rects.get(o.id);
          return next && !sameRect(o, next) ? { ...o, ...next } : o;
        }),
      });
    },

    end() {
      if (!gestureStart) return;
      const before = gestureStart;
      gestureStart = null;
      const changed = state.objects.some((o, i) => !sameRect(o, before.objects[i]!));
      if (changed) record({ before, after: scene(), time: -Infinity });
      set({ guides: NO_GUIDES, box: null });
    },

    cancel,

    /** A one-off change. Edits sharing a `groupKey` in quick succession become one undo step. */
    edit(
      change: (objects: readonly CanvasObject[]) => readonly CanvasObject[],
      groupKey?: string,
      now: number = Date.now(),
    ) {
      cancel();
      const before = scene();
      const next = change(state.objects);
      const unchanged =
        next.length === before.objects.length && next.every((o, i) => o === before.objects[i]);
      if (unchanged) return;
      const ids = new Set(next.map((o) => o.id));
      set({
        objects: next,
        selection: new Set([...state.selection].filter((id) => ids.has(id))),
        activeId: state.activeId !== null && ids.has(state.activeId) ? state.activeId : null,
      });
      const last = past.at(-1);
      const joins =
        groupKey !== undefined &&
        last?.groupKey === groupKey &&
        future.length === 0 &&
        now - last.time < SETTINGS.groupMs;
      if (joins) {
        last.after = scene();
        last.time = now;
      } else {
        record({ before, after: scene(), groupKey, time: now });
      }
    },

    /** During a gesture, undo only cancels the gesture. */
    undo(): boolean {
      if (gestureStart) {
        cancel();
        return true;
      }
      const step = past.pop();
      if (!step) return false;
      future.push(step);
      set(step.before);
      return true;
    },

    redo(): boolean {
      cancel();
      const step = future.pop();
      if (!step) return false;
      past.push(step);
      set(step.after);
      return true;
    },

    canUndo: () => past.length > 0,
    canRedo: () => future.length > 0,
    gestureActive: () => gestureStart !== null,
  };
}
