// Main-thread work per frame with 500 extra objects, from a Chrome trace. Run alone, after a build.
import os from 'node:os';
import { withPage } from './chrome.mjs';
import { frameWork, percentile } from './frame-work.mjs';

const SECONDS = 4;
const RUNS = 3;

await withPage(async ({ send, evaluate, open, on, sleep }) => {
  const { product } = await send('Browser.getVersion');
  console.log(`${os.cpus()[0].model}, macOS kernel ${os.release()}, ${product} (headless), load ${os.loadavg()[0].toFixed(1)}`);

  // Real pointer handlers, so hit testing, snapping against 500 objects and the overlay are all included.
  const dragBy = `if (!window.held) { window.held = point('pointerdown', 0, 0); }
    point('pointermove', Math.sin(t / 200) * 200, Math.cos(t / 300) * 80)`;
  const scenarios = {
    'pan, everything visible': `canvasStore.setCamera({ ...start, x: start.x + Math.sin(t / 200) * 200, y: start.y + Math.cos(t / 300) * 80 })`,
    'zoom, everything visible': `canvasStore.setCamera({ ...start, zoom: start.zoom * (1 + 0.3 * Math.sin(t / 300)) })`,
    'drag one object, snapping': dragBy,
    'drag all 510 objects': `if (!window.held) canvasStore.select(canvasStore.get().objects.map(o => o.id)); ${dragBy}`,
  };

  for (const [name, step] of Object.entries(scenarios)) {
    for (let run = 1; run <= RUNS; run++) {
      await open();
      await evaluate(`document.querySelector('[data-action="add"]').click()`);
      await sleep(400);
      const { work, gaps, tasks } = await frameWork({ send, on }, () => evaluate(`new Promise(resolve => {
        const start = canvasStore.get().camera;
        const seat = document.querySelector('[data-object="seat"]'), r = seat.getBoundingClientRect();
        const point = (type, dx, dy) => seat.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1, clientX: r.x + r.width / 2 + dx, clientY: r.y + r.height / 2 + dy }));
        const from = performance.now();
        const tick = (now) => { const t = now - from; if (t > ${SECONDS * 1000}) { if (window.held) point('pointerup', 0, 0); return resolve(); } ${step}; requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
      })`));
      const status = await evaluate(`document.querySelector('[data-status]').textContent`);
      console.log(`${name} #${run}: ${work.length} frames, work p50 ${percentile(work, 0.5).toFixed(1)} p95 ${percentile(work, 0.95).toFixed(1)} max ${Math.max(...work).toFixed(1)} ms; frame gap p95 ${percentile(gaps, 0.95).toFixed(1)} ms; on-page: ${status}; RunTask ${tasks}`);
    }
  }
}, { limitMs: 110_000 });
process.exit(0);
