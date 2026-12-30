// Five levels: watch both switches, change the code until yours matches the goal.
// Parts: use, more, then one or more widths, as in `node page.mjs 1440 320`.
import assert from 'node:assert/strict';
import { withPage } from '../canvas/chrome.mjs';

await withPage(async ({ send, open: load, evaluate, errors, sleep }) => {
  const inPage = (fn, ...args) => evaluate(`(${fn})(...${JSON.stringify(args)})`);
  const parts = process.argv.slice(2);
  let failed = 0;
  const check = async (name, run) => {
    if (parts.length && !parts.includes(/^(\w+):/.exec(name)[1])) return;
    try { await run(); console.log('ok   ', name); } catch (error) { failed += 1; console.log('FAIL ', name, '\n     ', error.message); }
  };
  const click = async (selector, text) => { await inPage((selector, text) => [...document.querySelectorAll(selector)].find((el) => el.checkVisibility() && (!text || el.textContent === text)).click(), selector, text ?? null); await sleep(50); };
  const until = async (fn, what) => { for (let n = 0; n < 60; n++) { if (await inPage(fn)) return; await sleep(50); } throw new Error(`waited for ${what}: ${JSON.stringify(await read())}, focus on ${await inPage(() => document.activeElement.outerHTML.slice(0, 120))}`); };
  const press = async (key, code) => {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key, windowsVirtualKeyCode: code, ...(key === 'Enter' ? { text: '\r' } : {}) });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: code });
    await sleep(30);
  };
  const calm = (on) => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: on ? 'reduce' : 'no-preference' }] });
  const read = () => inPage(() => {
    const text = (selector) => [...document.querySelectorAll(selector)].filter((el) => el.checkVisibility()).map((el) => el.textContent.trim()).filter(Boolean);
    const x = (side) => { const el = document.querySelector(`[data-side='${side}'] .knob`); return Math.round(el.getBoundingClientRect().left - el.parentElement.getBoundingClientRect().left - 4); };
    return { title: text('[data-title]')[0], solid: text('.solid'), choices: text('.choice'), mark: text('mark')[0], saw: text('[data-saw]')[0], verdict: text('[data-verdict]')[0], code: [...document.querySelectorAll('[data-code] li')].map((el) => el.textContent).join('\n'), at: [x('goal'), x('yours')] };
  });
  const watch = async () => { await click('[data-play]'); await until(() => document.querySelector('[data-start], .choice') && [...document.querySelectorAll('[data-start], .choice')].some((el) => el.checkVisibility()), 'the next thing'); await until(() => document.querySelector('[data-saw]').textContent || document.querySelector('[data-start]').checkVisibility(), 'what you saw'); };
  const pick = async (value) => { await click('.choice', value); await until(() => document.querySelector('[data-verdict]').textContent, 'the answer'); };
  const RIGHT = ['200px', 'translate', '300ms', 'ease-out', 'none'];
  const WRONG = ['100px', 'color', '100ms', 'ease-in', 'translate 100ms'];
  const begin = async () => { await watch(); await click('[data-start]'); };
  await calm(false);

  await check('use: every level is watch, change, go on, with one solid button at most', async () => {
    await load(1280, 780);
    assert.deepEqual((await read()).solid, ['Play']);
    await watch();
    assert.deepEqual((await read()).solid, ['Start level 1']);
    await click('[data-start]');
    for (let i = 0; i < 5; i++) {
      let now = await read();
      assert.deepEqual([now.solid, now.choices, now.saw, now.verdict], [['Play both'], [], undefined, undefined], `level ${i + 1} starts with only watching`);
      assert.equal(await inPage(() => document.activeElement.hasAttribute('data-title')), true);
      await watch();
      now = await read();
      assert.deepEqual([now.solid, now.choices.length, now.verdict], [[], 3, undefined]);
      assert.ok(now.saw);
      await pick(WRONG[i]);
      now = await read();
      assert.match(now.verdict, /^Not yet\./);
      assert.deepEqual([now.solid, now.mark], [[], WRONG[i]]);
      await pick(RIGHT[i]);
      now = await read();
      assert.match(now.verdict, /^It matches\./);
      assert.deepEqual([now.solid.length, now.mark, now.at[0] === now.at[1]], [1, RIGHT[i], true]);
      await click('[data-next]');
    }
    const now = await read();
    assert.deepEqual([now.title, now.solid], ['You made it move well', ['Copy the code']]);
    assert.match(now.code, /translate 300ms ease-out/);
  });

  await check('use: your switch does what the code says, and the dots are where it was', async () => {
    await load(1280, 780);
    await begin();
    const style = (side) => inPage((side) => { const { transitionProperty, transitionDuration, transitionTimingFunction } = getComputedStyle(document.querySelector(`[data-side='${side}'] .knob`)); return [transitionProperty, transitionDuration, transitionTimingFunction].join(' '); }, side);
    await watch();
    assert.deepEqual((await read()).at, [200, 0]);
    await pick('100px');
    assert.deepEqual((await read()).at, [200, 100]);
    await pick('200px');
    await click('[data-next]');
    assert.deepEqual([await style('goal'), await style('yours')], ['translate 0.9s linear', 'opacity 0.9s linear']);
    await watch(); await pick('translate'); await click('[data-next]');
    assert.deepEqual([await style('goal'), await style('yours')], ['translate 0.3s linear', 'translate 0.9s linear']);
    await watch(); await pick('300ms'); await click('[data-next]');
    await watch();
    for (const ease of ['linear', 'ease-in', 'ease-out']) {
      await pick(ease);
      assert.equal(await style('yours'), `translate 0.3s ${ease}`);
      const apart = await inPage(() => {
        const lane = document.querySelector("[data-side='yours']"), knob = lane.querySelector('.knob');
        const dots = [...lane.querySelectorAll('.dot')].map((el) => [Number(el.dataset.ms), el.getBoundingClientRect()]).map(([ms, { left, width }]) => [ms, left + width / 2]);
        knob.style.transition = 'none'; lane.classList.remove('on'); knob.getBoundingClientRect(); knob.style.transition = ''; lane.classList.add('on');
        const [movement] = knob.getAnimations();
        const found = dots.slice(0, -1).map(([ms, x]) => { movement.pause(); movement.currentTime = ms; const { left, width } = knob.getBoundingClientRect(); return Math.abs(left + width / 2 - x); });
        movement.finish();
        return found;
      });
      assert.equal(apart.length, 6);
      assert.ok(Math.max(...apart) < 1, `${ease}: ${apart}`);
    }
    await click('[data-next]');
    assert.deepEqual([await style('goal'), (await style('yours')).split(' ').slice(0, 2).join(' ')], ['none 0s ease', 'translate 0.3s']);
  });

  await check('use: changing your mind while it plays never shows an old answer', async () => {
    await load(1280, 780);
    await begin(); await watch();
    await click('.choice', '200px'); await click('.choice', '100px');
    await sleep(900);
    assert.match((await read()).verdict, /^Not yet\. Yours stops halfway/);
    assert.deepEqual((await read()).solid, []);
    await click('[data-play]'); await click('[data-back]');
    await sleep(900);
    assert.deepEqual((await read()).solid, ['Play']);
  });

  await check('more: the finished code is there from the start, and your place is kept', async () => {
    await load(1280, 780);
    await click('[data-finished]');
    assert.deepEqual([(await read()).title, (await read()).solid], ['The finished code', ['Back to the start']]);
    await click('[data-return]');
    await begin(); await watch(); await pick('100px');
    await click('[data-finished]');
    assert.deepEqual((await read()).solid, ['Back to level 1']);
    await click('[data-return]');
    const now = await read();
    assert.deepEqual([now.title, now.mark], ['Move the knob to the other side', '100px']);
    assert.match(now.verdict, /^Not yet/);
  });

  await check('more: with less motion nothing slides, and the dots show the difference', async () => {
    await calm(true);
    await load(1280, 780);
    await begin();
    for (let i = 0; i < 5; i++) {
      await watch();
      const seen = await inPage(() => ['goal', 'yours'].map((side) => [...document.querySelectorAll(`[data-side='${side}'] .dot`)].filter((el) => el.checkVisibility()).length));
      if (i > 0 && i < 4) assert.ok(seen[0] > 2, `level ${i + 1}: ${seen}`);
      await click('.choice', RIGHT[i]);
      await sleep(380);
      // Level 5 pretends for everyone, so its goal is no movement at all.
      assert.equal(await inPage(() => [...document.querySelectorAll('.knob')].flatMap((el) => el.getAnimations()).length), 0, `level ${i + 1}`);
      await until(() => document.querySelector('[data-next]').checkVisibility(), 'the next level');
      await click('[data-next]');
    }
    await calm(false);
  });

  await check('more: it can all be done by keyboard', async () => {
    await load(1280, 780);
    const reach = async (selector, text) => { for (let n = 0; n < 40; n++) { if (await inPage((selector, text) => document.activeElement.matches(selector) && (!text || document.activeElement.textContent === text), selector, text ?? null)) { await press('Enter', 13); return; } await press('Tab', 9); } throw new Error(`can't reach ${selector} ${text ?? ''}`); };
    await reach('[data-play]'); await until(() => document.querySelector('[data-start]').checkVisibility(), 'start');
    await reach('[data-start]');
    for (const right of RIGHT) {
      await reach('[data-play]'); await until(() => document.querySelector('[data-saw]').textContent, 'watched');
      await reach('.choice', right); await until(() => document.querySelector('[data-next]').checkVisibility(), 'next');
      await reach('[data-next]');
    }
    assert.equal((await read()).title, 'You made it move well');
  });

  for (const [width, height, large] of [[1440, 780], [1920, 1000], [1280, 720], [1024, 768], [768, 1000], [390, 700], [320, 640], [390, 844, true]]) {
    await check(`${width}${large ? 'large' : ''}: nothing is cut, and the next thing to press is on screen`, async () => {
      await load(width, height, { touch: width < 700 });
      if (large) await evaluate(`document.documentElement.style.fontSize = '200%'`);
      const fits = async (what, selector) => {
        await sleep(350); // the scroll
        const cut = await inPage(() => [...document.querySelectorAll('.motion *:not(svg *, .sr-only)')].filter((el) => el.checkVisibility() && el.clientWidth > 1 && el.scrollWidth > el.clientWidth + 1).map((el) => el.className || el.tagName).concat(document.documentElement.scrollWidth > innerWidth ? 'page' : []));
        assert.deepEqual(cut, [], what);
        if (large) return;
        const at = await inPage((selector) => [...document.querySelectorAll(selector)].filter((el) => el.checkVisibility()).map((el) => { const { top, bottom } = el.getBoundingClientRect(); return [Math.round(top), Math.round(bottom)]; }), selector);
        assert.ok(at.length && at.every(([top, bottom]) => top >= 0 && bottom <= height), `${what}: ${selector} at ${JSON.stringify(at)}`);
      };
      await fits('start', '[data-play]');
      await begin();
      for (let i = 0; i < 5; i++) {
        await fits(`level ${i + 1}`, '[data-play]');
        await watch();
        await fits(`level ${i + 1}, watched`, '.choice');
        // Both switches are on screen when they move, so you see what a value does.
        await click('.choice', RIGHT[i]);
        await fits(`level ${i + 1}, moving`, '.track');
        await until(() => document.querySelector('[data-verdict]').textContent, 'the answer');
        await fits(`level ${i + 1}, matched`, '[data-next]');
        await click('[data-next]');
      }
      await fits('end', '[data-title]');
    });
  }

  assert.deepEqual(errors, []);
  if (failed) throw new Error(`${failed} failed`);
  console.log('all passed');
}, { path: '/experiments/motion', ready: '[data-motion][data-ready]' });
