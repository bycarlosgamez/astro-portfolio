import { fitRect, resizeRect, unionRects, worldToScreen, zoomAt, type Camera, type Rect } from './geometry.ts';
import type { Command } from './keyboard.ts';
import { CHAIR, extraObjects } from './scene.ts';
import { SETTINGS } from './settings.ts';
import type { CanvasObject, Store } from './store.ts';
import type { View } from './view.ts';

const EXTRA = 500;
const ZOOM_STEP = 1.25;
const VIEW_MARGIN_PX = 40;

export type Action = Command | { type: 'add' | 'reset' };
export type Actions = ReturnType<typeof createActions>;

const name = (objects: readonly CanvasObject[]) =>
  objects.length === 1 ? objects[0]!.label : `${objects.length} objects`;

/** Everything the keyboard and the toolbar can do, and what is said aloud afterwards. */
export function createActions(
  store: Store,
  view: View,
  announce: (text: string, options?: { settle?: boolean }) => void,
) {
  const chosen = () => {
    const { objects, selection } = store.get();
    return objects.filter((o) => selection.has(o.id));
  };

  let glide = 0;
  let fitted: Camera | null = null;

  /** Eases the camera there. Any other camera change on the way wins, including a newer glide. */
  const glideTo = (to: Camera) => {
    const id = ++glide;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return store.setCamera(to);
    const from = store.get().camera;
    let last = from;
    let startedAt: number | null = null;
    const step = (now: number) => {
      if (id !== glide || store.get().camera !== last) return;
      startedAt ??= now;
      const t = Math.min(1, (now - startedAt) / SETTINGS.glideMs);
      const eased = 1 - (1 - t) ** 3;
      const between = (a: number, b: number) => a + (b - a) * eased;
      last =
        t === 1
          ? to
          : { x: between(from.x, to.x), y: between(from.y, to.y), zoom: between(from.zoom, to.zoom) };
      store.setCamera(last);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const fit = ({ smooth = false } = {}) => {
    const bounds = unionRects(store.get().objects);
    const { w, h } = view.size();
    if (!bounds || !w || !h) return;
    const camera = fitRect(bounds, { w, h }, Math.min(w, h) * 0.1);
    fitted = camera;
    if (smooth) glideTo(camera);
    else store.setCamera(camera);
  };

  /** Fits again after a resize, unless the visitor has moved the view since. */
  const refit = () => {
    if (store.get().camera === fitted) fit();
  };

  const zoomTo = (zoom: number, { smooth = false } = {}) => {
    const { w, h } = view.size();
    const camera = zoomAt(store.get().camera, { x: w / 2, y: h / 2 }, zoom);
    if (smooth) glideTo(camera);
    else store.setCamera(camera);
    announce(`Zoom ${Math.round(camera.zoom * 100)}%`, { settle: true });
  };

  /** Pans just enough to show the object, or centres it when it's larger than the view. */
  const reveal = (r: Rect) => {
    const { camera } = store.get();
    const { w, h } = view.size();
    const at = worldToScreen(r, camera);
    const shift = (start: number, length: number, room: number) => {
      if (length + VIEW_MARGIN_PX * 2 > room) return (room - length) / 2 - start;
      if (start < VIEW_MARGIN_PX) return VIEW_MARGIN_PX - start;
      return Math.min(0, room - VIEW_MARGIN_PX - (start + length));
    };
    const dx = shift(at.x, r.w * camera.zoom, w);
    const dy = shift(at.y, r.h * camera.zoom, h);
    if (dx || dy) store.setCamera({ ...camera, x: camera.x + dx, y: camera.y + dy });
  };

  const n = Math.round;
  const report = (what: 'selection' | 'move' | 'resize', settle = false) => {
    const objects = chosen();
    const [first] = objects;
    if (!first) return announce('Selection cleared');
    const who = name(objects);
    if (what === 'selection') announce(`${who} selected`);
    else if (what === 'resize') announce(`${who}, ${n(first.w)} by ${n(first.h)}`, { settle });
    else if (objects.length === 1) announce(`${who}, x ${n(first.x)}, y ${n(first.y)}`, { settle });
    else announce(`${who} moved`, { settle });
  };

  const cycle = (step: 1 | -1, add: boolean) => {
    const { objects, selection, activeId } = store.get();
    if (!objects.length) return announce('No objects');
    const from = objects.findIndex((o) => o.id === activeId);
    const start = from === -1 && step === -1 ? 0 : from;
    const next = objects[(start + step + objects.length) % objects.length]!;
    store.select(add ? [...selection, next.id] : [next.id], next.id);
    reveal(next);
    report('selection');
  };

  const arrow = (dx: number, dy: number, resize: boolean) => {
    const objects = chosen();
    if (!objects.length) {
      if (resize) return;
      const { camera } = store.get();
      const by = SETTINGS.panStepPx;
      store.setCamera({ ...camera, x: camera.x - Math.sign(dx) * by, y: camera.y - Math.sign(dy) * by });
      return;
    }
    if (resize && objects.length > 1) return announce('Select one object to resize it');
    const ids = new Set(objects.map((o) => o.id));
    const change = (o: CanvasObject): CanvasObject => {
      if (!ids.has(o.id)) return o;
      if (!resize) return { ...o, x: o.x + dx, y: o.y + dy };
      const next = resizeRect(o, 'se', dx, dy);
      return next.w === o.w && next.h === o.h ? o : { ...o, ...next };
    };
    // The ids are part of the key, so moving one object and then another is two undo steps.
    store.edit((all) => all.map(change), `${resize ? 'resize' : 'move'}:${[...ids].join()}`);
    const [first] = chosen();
    if (!first) return;
    reveal(objects.length === 1 ? first : unionRects(chosen())!);
    report(resize ? 'resize' : 'move', true);
  };

  const run = (action: Action) => {
    switch (action.type) {
      case 'cycle':
        return cycle(action.step, action.add);
      case 'arrow':
        return arrow(action.dx, action.dy, action.resize);
      case 'delete': {
        const objects = chosen();
        if (!objects.length) return;
        const { selection } = store.get();
        store.edit((all) => all.filter((o) => !selection.has(o.id)));
        return announce(`${name(objects)} deleted`);
      }
      case 'selectAll':
        store.select(store.get().objects.map((o) => o.id));
        return announce(`${name(chosen())} selected`);
      case 'clear':
        if (!store.get().selection.size) return;
        store.select([], null);
        return announce('Selection cleared');
      case 'undo':
        return announce(store.undo() ? 'Undone' : 'Nothing to undo');
      case 'redo':
        return announce(store.redo() ? 'Redone' : 'Nothing to redo');
      case 'zoomIn':
        return zoomTo(store.get().camera.zoom * ZOOM_STEP);
      case 'zoomOut':
        return zoomTo(store.get().camera.zoom / ZOOM_STEP);
      case 'zoomReset':
        return zoomTo(1, { smooth: true });
      case 'fit':
        fit({ smooth: true });
        return announce('Everything in view');
      case 'add':
        if (store.get().objects.some((o) => o.id.startsWith('extra-'))) {
          return announce('The extra objects are already there');
        }
        store.edit((all) => [...all, ...extraObjects(EXTRA)]);
        fit();
        return announce(`${EXTRA} objects added`);
      case 'reset':
        store.edit(() => CHAIR);
        fit();
        return announce('Chair restored');
    }
  };

  return { run, fit, refit, report };
}
