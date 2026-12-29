import type { CanvasObject } from './store.ts';

const part = (label: string, x: number, y: number, w: number, h: number): CanvasObject => ({
  id: label.toLowerCase().replaceAll(' ', '-'),
  label,
  x,
  y,
  w,
  h,
});

/** A chair seen from the front. The order is the stacking order: the seat sits on top. */
export const CHAIR: readonly CanvasObject[] = [
  part('Left post', 0, 0, 16, 220),
  part('Right post', 224, 0, 16, 220),
  part('Top rail', 16, 0, 208, 40),
  part('Upper slat', 16, 72, 208, 24),
  part('Lower slat', 16, 128, 208, 24),
  part('Left leg', 0, 248, 16, 200),
  part('Right leg', 224, 248, 16, 200),
  part('Apron', 16, 248, 208, 32),
  part('Stretcher', 16, 360, 208, 12),
  part('Seat', -12, 220, 264, 28),
];

const COLUMNS = 25;
const CELL = 56;

/** A field of small parts to the right of the chair, identical on every run so measurements compare. */
export function extraObjects(count: number): CanvasObject[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `extra-${i}`,
    label: `Part ${i + 1}`,
    x: 320 + (i % COLUMNS) * CELL,
    y: Math.floor(i / COLUMNS) * CELL - 200,
    w: 16 + ((i * 7) % 4) * 8,
    h: 16 + ((i * 5) % 4) * 8,
  }));
}
