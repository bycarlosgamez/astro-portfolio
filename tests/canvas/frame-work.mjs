// Main-thread work per frame, from a Chrome trace.
export const percentile = (values, p) => [...values].sort((a, b) => a - b)[Math.ceil(values.length * p) - 1];

/** Records while `act` runs. Returns milliseconds of work for each frame, and the gaps between frames. */
export async function frameWork({ send, on }, act) {
  const trace = [];
  on('Tracing.dataCollected', ({ value }) => trace.push(...value));
  const done = new Promise((resolve) => on('Tracing.tracingComplete', resolve));
  await send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'toplevel'] } });
  await act();
  await send('Tracing.end');
  await done;

  // The page's main thread is the one that runs animation frames most often.
  const frames = trace.filter((e) => e.name === 'FireAnimationFrame');
  const perThread = Map.groupBy(frames, (e) => `${e.pid}:${e.tid}`);
  const [thread, own] = [...perThread].sort((a, b) => b[1].length - a[1].length)[0];
  const starts = [...new Set(own.map((e) => e.ts))].sort((a, b) => a - b)
    .filter((ts, i, all) => i === 0 || ts - all[i - 1] > 4000); // several callbacks, one frame
  const tasks = trace.filter((e) => e.name === 'RunTask' && e.ph === 'X' && `${e.pid}:${e.tid}` === thread);
  // A frame's work: every task from just before its first callback until the next frame's.
  const work = starts.slice(1, -1).map((ts, i) => {
    const next = starts[i + 2];
    return tasks.filter((e) => e.ts + e.dur > ts && e.ts + e.dur <= next).reduce((sum, e) => sum + e.dur, 0) / 1000;
  });
  const gaps = starts.slice(1).map((ts, i) => (ts - starts[i]) / 1000);
  return { work, gaps, tasks: tasks.length };
}
