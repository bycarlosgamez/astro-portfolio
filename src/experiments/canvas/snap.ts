import type { Handle, Rect } from './geometry.ts';

/** Sorted edge and centre positions to snap to. */
export type SnapTargets = { xs: readonly number[]; ys: readonly number[] };
export type SnapResult = {
  dx: number;
  dy: number;
  guideX: number | null;
  guideY: number | null;
};

const ascending = (a: number, b: number) => a - b;

export function buildTargets(rects: readonly Rect[]): SnapTargets {
  const xs = new Set<number>();
  const ys = new Set<number>();
  for (const r of rects) {
    xs.add(r.x).add(r.x + r.w / 2).add(r.x + r.w);
    ys.add(r.y).add(r.y + r.h / 2).add(r.y + r.h);
  }
  return { xs: [...xs].sort(ascending), ys: [...ys].sort(ascending) };
}

/** Index of the first target that is >= value. */
function lowerBound(sorted: readonly number[], value: number): number {
  let low = 0;
  let high = sorted.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (sorted[mid]! < value) low = mid + 1;
    else high = mid;
  }
  return low;
}

type Match = { delta: number; guide: number | null };

function snapAxis(edges: readonly number[], targets: readonly number[], distance: number): Match {
  let best: Match = { delta: 0, guide: null };
  let bestGap = Infinity;
  for (const edge of edges) {
    const i = lowerBound(targets, edge);
    // The nearest target is one of the two neighbours. The lower one is tried first, so it wins ties.
    for (const target of [targets[i - 1], targets[i]]) {
      if (target === undefined) continue;
      const gap = Math.abs(target - edge);
      const closer = gap < bestGap || (gap === bestGap && target < best.guide!);
      if (gap <= distance && closer) {
        bestGap = gap;
        best = { delta: target - edge, guide: target };
      }
    }
  }
  return best;
}

export function snapMove(r: Rect, t: SnapTargets, distance: number): SnapResult {
  const x = snapAxis([r.x, r.x + r.w / 2, r.x + r.w], t.xs, distance);
  const y = snapAxis([r.y, r.y + r.h / 2, r.y + r.h], t.ys, distance);
  return { dx: x.delta, dy: y.delta, guideX: x.guide, guideY: y.guide };
}

export function snapResize(r: Rect, handle: Handle, t: SnapTargets, distance: number): SnapResult {
  const xEdges = handle.includes('e') ? [r.x + r.w] : handle.includes('w') ? [r.x] : [];
  const yEdges = handle.includes('s') ? [r.y + r.h] : handle.includes('n') ? [r.y] : [];
  const x = snapAxis(xEdges, t.xs, distance);
  const y = snapAxis(yEdges, t.ys, distance);
  return { dx: x.delta, dy: y.delta, guideX: x.guide, guideY: y.guide };
}
