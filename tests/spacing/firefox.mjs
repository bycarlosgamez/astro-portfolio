// The trace cases in Firefox, over WebDriver BiDi. Run after `npm run build`: node tests/spacing/firefox.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cases, expected, traceCase } from './trace-cases.mjs';

const FIREFOX = process.env.FIREFOX_PATH ?? '/Applications/Firefox Developer Edition.app/Contents/MacOS/firefox';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (fn, what) => {
  for (let i = 0; i < 400; i++) {
    try {
      const value = await fn();
      if (value) return value;
    } catch {}
    await sleep(50);
  }
  throw new Error(`Timed out waiting for ${what}`);
};

const [webPort, debugPort] = [5000, 9950].map((base) => base + Math.floor(Math.random() * 400));
const profile = await mkdtemp(join(tmpdir(), 'spacing-check-'));
// Keep test visits out of the site's analytics.
await writeFile(join(profile, 'user.js'), 'user_pref("network.dns.localDomains", "cloud.umami.is,api-gateway.umami.dev");\n');
const server = spawn('node_modules/.bin/astro', ['preview', '--port', String(webPort)], { stdio: 'ignore' });
const firefox = spawn(FIREFOX, ['--headless', '--no-remote', '--profile', profile, '--remote-debugging-port', String(debugPort), 'about:blank'], { stdio: 'ignore' });

let failed = 0;
try {
  const socket = await until(() => new Promise((resolve, reject) => {
    const s = new WebSocket(`ws://127.0.0.1:${debugPort}/session`);
    s.onopen = () => resolve(s);
    s.onerror = reject;
  }), 'Firefox');
  const waiting = new Map();
  let id = 0;
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    waiting.get(m.id)?.(m);
    waiting.delete(m.id);
  };
  const send = async (method, params) => {
    const reply = await Promise.race([
      new Promise((resolve) => {
        waiting.set(++id, resolve);
        socket.send(JSON.stringify({ id, method, params }));
      }),
      sleep(20_000).then(() => { throw new Error(`No reply to ${method}`); }),
    ]);
    if (reply.type === 'error') throw new Error(`${reply.error}: ${reply.message}`);
    return reply.result;
  };
  await send('session.new', { capabilities: {} });
  const { contexts: [{ context }] } = await send('browsingContext.getTree', {});
  await until(async () => (await fetch(`http://localhost:${webPort}/`)).ok, 'the preview server');
  await send('browsingContext.navigate', { context, url: `http://localhost:${webPort}/experiments/spacing#test`, wait: 'complete' });
  const evaluate = async (expression) => {
    const r = await send('script.evaluate', { expression: `(async () => JSON.stringify(await (${expression})))()`, target: { context }, awaitPromise: true });
    if (r.type === 'exception') throw new Error(r.exceptionDetails.text);
    return r.result.value && JSON.parse(r.result.value);
  };
  await until(() => evaluate(`!!document.querySelector('[data-spacing-ready]')`), 'the page to be ready');

  for (const c of cases) {
    try {
      const result = await evaluate(`(${traceCase})(${JSON.stringify(c)})`);
      if (c.firefox && result.found?.kind !== c.firefox) throw new Error(`Firefox no longer has this limit: expect the normal result, and update the spec.\n${JSON.stringify(result)}`);
      assert.deepEqual(result, JSON.parse(JSON.stringify(expected(c, c.firefox === 'untraced'))));
      console.log(`ok    firefox: ${c.name}${c.firefox ? ` (known limit: ${c.firefox})` : ''}`);
    } catch (error) {
      failed++;
      console.log(`FAIL  firefox: ${c.name}\n      ${error.message.split('\n').slice(0, 14).join('\n      ')}`);
    }
  }
} catch (error) {
  failed++;
  console.log(`FAIL  ${error.message}`);
} finally {
  server.kill();
  const closed = new Promise((resolve) => firefox.once('exit', resolve));
  firefox.kill();
  await Promise.race([closed, sleep(3000)]);
  if (firefox.exitCode === null && firefox.signalCode === null) {
    firefox.kill('SIGKILL'); // a busy computer can leave it running
    await closed;
  }
  await rm(profile, { recursive: true, force: true, maxRetries: 5 }).catch(() => {});
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
