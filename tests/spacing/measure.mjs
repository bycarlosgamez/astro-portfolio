// Main-thread work per frame on the sample card, and how long tracing takes. Run alone, after a build.
import { readFile } from 'node:fs/promises';
import os from 'node:os';
import { withPage } from '../canvas/chrome.mjs';
import { frameWork, percentile } from '../canvas/frame-work.mjs';

const SECONDS = 4;
const RUNS = 3;
const GOAL_MS = 8.3;

await withPage(async ({ send, evaluate, open, on, sleep }) => {
  const { product } = await send('Browser.getVersion');
  console.log(`${os.cpus()[0].model}, macOS kernel ${os.release()}, ${product} (headless), load ${os.loadavg()[0].toFixed(1)}`);

  // Real pointer handlers, so finding the area, the edit, the glide and the overlay are all included.
  const drag = (altKey) => `if (!window.held) { window.held = true; point('pointerdown', 0, false); }
    point('pointermove', Math.sin(t / 300) * 24 * start.zoom, ${altKey})`;
  const scenarios = {
    'drag a gap through the scale': drag(false),
    'drag a gap by whole pixels (Alt)': drag(true),
    pan: `state.set({ camera: { ...start, x: start.x + Math.sin(t / 200) * 200, y: start.y + Math.cos(t / 300) * 80 } })`,
    zoom: `state.set({ camera: { ...start, zoom: start.zoom * (1 + 0.3 * Math.sin(t / 300)) } })`,
  };
  for (const [name, step] of Object.entries(scenarios)) {
    const slowest = [];
    for (let run = 1; run <= RUNS; run++) {
      await open();
      await sleep(400);
      const { work, gaps } = await frameWork({ send, on }, () => evaluate(`new Promise(resolve => {
        const { state } = window.spacing.app;
        const start = state.get().camera;
        const stage = document.querySelector('[data-stage]');
        const r = [...document.querySelectorAll('[data-area]')].find((e) => /^gap 14/.test(e.textContent)).getBoundingClientRect();
        const point = (type, dy, altKey) => stage.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : 1, altKey, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 + dy }));
        const from = performance.now();
        const tick = (now) => { const t = now - from; if (t > ${SECONDS * 1000}) { if (window.held) point('pointerup', 0, false); return resolve(); } ${step}; requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
      })`));
      const p95 = percentile(work, 0.95);
      slowest.push(p95);
      console.log(`${name} #${run}: ${work.length} frames, work p50 ${percentile(work, 0.5).toFixed(1)} p95 ${p95.toFixed(1)} max ${Math.max(...work).toFixed(1)} ms; frame gap p95 ${percentile(gaps, 0.95).toFixed(1)} ms`);
    }
    console.log(`${name}: slowest p95 ${Math.max(...slowest).toFixed(1)} ms, ${Math.max(...slowest) < GOAL_MS ? 'within' : 'OVER'} ${GOAL_MS}`);
  }

  const [html, css] = await Promise.all(['html', 'css'].map((type) => readFile(new URL(`fixtures/bootstrap-sample.${type}`, import.meta.url), 'utf8')));
  await open();
  const traced = await evaluate(`(async (html, css) => {
    const { app, createFrame, traceSpacing } = window.spacing;
    const time = async (html, css) => {
      const frame = await createFrame(document.body, html, css);
      frame.setWidth(900);
      const times = [];
      let values;
      for (let i = 0; i < 3; i++) { const from = performance.now(); values = await traceSpacing(frame.doc); times.push(Math.round(performance.now() - from)); }
      frame.destroy();
      return times.join(', ') + ' ms for ' + values.length + ' values';
    };
    const { html: h, css: c } = app.state.get();
    return ['Tracing the sample: ' + await time(h, c), 'Tracing the Bootstrap fixture: ' + await time(html, css)].join('\\n');
  })(...${JSON.stringify([html, css])})`);
  console.log(traced);
}, { limitMs: 150_000, path: '/experiments/spacing#test', ready: '[data-spacing-ready]' });
process.exit(0);
