import { fitRect, zoomAt, type Camera } from '../canvas/geometry.ts';
import { SETTINGS } from '../canvas/settings.ts';
import { createEdits, type Edits } from './edits.ts';
import { createFrame, type Frame } from './frame.ts';
import { changedCss } from './output.ts';
import { createOverlay } from './overlay.ts';
import { createPanel } from './panel.ts';
import { SAMPLE_CSS, SAMPLE_HTML, SAMPLE_SCALE } from './sample.ts';
import { parseScale, type Token } from './scale.ts';
import { readValues, traceSpacing, type Value } from './trace.ts';

const START_WIDTH = 360;
/** Shorter checks finish before a progress message could be read. */
const PROGRESS_AFTER_MS = 1000;
const VIEW_MARGIN = 0.08;
/** A small component shouldn't fill a big screen. */
const MAX_FIT_ZOOM = 2;
/** Room for the view buttons, so they don't cover a component that fills the stage. */
const VIEW_BAR_PX = 64;
const ZOOM_STEP = 1.25;

type State = {
  frame: Frame | null;
  edits: Edits | null;
  values: Value[];
  tokens: Token[];
  camera: Camera;
  /** The value that's hovered, dragged or focused. */
  activeId: string | null;
  /** Whether the list, rather than the pointer, chose it. */
  fromList: boolean;
  /** Sizes are on their way to a new value, so what the page reports is in between. */
  moving: boolean;
  width: number;
  /** As pasted. */
  html: string;
  css: string;
  progress: { done: number; total: number } | null;
  /** Whether `values` can be trusted. Empty isn't the same as not looked at. */
  check: 'checking' | 'done' | 'stopped';
};

export type AppState = ReturnType<typeof createState>;

function createState() {
  let current: State = {
    frame: null, edits: null, values: [], tokens: [], camera: { x: 0, y: 0, zoom: 1 }, activeId: null,
    fromList: false, moving: false, width: START_WIDTH, html: '', css: '', progress: null, check: 'checking',
  };
  const listeners = new Set<() => void>();
  const set = (patch: Partial<State>) => {
    current = { ...current, ...patch };
    listeners.forEach((listener) => listener());
  };
  return {
    get: (): Readonly<State> => current,
    set,
    /** Reads the sizes again, after something changed them. */
    refresh: () => set({ values: readValues(current.values) }),
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export function mountSpacing(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('[data-stage]')!;
  const layer = stage.querySelector<HTMLElement>('[data-layer]')!;
  const state = createState();
  const overlay = createOverlay(stage, state);

  let fitted: Camera | null = null;

  /** Where the camera is heading, so that quick presses add up. */
  let heading: Camera | null = null;
  /** Eases the camera there. Any other camera change on the way wins, including a newer glide. */
  const glideTo = (to: Camera) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return state.set({ camera: to });
    const from = state.get().camera;
    let last = from;
    heading = to;
    let startedAt: number | null = null;
    const step = (now: number) => {
      if (heading !== to) return;
      if (state.get().camera !== last) {
        heading = null;
        return;
      }
      startedAt ??= now;
      const t = Math.min(1, (now - startedAt) / SETTINGS.glideMs);
      const eased = 1 - (1 - t) ** 3;
      const between = (a: number, b: number) => a + (b - a) * eased;
      last = t === 1 ? to : { x: between(from.x, to.x), y: between(from.y, to.y), zoom: between(from.zoom, to.zoom) };
      state.set({ camera: last });
      if (t < 1) requestAnimationFrame(step);
      else heading = null;
    };
    requestAnimationFrame(step);
  };

  const zoomTo = (zoom: number) =>
    glideTo(zoomAt(heading ?? state.get().camera, { x: stage.clientWidth / 2, y: stage.clientHeight / 2 }, zoom));

  const fit = ({ smooth = false } = {}) => {
    const { frame } = state.get();
    const size = { w: stage.clientWidth, h: stage.clientHeight - VIEW_BAR_PX };
    if (!frame || size.w <= 0 || size.h <= 0) return;
    const { offsetWidth: w, offsetHeight: h } = frame.element;
    const camera = fitRect({ x: 0, y: 0, w, h }, size, Math.min(size.w, size.h) * VIEW_MARGIN);
    fitted = camera.zoom > MAX_FIT_ZOOM ? zoomAt(camera, { x: size.w / 2, y: size.h / 2 }, MAX_FIT_ZOOM) : camera;
    if (smooth) glideTo(fitted);
    else state.set({ camera: fitted });
  };
  /** Fits again after a resize, unless the visitor has moved the view since. */
  const refit = () => {
    if (state.get().camera === fitted) fit();
  };
  new ResizeObserver(() => refit()).observe(stage);

  /** One load or width change at a time: both try out changes in the same stylesheets. */
  let queue: Promise<void> = Promise.resolve();
  let running: { kind: 'load' | 'width'; abort: AbortController } | null = null;
  const run = (kind: 'load' | 'width', job: (signal: AbortSignal) => Promise<void>): Promise<void> => {
    // New code replaces everything. A new width only replaces an earlier width.
    if (running && (kind === 'load' || running.kind === 'width')) running.abort.abort();
    const abort = new AbortController();
    const next = queue.then(async () => {
      running = { kind, abort };
      try {
        await job(abort.signal);
      } catch (error) {
        if (!abort.signal.aborted) throw error;
      } finally {
        running = null;
        if (state.get().progress) state.set({ progress: null });
      }
    });
    queue = next.catch(() => {});
    return next;
  };

  const trace = (frame: Frame, signal: AbortSignal) => {
    const startedAt = performance.now();
    return traceSpacing(frame.doc, {
      signal,
      onProgress(done, total) {
        if (performance.now() - startedAt > PROGRESS_AFTER_MS) state.set({ progress: { done, total } });
      },
    });
  };

  /** Restarts a width check whose starting point has changed. */
  let retrace: AbortController | null = null;
  let scaleText = SAMPLE_SCALE;
  const readScale = (frame: Frame, text: string) =>
    parseScale(text, parseFloat(getComputedStyle(frame.doc.documentElement).fontSize));

  /** The last good scale stays until there's a better one. */
  const setScale = (text: string): string | null => {
    const { frame } = state.get();
    if (!frame) return null;
    const { tokens, errors } = readScale(frame, text);
    if (errors.length) return `Can’t read “${errors.join('”, “')}”. Use sizes like 8, 0.5rem or --space-2: 8px.`;
    if (tokens.length < 2) return 'Add at least one size, like 8.';
    scaleText = text;
    retrace?.abort();
    frame.setTokens(tokens);
    state.set({ tokens });
    state.refresh();
    return null;
  };

  const load = (html: string, css: string) => {
    overlay.cancel();
    return run('load', async (signal) => {
      const frame = await createFrame(layer, html, css);
      let values: Value[];
      let tokens: Token[];
      try {
        frame.setWidth(state.get().width);
        tokens = readScale(frame, scaleText).tokens;
        frame.setTokens(tokens);
        values = await trace(frame, signal);
        // The scale may have changed while this was loading.
        tokens = readScale(frame, scaleText).tokens;
        frame.setTokens(tokens);
        values = readValues(values);
      } catch (error) {
        frame.destroy();
        throw error;
      }
      // The old component could still be dragged until now.
      overlay.cancel();
      state.get().frame?.destroy();
      frame.element.dataset.current = '';
      const edits = createEdits(frame.doc);
      edits.subscribe(() => {
        if (state.get().edits === edits) state.refresh();
      });
      state.set({ frame, edits, values, tokens, html, css, activeId: null, progress: null, check: 'done' });
      fit();
    });
  };

  const setWidth = (width: number) => {
    overlay.cancel();
    state.set({ width });
    return run('width', async (signal) => {
      const { frame, edits } = state.get();
      if (!frame || !edits) return;
      frame.setWidth(width);
      // Nothing can be dragged while its rule is being looked for.
      state.set({ values: [], activeId: null, check: 'checking' });
      refit();
      for (;;) {
        // Tracing puts back the CSS it started from, so a change halfway through means starting over.
        const changed = new AbortController();
        retrace = changed;
        const stop = edits.subscribe(() => changed.abort());
        try {
          const values = await trace(frame, AbortSignal.any([signal, changed.signal]));
          state.set({ values, check: 'done' });
          return;
        } catch (error) {
          if (signal.aborted) state.set({ check: 'stopped' });
          if (signal.aborted || !changed.signal.aborted) throw error;
        } finally {
          stop();
        }
      }
    });
  };

  createPanel(root, state, {
    load,
    setWidth,
    setScale,
    stop: () => running?.abort.abort(),
    settle: overlay.cancel,
    center: () => fit({ smooth: true }),
    zoomBy: (steps) => zoomTo((heading ?? state.get().camera).zoom * ZOOM_STEP ** steps),
    zoomReset: () => zoomTo(1),
    isDrawn: overlay.isDrawn,
  });

  // For the browser tests.
  if (location.hash === '#test') {
    const app = { state, load, setWidth };
    Object.assign(window, { spacing: { createFrame, traceSpacing, readValues, parseScale, createEdits, changedCss, app } });
  }
  void load(SAMPLE_HTML, SAMPLE_CSS).then(() => (root.dataset.spacingReady = ''));
}
