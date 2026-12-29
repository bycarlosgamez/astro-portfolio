import {
  intersects, screenToWorld, wheelPixels, zoomAt, type Camera, type Point, type Rect,
} from '../canvas/geometry.ts';
import { commandFor } from '../canvas/keyboard.ts';
import { SETTINGS } from '../canvas/settings.ts';
import { areasFor, type Area } from './areas.ts';
import type { AppState } from './main.ts';
import { rowsFor } from './rows.ts';
import { isOnScale, nearest } from './scale.ts';
import { shorthandOf } from './shorthand.ts';
import type { Value } from './trace.ts';

const GLIDE_MS = 120;
/** A transition starts on the frame after the change, so give it a little longer to land. */
const GLIDE_END_MS = GLIDE_MS + 50;
const GRAB_PX = 24;
const TOUCH_GRAB_PX = 28;
/** A press that wobbles this little, in component pixels, changes nothing. */
const STILL_PX = 0.5;
/** As in the page's CSS. */
const LABEL_HEIGHT_PX = 20;
const LABEL_MARGIN_PX = 4;
const WHEEL_BURST_MS = 200;
const SETTLE_MS = 150;

type Press = { pointerId: number; start: Point; started: boolean };
type Gesture =
  | (Press & {
      kind: 'drag';
      area: Area;
      value: Value;
      startWorld: Point;
      startPx: number;
      /** What the value is now heading for. */
      px: number;
    })
  | (Press & { kind: 'pan'; last: Point })
  | { kind: 'pinch'; ids: [number, number]; camera: Camera; mid: Point; gap: number };

/** Safari only: how it reports a trackpad pinch. */
type GestureEvent = UIEvent & { scale: number; clientX: number; clientY: number };
type Drawn = { element: HTMLElement; label: HTMLElement; text: string; width: number };

const midpoint = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const toScreen = (r: Rect, c: Camera): Rect => ({ x: r.x * c.zoom + c.x, y: r.y * c.zoom + c.y, w: r.w * c.zoom, h: r.h * c.zoom });
const rectOf = (element: Element): Rect => {
  const r = element.getBoundingClientRect();
  return { x: r.x, y: r.y, w: r.width, h: r.height };
};
const pxOf = ({ element, prop }: Value) =>
  parseFloat(element.ownerDocument.defaultView!.getComputedStyle(element).getPropertyValue(prop)) || 0;

export type Overlay = ReturnType<typeof createOverlay>;

/** Draws the padding and gap areas over the component, and lets you drag them. */
export function createOverlay(stage: HTMLElement, state: AppState) {
  const layer = stage.querySelector<HTMLElement>('[data-layer]')!;
  const root = stage.querySelector<HTMLElement>('[data-overlay]')!;
  const controller = new AbortController();
  const { signal } = controller;

  let bounds = stage.getBoundingClientRect();
  const measure = () => {
    bounds = stage.getBoundingClientRect();
  };
  const toLocal = (e: { clientX: number; clientY: number }): Point => ({ x: e.clientX - bounds.left, y: e.clientY - bounds.top });
  const view = (): Rect => ({ x: 0, y: 0, w: bounds.width, h: bounds.height });

  // ---- Drawing: once per animation frame, reading the component before writing here.

  let frame = 0;
  let settle = 0;
  let areas: Area[] = [];
  let drawnValues: readonly Value[] | null = null;
  let drawnCamera: Camera | null = null;
  /** Why a value can't be changed. */
  let locked = new Map<string, string>();
  /** Every other element that a value's declaration changes, whichever sides those take from it. */
  let shared = new Map<string, Element[]>();
  /** The values that carry a visible label: one for each declaration that's off the scale. */
  let tagged = new Set<string>();
  /** Which of a value's areas is under the pointer. */
  let activeIndex = 0;
  let glideUntil = 0;

  const areaPool: Drawn[] = [];
  const sharedPool: HTMLElement[] = [];

  const place = (element: HTMLElement, r: Rect) => {
    element.hidden = false;
    element.style.transform = `translate(${r.x}px, ${r.y}px)`;
    element.style.width = `${r.w}px`;
    element.style.height = `${r.h}px`;
  };

  const describe = (value: Value, px: number, active: boolean): string => {
    const name = value.prop.endsWith('gap') ? 'gap' : value.prop.replace('-', ' ');
    const words = [`${name} ${Number(px.toFixed(2))}`];
    if (!isOnScale(px, state.get().tokens)) words.push('off scale');
    if (active) {
      const reason = locked.get(value.id);
      const others = shared.get(value.id)?.length ?? 0;
      if (reason) words.push(reason);
      else if (others) words.push(`Also changes ${others} ${others === 1 ? 'other' : 'others'}`);
    }
    return words.join(' · ');
  };

  /** Everything that only changes with the values. Never in the middle of a glide. */
  const readAll = () => {
    const { values, edits, tokens } = state.get();
    areas = areasFor(values);
    locked = new Map();
    tagged = new Set();
    shared = new Map();
    const elementOf = new Map(values.map(({ id, element }) => [id, element]));
    for (const row of edits ? rowsFor(values, edits) : []) {
      for (const id of row.ids) {
        if (row.locked) locked.set(id, row.locked);
        else shared.set(id, row.elements.filter((element) => element !== elementOf.get(id)));
      }
    }
    const seen = new Map<CSSStyleDeclaration, Set<string>>();
    for (const value of values) {
      const { source } = value;
      if (isOnScale(value.px, tokens) || !areas.some((area) => area.valueId === value.id)) continue;
      if (source) {
        const key = `${shorthandOf(value.prop)} ${value.px}`;
        const known = seen.get(source.style) ?? new Set();
        if (known.has(key)) continue;
        seen.set(source.style, known.add(key));
      }
      tagged.add(value.id);
    }
  };

  const makeArea = (): Drawn => {
    const element = document.createElement('div');
    const label = document.createElement('span');
    element.append(label);
    root.append(element);
    return { element, label, text: '', width: 0 };
  };

  const drawAreas = () => {
    const { values, tokens, camera, activeId } = state.get();
    const byId = new Map(values.map((value) => [value.id, value]));
    const dragged = gesture?.kind === 'drag' && gesture.started ? gesture : null;
    const counts = new Map<string, number>();
    while (areaPool.length < areas.length) areaPool.push(makeArea());
    const labelled: { drawn: Drawn; rect: Rect; active: boolean }[] = [];

    areaPool.forEach((drawn, i) => {
      const area = areas[i];
      const value = area && byId.get(area.valueId);
      const { element, label } = drawn;
      if (!value) {
        element.hidden = true;
        return;
      }
      const index = counts.get(value.id) ?? 0;
      counts.set(value.id, index + 1);
      const rect = toScreen(area.rect, camera);
      place(element, rect);
      const active = value.id === activeId;
      // Mid-glide the real value is somewhere in between, so show where it's going.
      const px = dragged?.value.id === value.id ? dragged.px : value.px;
      element.dataset.area = value.id;
      element.toggleAttribute('data-locked', locked.has(value.id));
      element.toggleAttribute('data-off', !isOnScale(px, tokens));
      element.toggleAttribute('data-active', active);
      const show = active ? index === activeIndex : !dragged && index === 0 && tagged.has(value.id);
      if (!show) element.removeAttribute('data-labelled');
      const text = describe(value, px, active);
      if (text !== drawn.text) {
        label.textContent = drawn.text = text;
        drawn.width = 0;
      }
      if (show) labelled.push({ drawn, rect, active });
    });

    // Keep the labels inside the stage. All the reads come first.
    for (const { drawn } of labelled) drawn.width ||= drawn.label.offsetWidth;
    for (const { drawn, rect, active } of labelled) {
      // At rest, a label never covers the component. The pattern still marks the area.
      const fits = rect.w >= drawn.width && rect.h >= LABEL_HEIGHT_PX;
      drawn.element.toggleAttribute('data-labelled', active || fits);
      const left = rect.x + (rect.w - drawn.width) / 2;
      const most = bounds.width - drawn.width - LABEL_MARGIN_PX;
      const inside = Math.max(LABEL_MARGIN_PX, Math.min(most, left));
      // A component that's been panned out of view takes its labels along.
      const seen = rect.x + rect.w > 0 && rect.x < bounds.width;
      drawn.label.style.setProperty('--shift', `${seen ? inside - left : 0}px`);
    }
  };

  const outline = document.createElement('div');
  outline.dataset.element = '';
  outline.hidden = true;
  root.append(outline);
  /** The element a focused value in the list belongs to. */
  const drawElement = () => {
    const { values, camera, activeId, fromList } = state.get();
    const element = fromList && values.find((value) => value.id === activeId)?.element;
    if (element) place(outline, toScreen(rectOf(element), camera));
    else outline.hidden = true;
  };

  /** Outlines what else a value changes. The label has the count; only the ones in view are drawn. */
  const drawShared = () => {
    const { values, camera, activeId } = state.get();
    const own = values.find((value) => value.id === activeId);
    const rects = ((own && shared.get(own.id)) ?? []).map((element) => toScreen(rectOf(element), camera)).filter((rect) => intersects(rect, view()));
    while (sharedPool.length < rects.length) {
      const element = document.createElement('div');
      element.dataset.shared = '';
      root.append(element);
      sharedPool.push(element);
    }
    sharedPool.forEach((element, i) => {
      if (rects[i]) place(element, rects[i]);
      else element.hidden = true;
    });
  };

  const draw = () => {
    frame = 0;
    const { frame: component, values, camera } = state.get();
    if (!component) return;

    if (glideUntil) {
      if (performance.now() < glideUntil) {
        // Only what's in view: the rest is read once, when everything has landed.
        const inView = new Map<Element, boolean>();
        const visible = values.filter(({ element }) => {
          if (!inView.has(element)) inView.set(element, intersects(toScreen(rectOf(element), camera), view()));
          return inView.get(element);
        });
        areas = areasFor(visible);
        schedule();
      } else {
        land();
      }
    } else if (values !== drawnValues) {
      readAll();
      drawnValues = values;
    }

    if (camera !== drawnCamera) {
      // A promoted layer moves cheaply but goes soft when scaled, so it's only promoted while moving.
      layer.style.willChange = 'transform';
      layer.style.transform = `translate(${camera.x}px, ${camera.y}px) scale(${camera.zoom})`;
      clearTimeout(settle);
      settle = window.setTimeout(() => (layer.style.willChange = ''), SETTLE_MS);
      drawnCamera = camera;
    }
    if (state.get().fromList) activeIndex = 0;
    drawElement();
    drawShared();
    drawAreas();
  };

  const schedule = () => {
    frame ||= requestAnimationFrame(draw);
  };

  /** Ends the glide with every value where it was heading. */
  const land = () => {
    glideUntil = 0;
    state.get().frame?.setGlide(0);
    state.set({ moving: false });
    state.refresh();
    readAll();
    drawnValues = state.get().values;
    // The next step of the same drag glides too.
    if (gesture?.kind === 'drag' && gesture.started) startGlide();
  };

  const startGlide = () => {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) state.get().frame?.setGlide(GLIDE_MS);
  };

  // ---- Gestures

  const touches = new Map<number, Point>();
  let gesture: Gesture | null = null;
  let lastMove: { at: Point; altKey: boolean } | null = null;

  /** The nearest area to a point, counting the extra room around thin ones. */
  const areaAt = (at: Point, touch: boolean): { area: Area; index: number } | null => {
    const { camera } = state.get();
    const grab = touch ? TOUCH_GRAB_PX : GRAB_PX;
    let best: { area: Area; away: number; size: number } | null = null;
    for (const area of areas) {
      const r = toScreen(area.rect, camera);
      const dx = Math.max(r.x - at.x, 0, at.x - r.x - r.w);
      const dy = Math.max(r.y - at.y, 0, at.y - r.y - r.h);
      if (dx > Math.max(0, (grab - r.w) / 2) || dy > Math.max(0, (grab - r.h) / 2)) continue;
      const away = Math.hypot(dx, dy);
      const size = area.axis === 'x' ? r.w : r.h;
      if (!best || away < best.away || (away === best.away && size < best.size)) best = { area, away, size };
    }
    if (!best) return null;
    const { area } = best;
    return { area, index: areas.filter((other) => other.valueId === area.valueId).indexOf(area) };
  };

  const activate = (hit: ReturnType<typeof areaAt>) => {
    const id = hit?.area.valueId ?? null;
    if (hit && !locked.has(hit.area.valueId)) stage.dataset.grab = hit.area.axis;
    else delete stage.dataset.grab;
    if (id === state.get().activeId && (hit?.index ?? 0) === activeIndex) return;
    // The pointer leaving nothing behind shouldn't clear what the list is showing.
    if (!id && state.get().fromList) return;
    activeIndex = hit?.index ?? 0;
    state.set({ activeId: id, fromList: false });
  };

  /** Drops whatever is going on. A change that wasn't finished is undone and leaves no trace. */
  const cancel = () => {
    const wasDrag = gesture?.kind === 'drag';
    gesture = null;
    if (wasDrag) state.get().edits?.cancel();
    if (glideUntil) land();
    else state.get().frame?.setGlide(0);
    schedule();
  };

  const startPress = (e: PointerEvent, at: Point) => {
    const press: Press = { pointerId: e.pointerId, start: at, started: false };
    const hit = e.button === 1 ? null : areaAt(at, e.pointerType === 'touch');
    if (e.button !== 1) activate(hit);
    const { values, camera } = state.get();
    const value = hit && !locked.has(hit.area.valueId) ? values.find(({ id }) => id === hit.area.valueId) : null;
    if (!hit || !value) {
      gesture = { ...press, kind: 'pan', last: at };
      return;
    }
    const startPx = pxOf(value);
    gesture = { ...press, kind: 'drag', area: hit.area, value, startWorld: screenToWorld(at, camera), startPx, px: startPx };
  };

  const startPinch = () => {
    cancel();
    const [[a, from], [b, to]] = [...touches] as [[number, Point], [number, Point]];
    gesture = { kind: 'pinch', ids: [a, b], camera: state.get().camera, mid: midpoint(from, to), gap: Math.max(1, distance(from, to)) };
  };

  const onDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 1) return;
    e.preventDefault();
    measure();
    const at = toLocal(e);
    if (e.pointerType === 'touch') touches.set(e.pointerId, at);
    if (touches.size === 2) startPinch();
    if (gesture || touches.size > 1) return;
    try {
      stage.setPointerCapture(e.pointerId);
    } catch {
      // The pointer is already gone, for example a very quick tap.
    }
    // The last change may still be gliding, and its sizes are read next.
    if (glideUntil) land();
    lastMove = null;
    startPress(e, at);
  };

  const pinch = (g: Gesture & { kind: 'pinch' }) => {
    const a = touches.get(g.ids[0]);
    const b = touches.get(g.ids[1]);
    if (!a || !b) return;
    const mid = midpoint(a, b);
    const zoomed = zoomAt(g.camera, g.mid, g.camera.zoom * (distance(a, b) / g.gap));
    state.set({ camera: { ...zoomed, x: zoomed.x + mid.x - g.mid.x, y: zoomed.y + mid.y - g.mid.y } });
  };

  const onMove = (e: PointerEvent) => {
    const at = toLocal(e);
    if (touches.has(e.pointerId)) touches.set(e.pointerId, at);
    if (!gesture) {
      if (e.pointerType !== 'touch' && e.buttons === 0) activate(areaAt(at, false));
      return;
    }
    if (gesture.kind === 'pinch') return pinch(gesture);
    if (gesture.pointerId !== e.pointerId) return;
    // The release never arrived, for example because a system menu took it. Finish where the drag was.
    if (e.pointerType === 'mouse' && e.buttons === 0) return finish();

    if (!gesture.started) {
      const slack = e.pointerType === 'touch' ? SETTINGS.touchDragStartPx : SETTINGS.dragStartPx;
      if (distance(at, gesture.start) < slack) return;
      gesture.started = true;
      if (gesture.kind === 'drag') startGlide();
    }
    lastMove = { at, altKey: e.altKey };
    move(at, e.altKey);
  };

  /** Applies the current gesture for a pointer at `at`. */
  const move = (at: Point, altKey: boolean) => {
    if (!gesture || gesture.kind === 'pinch') return;
    const { camera, tokens, edits } = state.get();
    if (gesture.kind === 'pan') {
      const { last } = gesture;
      gesture.last = at;
      state.set({ camera: { ...camera, x: camera.x + at.x - last.x, y: camera.y + at.y - last.y } });
      return;
    }
    const { area, value, startWorld, startPx } = gesture;
    // Something else, such as an Undo button, ended this change.
    if (gesture.px !== startPx && !edits!.isChanging()) {
      cancel();
      return;
    }
    // In component pixels, so panning or zooming in the middle of a drag still works.
    const world = screenToWorld(at, camera);
    const moved = (world[area.axis] - startWorld[area.axis]) * (value.prop === 'padding-right' ? -1 : 1);
    const wanted = Math.max(0, startPx + moved / area.order);
    let next = altKey ? Math.round(wanted) : nearest(wanted, tokens).px;
    if (Math.abs(wanted - startPx) < STILL_PX) next = startPx;
    if (next === gesture.px) return;

    gesture.px = next;
    if (next === startPx) edits!.cancel();
    else edits!.setPx(value, next, tokens);
    if (!state.get().moving) state.set({ moving: true });
    glideUntil = performance.now() + GLIDE_END_MS;
    schedule();
  };

  const finish = () => {
    if (!gesture || gesture.kind === 'pinch') return;
    const ended = gesture;
    gesture = null;
    if (ended.kind === 'drag' && ended.started) {
      state.get().edits!.commit();
      // The last step still glides home. Without one, there's nothing to wait for.
      if (!glideUntil) state.get().frame?.setGlide(0);
    }
    schedule();
  };

  const onUp = (e: PointerEvent) => {
    touches.delete(e.pointerId);
    if (!gesture) return;
    if (gesture.kind === 'pinch') {
      if (!gesture.ids.includes(e.pointerId)) return;
      gesture = null;
      // The finger that stays down carries on panning.
      const [rest] = touches;
      if (rest) gesture = { kind: 'pan', pointerId: rest[0], start: rest[1], started: true, last: rest[1] };
      return;
    }
    if (gesture.pointerId === e.pointerId) finish();
  };

  const onCancel = (e: PointerEvent) => {
    touches.delete(e.pointerId);
    cancel();
  };

  const onLeave = () => {
    if (!gesture) activate(null);
  };

  let wheeledAt = 0;
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    // The page may have shifted since the last scroll, but one check per burst is enough.
    if (e.timeStamp - wheeledAt > WHEEL_BURST_MS) measure();
    wheeledAt = e.timeStamp;
    const { camera } = state.get();
    const dx = wheelPixels(e.deltaX, e.deltaMode, bounds.height);
    const dy = wheelPixels(e.deltaY, e.deltaMode, bounds.height);
    // Browsers report a trackpad pinch as a wheel event with ctrlKey set.
    if (e.ctrlKey || e.metaKey) {
      const amount = Math.max(-SETTINGS.wheelZoomMaxPx, Math.min(SETTINGS.wheelZoomMaxPx, dy));
      state.set({ camera: zoomAt(camera, toLocal(e), camera.zoom * Math.exp(-amount * SETTINGS.wheelZoomSpeed)) });
    } else {
      state.set({ camera: { ...camera, x: camera.x - dx, y: camera.y - dy } });
    }
    // Whatever is being dragged stays under the pointer.
    if (gesture?.kind === 'drag' && lastMove) move(lastMove.at, lastMove.altKey);
  };

  let safariZoom = 1;
  const onGestureStart = (e: Event) => {
    e.preventDefault();
    safariZoom = state.get().camera.zoom;
  };
  const onGestureChange = (e: Event) => {
    e.preventDefault();
    // On iPhone and iPad the two touches already do this.
    if (touches.size) return;
    const pinched = e as GestureEvent;
    state.set({ camera: zoomAt(state.get().camera, toLocal(pinched), safariZoom * pinched.scale) });
  };

  // Ctrl + click on a Mac opens a menu, and the release may never arrive.
  const onContextMenu = (e: Event) => {
    if (!gesture || gesture.kind === 'pinch') return;
    if (gesture.started) e.preventDefault();
    else gesture = null;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const command = gesture?.kind === 'drag' ? commandFor(e) : null;
    if (!command) return;
    // Mid-drag, Escape and undo cancel. Every other command waits for the release.
    e.preventDefault();
    e.stopPropagation();
    if (command.type === 'clear' || command.type === 'undo') cancel();
  };

  const onBlur = () => {
    touches.clear();
    if (gesture) cancel();
  };

  stage.addEventListener('pointerdown', onDown, { signal });
  stage.addEventListener('pointermove', onMove, { signal });
  stage.addEventListener('pointerup', onUp, { signal });
  stage.addEventListener('pointercancel', onCancel, { signal });
  stage.addEventListener('pointerenter', measure, { signal });
  stage.addEventListener('pointerleave', onLeave, { signal });
  stage.addEventListener('wheel', onWheel, { passive: false, signal });
  stage.addEventListener('contextmenu', onContextMenu, { signal });
  stage.addEventListener('gesturestart', onGestureStart, { signal });
  stage.addEventListener('gesturechange', onGestureChange, { signal });
  // Capture, so a drag sees Escape and undo before the keyboard shortcuts do.
  window.addEventListener('keydown', onKeyDown, { capture: true, signal });
  window.addEventListener('blur', onBlur, { signal });
  window.addEventListener('scroll', measure, { passive: true, signal });
  const observer = new ResizeObserver(() => {
    measure();
    schedule();
  });
  observer.observe(stage);
  const unsubscribe = state.subscribe(schedule);

  return {
    cancel,
    isDrawn: (id: string) => areas.some((area) => area.valueId === id),
    destroy() {
      cancel();
      controller.abort();
      observer.disconnect();
      unsubscribe();
      cancelAnimationFrame(frame);
      clearTimeout(settle);
      root.replaceChildren();
    },
  };
}
