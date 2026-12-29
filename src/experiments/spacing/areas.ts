import type { Rect } from '../canvas/geometry.ts';
import type { Value } from './trace.ts';

/**
 * Where a value shows on the page, in the frame's own pixels.
 * `order` is 1 for the first gap on its axis. The third gap moves three times as far as the first when all of them grow.
 */
export type Area = { valueId: string; rect: Rect; axis: 'x' | 'y'; order: number };

type Strip = { prop: 'row-gap' | 'column-gap'; rect: Rect; order: number };
type Line = { items: Rect[]; left: number; top: number; right: number; bottom: number };

/** Rounding can make neighbours overlap by a hair. */
const TOUCHING_PX = 0.5;

function linesOf(children: readonly Rect[]): Line[] {
  const lines: Line[] = [];
  for (const rect of children.filter((r) => r.w > 0 && r.h > 0).sort((a, b) => a.y - b.y)) {
    const line = lines.at(-1);
    if (line && rect.y < line.bottom - TOUCHING_PX) {
      line.items.push(rect);
      line.left = Math.min(line.left, rect.x);
      line.right = Math.max(line.right, rect.x + rect.w);
      line.bottom = Math.max(line.bottom, rect.y + rect.h);
    } else {
      lines.push({ items: [rect], left: rect.x, top: rect.y, right: rect.x + rect.w, bottom: rect.y + rect.h });
    }
  }
  return lines;
}

/** The space between neighbours, exactly one gap thick even where something else pushes them apart. A gap of zero is a line, so it can be dragged open again. */
export function gapStrips(children: readonly Rect[], rowGap: number, columnGap: number): Strip[] {
  const lines = linesOf(children);
  const strips: Strip[] = [];
  for (const { items, top, bottom } of lines) {
    items.sort((a, b) => a.x - b.x);
    items.slice(1).forEach((item, i) => {
      const before = items[i]!;
      const middle = (before.x + before.w + item.x) / 2;
      strips.push({
        prop: 'column-gap',
        rect: { x: middle - columnGap / 2, y: top, w: columnGap, h: bottom - top },
        order: i + 1,
      });
    });
  }
  lines.slice(1).forEach((line, i) => {
    const before = lines[i]!;
    const x = Math.min(before.left, line.left);
    const middle = (before.bottom + line.top) / 2;
    strips.push({
      prop: 'row-gap',
      rect: { x, y: middle - rowGap / 2, w: Math.max(before.right, line.right) - x, h: rowGap },
      order: i + 1,
    });
  });
  return strips;
}

const toRect = (r: DOMRect): Rect => ({ x: r.x, y: r.y, w: r.width, h: r.height });

/** What the layout spaces out: child elements, and loose text, which counts as a child too. */
function childRects(element: Element, win: Window): Rect[] {
  return [...element.childNodes].flatMap((node) => {
    if (node.nodeType === node.TEXT_NODE) {
      if (!node.textContent!.trim()) return [];
      const range = element.ownerDocument.createRange();
      range.selectNodeContents(node);
      return [toRect(range.getBoundingClientRect())];
    }
    if (node.nodeType !== node.ELEMENT_NODE) return [];
    const { position } = win.getComputedStyle(node as Element);
    return position === 'absolute' || position === 'fixed' ? [] : [toRect((node as Element).getBoundingClientRect())];
  });
}

function paddingArea(prop: string, element: Element, style: CSSStyleDeclaration): Omit<Area, 'valueId'> {
  const px = (name: string) => parseFloat(style.getPropertyValue(name)) || 0;
  const outer = element.getBoundingClientRect();
  const x = outer.x + px('border-left-width');
  const y = outer.y + px('border-top-width');
  const w = Math.max(0, outer.right - px('border-right-width') - x);
  const h = Math.max(0, outer.bottom - px('border-bottom-width') - y);
  const size = px(prop);
  // The sides fit between the top and bottom, so that no corner is drawn twice.
  const inner = { y: y + px('padding-top'), h: Math.max(0, h - px('padding-top') - px('padding-bottom')) };
  const rects: Record<string, Rect> = {
    'padding-top': { x, y, w, h: size },
    'padding-bottom': { x, y: y + h - size, w, h: size },
    'padding-left': { x, w: size, ...inner },
    'padding-right': { x: x + w - size, w: size, ...inner },
  };
  return { rect: rects[prop]!, axis: prop === 'padding-top' || prop === 'padding-bottom' ? 'y' : 'x', order: 1 };
}

/** Reads the layout as it is now, so in the middle of a glide the areas are where the elements are. */
export function areasFor(values: readonly Value[]): Area[] {
  const areas: Area[] = [];
  const strips = new Map<Element, { grid: boolean; list: Strip[] }>();
  for (const { id, element, prop } of values) {
    const win = element.ownerDocument.defaultView!;
    const style = win.getComputedStyle(element);
    if (prop !== 'row-gap' && prop !== 'column-gap') {
      areas.push({ valueId: id, ...paddingArea(prop, element, style) });
      continue;
    }
    let found = strips.get(element);
    if (!found) {
      const grid = style.display.includes('grid');
      const gap = (name: string) => parseFloat(style.getPropertyValue(name)) || 0;
      const list = grid || style.display.includes('flex')
        ? gapStrips(childRects(element, win), gap('row-gap'), gap('column-gap'))
        : [];
      strips.set(element, (found = { grid, list }));
    }
    for (const strip of found.list) {
      if (strip.prop !== prop) continue;
      const axis = prop === 'row-gap' ? 'y' : 'x';
      // A grid's columns shrink to make room, so its gaps don't push each other along.
      areas.push({ valueId: id, rect: strip.rect, axis, order: found.grid && axis === 'x' ? 1 : strip.order });
    }
  }
  return areas;
}
