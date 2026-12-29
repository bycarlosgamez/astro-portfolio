const WINDOW = 60;
const REPORT_EVERY_MS = 250;

/**
 * Measures the main-thread work of each drawn frame. A message posted while a
 * frame is being drawn arrives after the browser has done style, layout and
 * paint, so the reading covers more than our own script.
 */
export function createFrameMeter(onReading: (p95ms: number) => void) {
  const channel = new MessageChannel();
  const samples: number[] = [];
  let startedAt = 0;
  let reportedAt = 0;

  channel.port1.onmessage = () => {
    const now = performance.now();
    samples.push(now - startedAt);
    if (samples.length > WINDOW) samples.shift();
    if (now - reportedAt < REPORT_EVERY_MS) return;
    reportedAt = now;
    const sorted = [...samples].sort((a, b) => a - b);
    onReading(sorted[Math.ceil(sorted.length * 0.95) - 1]!);
  };

  return {
    /** Call at the start of a drawn frame. */
    frame() {
      startedAt = performance.now();
      channel.port2.postMessage(null);
    },
    destroy() {
      channel.port1.close();
    },
  };
}
