import { SETTINGS } from './settings.ts';

export type Point = { x: number; y: number };
export type Rect = { x: number; y: number; w: number; h: number };
/** screen = world * zoom + camera */
export type Camera = { x: number; y: number; zoom: number };
export type Handle = 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw';

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export function screenToWorld(p: Point, c: Camera): Point {
  return { x: (p.x - c.x) / c.zoom, y: (p.y - c.y) / c.zoom };
}

export function worldToScreen(p: Point, c: Camera): Point {
  return { x: p.x * c.zoom + c.x, y: p.y * c.zoom + c.y };
}

/** Changes the zoom while the world point under `screen` stays put. */
export function zoomAt(c: Camera, screen: Point, zoom: number): Camera {
  const next = clamp(zoom, SETTINGS.minZoom, SETTINGS.maxZoom);
  const world = screenToWorld(screen, c);
  return { x: screen.x - world.x * next, y: screen.y - world.y * next, zoom: next };
}

export function fitRect(r: Rect, view: { w: number; h: number }, padding: number): Camera {
  const zoom = clamp(
    Math.min(
      Math.max(1, view.w - padding * 2) / Math.max(1, r.w),
      Math.max(1, view.h - padding * 2) / Math.max(1, r.h),
    ),
    SETTINGS.minZoom,
    SETTINGS.maxZoom,
  );
  return {
    x: view.w / 2 - (r.x + r.w / 2) * zoom,
    y: view.h / 2 - (r.y + r.h / 2) * zoom,
    zoom,
  };
}

export function unionRects(rs: readonly Rect[]): Rect | null {
  if (rs.length === 0) return null;
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const r of rs) {
    left = Math.min(left, r.x);
    top = Math.min(top, r.y);
    right = Math.max(right, r.x + r.w);
    bottom = Math.max(bottom, r.y + r.h);
  }
  return { x: left, y: top, w: right - left, h: bottom - top };
}

export function intersects(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

export function rectFromPoints(a: Point, b: Point): Rect {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x),
    h: Math.abs(a.y - b.y),
  };
}

/** Moves the dragged edges; the opposite edges never move, even at the minimum size. */
export function resizeRect(r: Rect, handle: Handle, dx: number, dy: number): Rect {
  let { x, y, w, h } = r;
  if (handle.includes('e')) w = Math.max(SETTINGS.minSize, r.w + dx);
  if (handle.includes('w')) {
    w = Math.max(SETTINGS.minSize, r.w - dx);
    x = r.x + r.w - w;
  }
  if (handle.includes('s')) h = Math.max(SETTINGS.minSize, r.h + dy);
  if (handle.includes('n')) {
    h = Math.max(SETTINGS.minSize, r.h - dy);
    y = r.y + r.h - h;
  }
  return { x, y, w, h };
}

const LINE_PX = 16;

/** Wheel events report pixels, lines (Firefox) or pages. */
export function wheelPixels(delta: number, mode: number, pageHeight: number): number {
  if (mode === 1) return delta * LINE_PX;
  if (mode === 2) return delta * pageHeight;
  return delta;
}
