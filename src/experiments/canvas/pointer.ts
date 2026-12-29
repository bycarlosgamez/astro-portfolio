import {
  intersects,
  rectFromPoints,
  resizeRect,
  screenToWorld,
  unionRects,
  wheelPixels,
  zoomAt,
  type Camera,
  type Handle,
  type Point,
  type Rect,
} from './geometry.ts';
import { commandFor } from './keyboard.ts';
import { SETTINGS } from './settings.ts';
import { buildTargets, snapMove, snapResize, type SnapTargets } from './snap.ts';
import type { CanvasObject, Store } from './store.ts';
import type { View } from './view.ts';

type Drag = { pointerId: number; start: Point; startWorld: Point; started: boolean };
type Gesture =
  | (Drag & {
      kind: 'move';
      objects: readonly CanvasObject[];
      bounds: Rect;
      targets: SnapTargets;
      /** What to select if the press turns out to be a click. */
      onClick: (() => void) | null;
    })
  | (Drag & { kind: 'resize'; object: CanvasObject; handle: Handle; targets: SnapTargets })
  | (Drag & { kind: 'box'; before: ReadonlySet<string>; base: ReadonlySet<string> })
  | (Drag & { kind: 'pan'; last: Point; tapClears: boolean })
  | { kind: 'pinch'; ids: [number, number]; camera: Camera; mid: Point; gap: number };

/** Safari only: how it reports a trackpad pinch. */
type GestureEvent = UIEvent & { scale: number; clientX: number; clientY: number };

const midpoint = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const sameIds = (a: ReadonlySet<string>, b: ReadonlySet<string>) =>
  a.size === b.size && [...a].every((id) => b.has(id));

const WHEEL_BURST_MS = 200;

export function attachPointer(
  stage: HTMLElement,
  store: Store,
  view: View,
  /** Says aloud what a finished gesture did. */
  report: (what: 'selection' | 'move' | 'resize') => void,
): () => void {
  const controller = new AbortController();
  const { signal } = controller;
  const touches = new Map<number, Point>();
  let gesture: Gesture | null = null;
  let selectionAtPress: ReadonlySet<string> = new Set();
  let lastMove: { at: Point; altKey: boolean } | null = null;
  let spaceHeld = false;
  let hovering = false;

  const abort = () => {
    if (!gesture) return;
    const { kind } = gesture;
    if (kind === 'box') store.select(gesture.before);
    gesture = null;
    store.setOverlay({ box: null, guides: { x: null, y: null } });
    store.cancel();
  };

  const targetsWithout = (ids: ReadonlySet<string>) =>
    buildTargets(store.get().objects.filter((o) => !ids.has(o.id)));

  const startPress = (e: PointerEvent, at: Point) => {
    const { camera, objects, selection } = store.get();
    const drag: Drag = {
      pointerId: e.pointerId,
      start: at,
      startWorld: screenToWorld(at, camera),
      started: false,
    };
    const target = e.target as Element;
    const handle = target.closest<HTMLElement>('[data-handle]')?.dataset.handle as Handle | undefined;
    const id = target.closest<HTMLElement>('[data-object]')?.dataset.object;

    if (e.button === 1 || spaceHeld) {
      gesture = { ...drag, kind: 'pan', last: at, tapClears: false };
    } else if (handle) {
      const object = objects.find((o) => selection.has(o.id))!;
      gesture = { ...drag, kind: 'resize', object, handle, targets: targetsWithout(selection) };
    } else if (id) {
      let onClick: (() => void) | null = null;
      if (!selection.has(id)) {
        store.select(e.shiftKey ? [...selection, id] : [id], id);
      } else if (e.shiftKey) {
        onClick = () => store.select([...selection].filter((other) => other !== id));
      } else if (selection.size > 1) {
        onClick = () => store.select([id], id);
      }
      const chosen = store.get().selection;
      const moving = objects.filter((o) => chosen.has(o.id));
      gesture = {
        ...drag,
        kind: 'move',
        objects: moving,
        bounds: unionRects(moving)!,
        targets: targetsWithout(chosen),
        onClick,
      };
    } else if (e.pointerType === 'touch') {
      gesture = { ...drag, kind: 'pan', last: at, tapClears: true };
    } else {
      const base = e.shiftKey ? selection : new Set<string>();
      store.select(base);
      gesture = { ...drag, kind: 'box', before: selection, base };
    }
  };

  const startPinch = () => {
    abort();
    const [[a, from], [b, to]] = [...touches] as [[number, Point], [number, Point]];
    gesture = {
      kind: 'pinch',
      ids: [a, b],
      camera: store.get().camera,
      mid: midpoint(from, to),
      gap: Math.max(1, distance(from, to)),
    };
  };

  const onDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 1) return;
    e.preventDefault();
    stage.focus({ preventScroll: true });
    view.measure();
    const at = view.toLocal(e);
    if (e.pointerType === 'touch') touches.set(e.pointerId, at);
    if (touches.size === 2) startPinch();
    if (gesture) return;
    if (touches.size > 1) return;
    try {
      stage.setPointerCapture(e.pointerId);
    } catch {
      // The pointer is already gone, for example a very quick tap.
    }
    selectionAtPress = store.get().selection;
    lastMove = null;
    startPress(e, at);
  };

  const pinch = (g: Gesture & { kind: 'pinch' }) => {
    const a = touches.get(g.ids[0]);
    const b = touches.get(g.ids[1]);
    if (!a || !b) return;
    const mid = midpoint(a, b);
    const zoomed = zoomAt(g.camera, g.mid, g.camera.zoom * (distance(a, b) / g.gap));
    store.setCamera({ ...zoomed, x: zoomed.x + mid.x - g.mid.x, y: zoomed.y + mid.y - g.mid.y });
  };

  const onMove = (e: PointerEvent) => {
    const at = view.toLocal(e);
    if (touches.has(e.pointerId)) touches.set(e.pointerId, at);
    if (!gesture) return;
    if (gesture.kind === 'pinch') return pinch(gesture);
    if (gesture.pointerId !== e.pointerId) return;
    // The release never arrived, for example because a system menu took it. Finish where the drag was.
    if (e.pointerType === 'mouse' && e.buttons === 0) return finish();

    if (!gesture.started) {
      const slack = e.pointerType === 'touch' ? SETTINGS.touchDragStartPx : SETTINGS.dragStartPx;
      if (distance(at, gesture.start) < slack) return;
      gesture.started = true;
      if (gesture.kind === 'move' || gesture.kind === 'resize') store.begin();
    }
    lastMove = { at, altKey: e.altKey };
    drag(at, e.altKey);
  };

  /** Applies the current gesture for a pointer at `at`. */
  const drag = (at: Point, altKey: boolean) => {
    if (!gesture || gesture.kind === 'pinch') return;
    // Something else, such as Reset, ended this change in the store.
    if ((gesture.kind === 'move' || gesture.kind === 'resize') && !store.gestureActive()) {
      gesture = null;
      return;
    }

    const { camera, objects } = store.get();
    // Measured in world units, so scrolling the canvas during a drag still works.
    const world = screenToWorld(at, camera);
    const dx = world.x - gesture.startWorld.x;
    const dy = world.y - gesture.startWorld.y;
    const snapDistance = altKey ? -1 : SETTINGS.snapPx / camera.zoom;

    if (gesture.kind === 'pan') {
      const { last } = gesture;
      gesture.last = at;
      store.setCamera({ ...camera, x: camera.x + at.x - last.x, y: camera.y + at.y - last.y });
    } else if (gesture.kind === 'box') {
      const box = rectFromPoints(gesture.startWorld, world);
      const { base } = gesture;
      store.select([...base, ...objects.filter((o) => !base.has(o.id) && intersects(o, box)).map((o) => o.id)]);
      store.setOverlay({ box });
    } else if (gesture.kind === 'move') {
      const { bounds, targets } = gesture;
      const snap = snapMove({ ...bounds, x: bounds.x + dx, y: bounds.y + dy }, targets, snapDistance);
      store.update(
        new Map(
          gesture.objects.map((o) => [
            o.id,
            { x: o.x + dx + snap.dx, y: o.y + dy + snap.dy, w: o.w, h: o.h },
          ]),
        ),
      );
      store.setOverlay({ guides: { x: snap.guideX, y: snap.guideY } });
    } else {
      const { object, handle, targets } = gesture;
      const snap = snapResize(resizeRect(object, handle, dx, dy), handle, targets, snapDistance);
      const rect = resizeRect(object, handle, dx + snap.dx, dy + snap.dy);
      store.update(new Map([[object.id, rect]]));
      // At the minimum size an edge can stop short of the line it was heading for.
      const edgeX = handle.includes('e') ? rect.x + rect.w : rect.x;
      const edgeY = handle.includes('s') ? rect.y + rect.h : rect.y;
      const reached = (guide: number | null, edge: number) =>
        guide !== null && Math.abs(guide - edge) < 1e-6 ? guide : null;
      store.setOverlay({ guides: { x: reached(snap.guideX, edgeX), y: reached(snap.guideY, edgeY) } });
    }
  };

  const onUp = (e: PointerEvent) => {
    touches.delete(e.pointerId);
    if (!gesture) return;
    if (gesture.kind === 'pinch') {
      if (!gesture.ids.includes(e.pointerId)) return;
      gesture = null;
      // The finger that stays down carries on panning.
      const [rest] = touches;
      if (rest) {
        const [pointerId, start] = rest;
        const startWorld = screenToWorld(start, store.get().camera);
        gesture = { kind: 'pan', pointerId, start, startWorld, started: true, last: start, tapClears: false };
      }
      return;
    }
    if (gesture.pointerId !== e.pointerId) return;
    finish();
  };

  const finish = () => {
    if (!gesture || gesture.kind === 'pinch') return;
    const ended = gesture;
    gesture = null;
    if (!ended.started) {
      if (ended.kind === 'move') ended.onClick?.();
      if (ended.kind === 'pan' && ended.tapClears) store.select([], null);
    }
    if (ended.kind === 'box') store.setOverlay({ box: null });
    const changed = store.gestureActive();
    store.end();
    if (changed && (ended.kind === 'move' || ended.kind === 'resize')) report(ended.kind);
    else if (!sameIds(selectionAtPress, store.get().selection)) report('selection');
  };

  const onCancel = (e: PointerEvent) => {
    touches.delete(e.pointerId);
    abort();
  };

  const onOver = (e: PointerEvent) => {
    if (!SETTINGS.hoverOutline || e.pointerType !== 'mouse' || gesture) return;
    const id = (e.target as Element).closest<HTMLElement>('[data-object]')?.dataset.object ?? null;
    if (id !== store.get().hoverId) store.setOverlay({ hoverId: id });
  };

  const onLeave = () => {
    hovering = false;
    if (store.get().hoverId !== null) store.setOverlay({ hoverId: null });
  };

  let wheeledAt = 0;
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    // The page may have shifted since the last scroll, but one check per burst is enough.
    if (e.timeStamp - wheeledAt > WHEEL_BURST_MS) view.measure();
    wheeledAt = e.timeStamp;
    const { camera } = store.get();
    const { h } = view.size();
    const dx = wheelPixels(e.deltaX, e.deltaMode, h);
    const dy = wheelPixels(e.deltaY, e.deltaMode, h);
    // Browsers report a trackpad pinch as a wheel event with ctrlKey set.
    if (e.ctrlKey || e.metaKey) {
      const amount = Math.max(-SETTINGS.wheelZoomMaxPx, Math.min(SETTINGS.wheelZoomMaxPx, dy));
      store.setCamera(
        zoomAt(camera, view.toLocal(e), camera.zoom * Math.exp(-amount * SETTINGS.wheelZoomSpeed)),
      );
    } else {
      store.setCamera({ ...camera, x: camera.x - dx, y: camera.y - dy });
    }
    // Whatever is being dragged stays under the pointer.
    if (gesture && gesture.kind !== 'pan' && lastMove) drag(lastMove.at, lastMove.altKey);
  };

  let safariZoom = 1;
  const onGestureStart = (e: Event) => {
    e.preventDefault();
    safariZoom = store.get().camera.zoom;
  };
  const onGestureChange = (e: Event) => {
    e.preventDefault();
    // On iPhone and iPad the two touches already do this.
    if (touches.size) return;
    const pinchEvent = e as GestureEvent;
    store.setCamera(zoomAt(store.get().camera, view.toLocal(pinchEvent), safariZoom * pinchEvent.scale));
  };

  // Ctrl + click on a Mac opens a menu, and the release may never arrive.
  const onContextMenu = (e: Event) => {
    if (gesture?.kind === 'move' && gesture.started) e.preventDefault();
    else if (gesture && gesture.kind !== 'pinch' && !gesture.started) gesture = null;
  };

  const setSpace = (held: boolean) => {
    spaceHeld = held;
    stage.toggleAttribute('data-space', held);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const dragging = gesture !== null && gesture.kind !== 'pinch' && gesture.kind !== 'pan';
    const command = dragging ? commandFor(e) : null;
    if (command) {
      // Mid-drag, Escape and undo cancel. Every other command waits for the release.
      e.preventDefault();
      e.stopPropagation();
      if (command.type === 'clear' || command.type === 'undo') abort();
      return;
    }
    const focus = document.activeElement;
    if (e.key === ' ' && (focus === stage || (hovering && focus === document.body))) {
      e.preventDefault();
      setSpace(true);
    }
  };

  const onBlur = () => {
    setSpace(false);
    touches.clear();
    abort();
  };

  stage.addEventListener('pointerdown', onDown, { signal });
  stage.addEventListener('pointermove', onMove, { signal });
  stage.addEventListener('pointerup', onUp, { signal });
  stage.addEventListener('pointercancel', onCancel, { signal });
  stage.addEventListener('pointerenter', () => (hovering = true), { signal });
  stage.addEventListener('pointerover', onOver, { signal });
  stage.addEventListener('pointerleave', onLeave, { signal });
  stage.addEventListener('wheel', onWheel, { passive: false, signal });
  stage.addEventListener('contextmenu', onContextMenu, { signal });
  stage.addEventListener('gesturestart', onGestureStart, { signal });
  stage.addEventListener('gesturechange', onGestureChange, { signal });
  // Capture, so a drag sees Escape and undo before the keyboard shortcuts do.
  window.addEventListener('keydown', onKeyDown, { capture: true, signal });
  window.addEventListener('keyup', (e) => e.key === ' ' && setSpace(false), { signal });
  window.addEventListener('blur', onBlur, { signal });

  return () => controller.abort();
}
