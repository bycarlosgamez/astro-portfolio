import { unionRects, type Camera, type Handle, type Rect } from './geometry.ts';
import { SETTINGS } from './settings.ts';
import type { State } from './store.ts';

const HANDLES: readonly Handle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
/** Above this many, the tint and the outer box show the selection; an outline each would only be noise. */
const MAX_OUTLINES = 40;
/** Side handles are hidden on objects too small on screen to fit them. */
const SIDE_HANDLE_MIN_PX = 56;

/** Selection outlines, handles, snap lines and the selection box, in screen units so zoom never scales them. */
export function createOverlay(root: HTMLElement) {
  const make = (attribute: string, value = '') => {
    const element = document.createElement('div');
    element.dataset[attribute] = value;
    element.hidden = true;
    root.append(element);
    return element;
  };
  const place = (element: HTMLElement, r: Rect, c: Camera) => {
    element.hidden = false;
    element.style.transform = `translate(${r.x * c.zoom + c.x}px, ${r.y * c.zoom + c.y}px)`;
    element.style.width = `${r.w * c.zoom}px`;
    element.style.height = `${r.h * c.zoom}px`;
  };

  const outlines: HTMLElement[] = [];
  const hover = make('hover');
  const bounds = make('bounds');
  const box = make('box');
  const guideX = make('guide', 'x');
  const guideY = make('guide', 'y');
  const handles = HANDLES.map((handle) => [handle, make('handle', handle)] as const);
  root.style.setProperty('--handle', `${SETTINGS.handlePx}px`);
  root.style.setProperty('--handle-touch', `${SETTINGS.touchHandlePx}px`);

  return {
    draw(state: State) {
      const { camera, selection, guides } = state;
      const chosen = selection.size ? state.objects.filter((o) => selection.has(o.id)) : [];
      const outlined = chosen.length <= MAX_OUTLINES ? chosen : [];
      while (outlines.length < outlined.length) outlines.push(make('outline'));
      outlines.forEach((element, i) => {
        const object = outlined[i];
        if (object) place(element, object, camera);
        else element.hidden = true;
      });

      const hovered =
        state.hoverId !== null && !selection.has(state.hoverId)
          ? state.objects.find((o) => o.id === state.hoverId)
          : undefined;
      if (hovered) place(hover, hovered, camera);
      else hover.hidden = true;

      if (chosen.length > 1) place(bounds, unionRects(chosen)!, camera);
      else bounds.hidden = true;

      const only = chosen.length === 1 ? chosen[0]! : null;
      for (const [handle, element] of handles) {
        const isSide = handle.length === 1;
        const length = only && (handle === 'n' || handle === 's' ? only.w : only.h) * camera.zoom;
        element.hidden = !only || (isSide && length! < SIDE_HANDLE_MIN_PX);
        if (!only || element.hidden) continue;
        const fx = handle.includes('w') ? 0 : handle.includes('e') ? 1 : 0.5;
        const fy = handle.includes('n') ? 0 : handle.includes('s') ? 1 : 0.5;
        const x = (only.x + only.w * fx) * camera.zoom + camera.x;
        const y = (only.y + only.h * fy) * camera.zoom + camera.y;
        element.style.transform = `translate(${x}px, ${y}px)`;
      }

      if (state.box) place(box, state.box, camera);
      else box.hidden = true;

      guideX.hidden = guides.x === null;
      guideY.hidden = guides.y === null;
      if (guides.x !== null) guideX.style.transform = `translateX(${guides.x * camera.zoom + camera.x}px)`;
      if (guides.y !== null) guideY.style.transform = `translateY(${guides.y * camera.zoom + camera.y}px)`;
    },
  };
}
