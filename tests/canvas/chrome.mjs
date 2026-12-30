// Starts `astro preview` and a headless Chrome with a throwaway profile, and drives it over its debugging protocol.
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME =
  process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function until(fn, what) {
  for (let i = 0; i < 800; i++) {
    try {
      const value = await fn();
      if (value) return value;
    } catch {}
    await sleep(25);
  }
  throw new Error(`Timed out waiting for ${what}`);
}

export async function withPage(run, { limitMs = 60_000, path = '/experiments/canvas#test', ready = '[data-canvas-ready]' } = {}) {
  const [webPort, debugPort] = [4500, 9500].map((base) => base + Math.floor(Math.random() * 400));
  const profile = await mkdtemp(join(tmpdir(), 'canvas-check-'));
  const server = spawn('node_modules/.bin/astro', ['preview', '--port', String(webPort)], { stdio: 'ignore' });
  const chrome = spawn(
    CHROME,
    ['--headless=new', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'],
    { stdio: 'ignore' },
  );
  let timer;
  try {
    const url = `http://localhost:${webPort}${path}`;
    const [target] = await Promise.all([
      until(async () => (await (await fetch(`http://127.0.0.1:${debugPort}/json`)).json()).find((t) => t.type === 'page'), 'Chrome'),
      until(async () => (await fetch(`http://localhost:${webPort}/`)).ok, 'the preview server'),
    ]);
    const socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve) => (socket.onopen = resolve));
    let id = 0;
    const waiting = new Map();
    const errors = [];
    const events = new Map();
    socket.onmessage = ({ data }) => {
      const m = JSON.parse(data);
      if (m.id) {
        const { resolve, reject } = waiting.get(m.id);
        waiting.delete(m.id);
        if (m.error) reject(new Error(m.error.message));
        else resolve(m.result);
        return;
      }
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description);
      if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(`${m.params.entry.text} ${m.params.entry.url ?? ''}`);
      events.get(m.method)?.(m.params);
    };
    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        waiting.set(++id, { resolve, reject, method, params });
        socket.send(JSON.stringify({ id, method, params }));
      });
    const evaluate = async (expression) => {
      const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    };
    await Promise.all(['Page', 'Runtime', 'Log', 'Network'].map((domain) => send(`${domain}.enable`)));
    // Keep test visits out of the site's analytics.
    await send('Network.setBlockedURLs', { urls: ['*umami*'] });
    const open = async (width = 1440, height = 900, { touch = false } = {}) => {
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: touch });
      await send('Emulation.setTouchEmulationEnabled', { enabled: touch });
      await send('Page.navigate', { url: 'about:blank' });
      await send('Page.navigate', { url });
      await until(() => evaluate(`!!document.querySelector('${ready}')`), 'the page to be ready');
      await evaluate(`new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`);
    };
    const limit = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`Gave up after ${limitMs / 1000}s, waiting for ${[...waiting.values()].map((w) => `${w.method} ${JSON.stringify(w.params).slice(0, 120)}`).join('; ') || 'nothing'}`)), limitMs);
    });
    return await Promise.race([
      run({ send, evaluate, open, errors, sleep, on: (name, fn) => events.set(name, fn) }),
      limit,
    ]);
  } finally {
    clearTimeout(timer);
    server.kill();
    const closed = new Promise((resolve) => chrome.once('exit', resolve));
    chrome.kill();
    await Promise.race([closed, sleep(3000)]);
    if (chrome.exitCode === null && chrome.signalCode === null) {
      chrome.kill('SIGKILL'); // a busy computer can leave it running
      await closed;
    }
    await rm(profile, { recursive: true, force: true, maxRetries: 5 }).catch(() => {});
  }
}
