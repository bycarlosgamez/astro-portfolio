// Five levels: watch both switches, change the code until yours matches the goal.
// Parts: use, side, write, place, calm, more, then one or more widths, as in `node page.mjs 1440 320`.
import assert from 'node:assert/strict';
import { withPage } from '../canvas/chrome.mjs';

await withPage(async ({ send, open: visit, evaluate, errors, sleep }) => {
  const inPage = (fn, ...args) => evaluate(`(${fn})(...${JSON.stringify(args)})`);
  // Your place is kept for the visit, so every check starts a new one.
  const load = async (...how) => { await evaluate('try { Storage.prototype.setItem = () => {}; sessionStorage.clear(); } catch {}'); await visit(...how); };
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
    return { title: text('[data-title]')[0], solid: text('.solid'), box: [...document.querySelectorAll('[data-code] input')].filter((el) => el.checkVisibility()).map((el) => el.value)[0], saw: text('[data-saw]')[0], verdict: text('[data-verdict]')[0], code: [...document.querySelectorAll('[data-code] li')].map((el) => el.textContent).join('\n'), at: [x('goal'), x('yours')] };
  });
  const watch = async () => { await click('[data-play]'); await until(() => [...document.querySelectorAll('[data-start], [data-try]')].some((el) => el.checkVisibility()), 'the next thing'); await until(() => document.querySelector('[data-saw]').textContent || document.querySelector('[data-start]').checkVisibility(), 'what you saw'); };
  const type = (value) => inPage((value) => { const input = document.querySelector('[data-code] input'); input.value = value; input.dispatchEvent(new Event('input')); }, value);
  const tryIt = async (value) => { await type(value); await click('[data-try]'); };
  const pick = async (value) => { await tryIt(value); await until(() => document.querySelector('[data-verdict]').textContent, 'the answer'); };
  const RIGHT = ['200px', 'translate', '300ms', 'ease-out', 'none'];
  const WRONG = ['100px', 'color', '100ms', 'ease-in', '100ms'];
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
      assert.deepEqual([now.solid, now.box, now.saw, now.verdict], [['Play both'], undefined, undefined, undefined], `level ${i + 1} starts with only watching`);
      assert.equal(await inPage(() => document.activeElement.hasAttribute('data-title')), true);
      await watch();
      now = await read();
      assert.deepEqual([now.solid, Boolean(now.box), now.verdict], [['Try it'], true, undefined]);
      assert.ok(now.saw);
      await pick(WRONG[i]);
      now = await read();
      assert.match(now.verdict, /^Not yet\./);
      assert.deepEqual([now.solid, now.box], [['Try it'], WRONG[i]]);
      await pick(RIGHT[i]);
      now = await read();
      assert.match(now.verdict, /^It matches\./);
      assert.deepEqual([now.solid.length, now.box, now.at[0] === now.at[1]], [1, RIGHT[i], true]);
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
    assert.deepEqual([await style('goal'), await style('yours')], ['none 0s ease', 'all 0.3s ease']);
  });

  await check('side: the right side only shows the switches', async () => {
    await load(1280, 780);
    const onlySwitches = async (when) => {
      const found = await inPage(() => {
        const stage = document.querySelector('.stage');
        const work = document.querySelector('.work');
        if (!stage || !work) return 'no .stage or .work';
        return {
          extra: [...stage.querySelectorAll('button, a, input, p:not(.sr-only), h3')].filter((el) => el.checkVisibility()).length,
          right: stage.getBoundingClientRect().left >= work.getBoundingClientRect().right - 1,
        };
      });
      assert.deepEqual(found, { extra: 0, right: true }, when);
    };
    await onlySwitches('start');
    await begin();
    for (let i = 0; i < 5; i++) {
      await onlySwitches(`level ${i + 1}`);
      await watch();
      await onlySwitches(`level ${i + 1}, watched`);
      await pick(RIGHT[i]);
      await click('[data-next]');
    }
    await onlySwitches('end');
  });

  await check('write: a long value stays in its column', async () => {
    await load(1280, 780);
    await begin(); await watch();
    await tryIt('a'.repeat(60));
    const [input, column] = await inPage(() => ['[data-code] input', '.work'].map((selector) => document.querySelector(selector)?.getBoundingClientRect().right));
    assert.ok(input <= column, `the box ends at ${input}, its column at ${column}`);
  });

  await check('write: on a phone, a wrong try comes back to the answer', async () => {
    await load(390, 700, { touch: true });
    await begin(); await watch(); await pick('100px');
    await sleep(900); // the page scrolls smoothly
    const { top, bottom } = await inPage(() => { const { top, bottom } = document.querySelector('[data-verdict]').getBoundingClientRect(); return { top, bottom }; });
    assert.ok(top >= 0 && bottom <= 700, `the answer is at ${top} to ${bottom}`);
  });

  await check('write: why a value can not be read is on screen, and stays in its column', async () => {
    for (const [width, height] of [[1280, 600], [390, 700]]) {
      await load(width, height, { touch: width < 700 });
      await begin(); await watch(); await sleep(600);
      for (const written of ['200', '1'.repeat(60)]) {
        await tryIt(written);
        await sleep(900); // the page scrolls smoothly
        const { top, bottom, right, column, page } = await inPage(() => {
          const range = document.createRange();
          range.selectNodeContents(document.querySelector('[data-verdict]'));
          const { top, bottom, right } = range.getBoundingClientRect();
          return { top, bottom, right, column: document.querySelector('.work').getBoundingClientRect().right, page: document.documentElement.scrollWidth };
        });
        assert.ok(top >= 0 && bottom <= height, `${width}: ${written.slice(0, 5)} is explained at ${top} to ${bottom}`);
        assert.ok(right <= column && page <= width, `${width}: the sentence ends at ${right}, its column at ${column}`);
      }
    }
  });

  await check('write: the second step is one short line, also on a small phone', async () => {
    for (const width of [1280, 320]) {
      await load(width, 700, { touch: width < 700 });
      await begin(); await watch();
      const { words, lines } = await inPage(() => { const el = document.querySelector('[data-step]'); return { words: el.textContent, lines: el.getClientRects().length && Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)) }; });
      assert.deepEqual([words, lines], ['Make yours match the goal', 1], `${width}`);
    }
  });

  await check('write: Try it stays in its place when it matches', async () => {
    await load(1280, 780);
    await begin(); await watch();
    const row = () => inPage(() => [...document.querySelectorAll('[data-answers] button')].filter((el) => el.checkVisibility()).map((el) => el.textContent));
    assert.deepEqual(await row(), ['Try it', 'Play both again']);
    await pick('200px');
    assert.deepEqual(await row(), ['Try it', 'Play both again', 'Go to level 2']);
  });

  await check('write: Play stays where it was, so a second press never opens a level', async () => {
    for (const [width, height] of [[1280, 780], [320, 640]]) {
      await load(width, height, { touch: width < 700 });
      const where = () => inPage(() => { const [a, b] = ['[data-play]', '[data-answers]'].map((one) => document.querySelector(one).getBoundingClientRect()); return [a.left - b.left, a.top - b.top].map(Math.round); });
      const start = await where();
      await watch();
      assert.deepEqual(await where(), start, `${width}: the start page`);
      await click('[data-start]'); await watch();
      const level = await where();
      await pick('200px');
      assert.deepEqual(await where(), level, `${width}: level 1`);
    }
  });

  await check('place: on the last page, Play is above the code', async () => {
    for (const [width, height] of [[1280, 720], [390, 700]]) {
      await load(width, height, { touch: width < 700 });
      await click('[data-finished]');
      const { play, slow, code } = await inPage(() => Object.fromEntries([['play', '[data-play]'], ['slow', '[data-slow]'], ['code', '[data-code]']].map(([name, one]) => [name, document.querySelector(one).getBoundingClientRect()]).map(([name, { top, bottom }]) => [name, { top, bottom }])));
      assert.ok(play.bottom <= code.top && slow.bottom <= code.top, `${width}: Play ends at ${play.bottom}, the code starts at ${code.top}`);
      await click('[data-return]');
      assert.equal(await inPage(() => Boolean(document.querySelector('[data-answers] [data-play]'))), true, 'and it goes back');
    }
  });

  await check('place: what you typed is still there after the finished code, and after a reload', async () => {
    await load(1280, 780);
    await begin(); await watch(); await pick('100px');
    await type('15');
    await click('[data-finished]'); await click('[data-return]');
    assert.equal((await read()).box, '15');
    await visit(1280, 780);
    let now = await read();
    assert.deepEqual([now.title, now.box, now.at], ['Move the knob to the other side', '15', [200, 100]]);
    assert.match(now.verdict, /^Not yet/);
    await click('[data-try]');
    await visit(1280, 780);
    now = await read();
    assert.match(now.verdict, /^Check the box\. Add px/);
    assert.equal(await inPage(() => document.querySelector('[data-code] input').getAttribute('aria-invalid')), 'true');
    // Looking at the finished code isn't your place.
    await click('[data-finished]');
    await visit(1280, 780);
    assert.equal((await read()).box, '15');
    // A place that can't be read is a new start.
    await inPage(() => { for (const key of Object.keys(sessionStorage)) sessionStorage.setItem(key, '{"at":2,"watched":true,"pick":"x}*{color:red"}'); });
    await visit(1280, 780);
    assert.doesNotMatch(await inPage(() => [...document.querySelectorAll('head style')].map((el) => el.textContent).join()), /color:\s*red/);
  });

  await check('place: Start again can be undone', async () => {
    await load(1280, 780);
    await begin(); await watch(); await pick('200px'); await click('[data-next]'); await watch(); await pick('color');
    const before = await read();
    await click('[data-again]');
    assert.deepEqual((await read()).solid, ['Play']);
    await click('[data-undo]');
    assert.deepEqual(await read(), before);
    await click('[data-again]'); await begin();
    assert.equal(await inPage(() => document.querySelector('[data-undo]').checkVisibility()), false, 'once you start, it goes');
  });

  await check('place: the end leads to the other experiment, the finished code does not', async () => {
    await load(1280, 780);
    const onward = () => inPage(() => { const el = document.querySelector('[data-onward]'); return el.checkVisibility() && [el.querySelector('a').textContent, el.querySelector('a').getAttribute('href')]; });
    await click('[data-finished]');
    assert.equal(await onward(), false);
    await click('[data-return]'); await begin();
    for (const right of RIGHT) { await watch(); await pick(right); await click('[data-next]'); }
    const [title, href] = await onward();
    assert.equal(title, 'Build a folder an AI can follow');
    assert.equal(await evaluate(`fetch('${href}').then((r) => r.ok)`), true);
  });

  await check('more: after watching, the next Tab reaches the box', async () => {
    await load(1280, 780);
    const has = (selector) => inPage((selector) => document.activeElement.matches(selector), selector);
    await inPage(() => document.querySelector('[data-play]').focus());
    await press('Enter', 13); await until(() => document.querySelector('[data-start]').checkVisibility(), 'start');
    assert.equal(await has('[data-start]'), true, 'the start page goes on to Start level 1');
    await press('Enter', 13);
    await inPage(() => document.querySelector('[data-play]').focus());
    await press('Enter', 13); await until(() => document.querySelector('[data-saw]').textContent, 'watched');
    await press('Tab', 9);
    assert.equal(await has('[data-code] input'), true, 'the box');
  });

  await check('more: the places that speak are there before they have something to say', async () => {
    await load(1280, 780);
    assert.deepEqual(await inPage(() => ['[data-saw]', '[data-verdict]'].map((selector) => getComputedStyle(document.querySelector(selector)).display !== 'none')), [true, true]);
  });

  await check('write: what the browser would not understand is explained, and nothing plays', async () => {
    await load(1280, 780);
    await begin(); await watch();
    for (const [written, says] of [['200', /^Check the box\. Add px/], ['', /empty/], ['banana', /needs a number/]]) {
      await tryIt(written);
      const now = await read();
      assert.match(now.verdict, says);
      assert.deepEqual([now.solid, now.at], [['Try it'], [200, 0]]);
      assert.equal(await inPage(() => document.activeElement.getAttribute('aria-invalid')), 'true');
    }
    await pick('900px');
    assert.match((await read()).verdict, /too far/);
    assert.equal(await inPage(() => document.documentElement.scrollWidth <= innerWidth), true);
    await click('[data-answer]');
    await until(() => document.querySelector('[data-next]').checkVisibility(), 'the answer');
    assert.equal((await read()).box, '200px');
  });

  await check('write: the numbers can be read from the goal, and the answer waits for two tries', async () => {
    await load(1280, 780);
    await begin(); await watch();
    // How many lines the goal reached, measured on screen.
    const count = (kind) => inPage((kind) => {
      const lane = document.querySelector("[data-side='goal']");
      const middle = (el) => { const { left, width } = el.getBoundingClientRect(); return left + width / 2; };
      const at = kind === 'ruler' ? middle(lane.querySelector('.knob')) : lane.querySelector('.bar').getBoundingClientRect().right;
      return [...lane.querySelectorAll('.line')].findIndex((el) => Math.abs(middle(el) - at) < 2);
    }, kind);
    assert.equal(await count('ruler'), 4);
    assert.match(await inPage(() => document.querySelector('[data-measured]').textContent), /4 steps/);
    const answer = () => inPage(() => document.querySelector('[data-answer]').checkVisibility());
    await pick('50px');
    assert.equal(await answer(), false);
    await pick('100px');
    assert.equal(await answer(), true);
    await pick('200px'); await click('[data-next]');
    await watch(); await pick('translate'); await click('[data-next]');
    await watch();
    assert.equal(await count('time'), 3);
  });

  await check('use: changing your mind while it plays never shows an old answer', async () => {
    await load(1280, 780);
    await begin(); await watch();
    await tryIt('200px'); await tryIt('100px');
    await until(() => document.querySelector('[data-verdict]').textContent, 'the answer');
    assert.match((await read()).verdict, /too early/);
    await sleep(1800); // longer than any play, so an old one would have shown up
    assert.match((await read()).verdict, /^Not yet\. Yours stops too early/);
    assert.deepEqual((await read()).solid, ['Try it']);
    await click('[data-play]'); await click('[data-back]');
    await sleep(1800);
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
    assert.deepEqual([now.title, now.box], ['Move the knob to the other side', '100px']);
    assert.match(now.verdict, /^Not yet/);
  });

  await check('calm: with less motion nothing slides, and the dots show the difference', async () => {
    await calm(true);
    await load(1280, 780);
    await begin();
    for (let i = 0; i < 5; i++) {
      await watch();
      const seen = await inPage(() => ['goal', 'yours'].map((side) => [...document.querySelectorAll(`[data-side='${side}'] .dot`)].filter((el) => el.checkVisibility()).length));
      if (i === 1 || i === 3) assert.ok(seen[0] > 2, `level ${i + 1}: ${seen}`);
      if (i === 2) assert.deepEqual(await inPage(() => [...document.querySelectorAll('.bar')].map((el) => el.style.getPropertyValue('--part'))), ['0.3', '0.9']);
      await tryIt(RIGHT[i]);
      await sleep(380);
      // Level 5 pretends for everyone, so its goal is no movement at all.
      assert.equal(await inPage(() => [...document.querySelectorAll('.knob')].flatMap((el) => el.getAnimations()).length), 0, `level ${i + 1}`);
      await until(() => document.querySelector('[data-next]').checkVisibility(), 'the next level');
      await click('[data-next]');
    }
    await calm(false);
  });

  await check('calm: with less motion, the last level still shows its lesson', async () => {
    await calm(true);
    await load(1280, 780);
    await begin();
    for (let i = 0; i < 4; i++) { await watch(); assert.equal(await inPage(() => document.querySelector('[data-slow]').checkVisibility()), false); await pick(RIGHT[i]); await click('[data-next]'); }
    await watch();
    const dots = () => inPage(() => ['goal', 'yours'].map((side) => [...document.querySelectorAll(`[data-side='${side}'] .dot[data-seen]`)].filter((el) => el.checkVisibility()).length));
    assert.deepEqual(await dots(), [2, 7]);
    assert.match((await read()).saw, /would still slide/);
    await pick('100ms');
    assert.match((await read()).verdict, /would still slide/);
    await pick('none');
    assert.deepEqual(await dots(), [2, 2]);
    await calm(false);
  });

  await check('more: the copied page works by itself', async () => {
    await load(1280, 780);
    await inPage(() => { window.copied = ''; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text) => { window.copied = text; } } }); });
    await click('[data-finished]'); await click('[data-copy]');
    const result = await evaluate(`(async () => {
      const frame = document.body.appendChild(Object.assign(document.createElement('iframe'), { srcdoc: window.copied, width: 600, height: 300 }));
      await new Promise((done) => { frame.onload = done; });
      const page = frame.contentDocument, button = page.querySelector('button'), knob = page.querySelector('.knob');
      const gap = () => { const [b, k] = [button, knob].map((el) => el.getBoundingClientRect()); return [k.left - b.left, b.right - k.right].map(Math.round); };
      const before = gap(); button.click(); const slides = knob.getAnimations().length; knob.getAnimations().forEach((one) => one.finish());
      const found = { before, slides, after: gap(), says: button.getAttribute('aria-checked') };
      frame.remove();
      return found;
    })()`);
    assert.deepEqual(result, { before: [4, 204], slides: 1, after: [204, 4], says: 'true' });
  });

  await check('write: real CSS that changes nothing here is not called unknown', async () => {
    await load(1280, 780);
    await begin(); await watch(); await pick('200px'); await click('[data-next]'); await watch();
    for (const [written, says] of [['transform', /real CSS/], ['left', /real CSS/], ['transalte', /doesn’t know/]]) { await tryIt(written); assert.match((await read()).verdict, says, written); }
    await pick('all');
    assert.match((await read()).verdict, /^It matches\./);
  });

  await check('more: it can all be done by keyboard', async () => {
    await load(1280, 780);
    const reach = async (selector, text, enter = true) => { for (let n = 0; n < 40; n++) { if (await inPage((selector, text) => document.activeElement.matches(selector) && (!text || document.activeElement.textContent === text), selector, text ?? null)) { if (enter) await press('Enter', 13); return; } await press('Tab', 9); } throw new Error(`can't reach ${selector} ${text ?? ''}`); };
    await reach('[data-play]'); await until(() => document.querySelector('[data-start]').checkVisibility(), 'start');
    await reach('[data-start]');
    for (const right of RIGHT) {
      await reach('[data-play]'); await until(() => document.querySelector('[data-saw]').textContent, 'watched');
      await reach('[data-code] input', null, false); await send('Input.insertText', { text: right }); await press('Enter', 13); await until(() => document.querySelector('[data-next]').checkVisibility(), 'next');
      await reach('[data-next]');
    }
    assert.equal((await read()).title, 'You made it move well');
  });

  await check('more: focus goes down the left column', async () => {
    await load(1280, 780);
    await begin(); await watch(); await pick('50px'); await pick('100px');
    const tops = await inPage(() => [...document.querySelectorAll('.work :is(button, input)')].filter((el) => el.checkVisibility()).map((el) => el.getBoundingClientRect().top));
    assert.ok(tops.length >= 6, `found ${tops.length}`);
    tops.forEach((top, i) => assert.ok(!i || top >= tops[i - 1] - 8, `${tops}`));
  });

  for (const [width, height, kind = ''] of [[1440, 780], [1920, 1000], [1280, 720], [1280, 600, 'short'], [1024, 768], [768, 1000], [390, 700], [320, 640], [390, 844, 'large'], [1440, 900, 'large']]) {
    const large = kind === 'large';
    await check(`${width}${kind}: nothing is cut, and the next thing to press is on screen`, async () => {
      await load(width, height, { touch: width < 700 });
      if (large) await evaluate(`document.documentElement.style.fontSize = '200%'`);
      const fits = async (what, selector) => {
        for (let last = -1, n = 0; n < 30; n++) { const y = await inPage(() => scrollY); if (y === last) break; last = y; await sleep(120); }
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
        await fits(`level ${i + 1}, watched`, '[data-code] input, [data-try]');
        // Both switches are on screen when they move, so you see what a value does.
        // In two columns, the switches are there while you write.
        if (width >= 1024) await fits(`level ${i + 1}, writing`, ".track, [data-side='goal'] .gauge, [data-code] input, [data-try]");
        await tryIt(RIGHT[i]);
        const seen = await evaluate(`new Promise((done) => { const look = () => { const lanes = [...document.querySelectorAll('.lane')]; if (!lanes.every((el) => el.classList.contains('on'))) return setTimeout(look, 10); done(lanes.map((el) => { const { top, bottom } = el.querySelector('.track').getBoundingClientRect(); return [Math.round(top), Math.round(bottom)]; })); }; look(); })`);
        if (!large) assert.ok(seen.every(([top, bottom]) => top >= 0 && bottom <= height), `level ${i + 1}, moving: the switches at ${JSON.stringify(seen)}`);
        await until(() => document.querySelector('[data-verdict]').textContent, 'the answer');
        await fits(`level ${i + 1}, matched`, '[data-next], [data-verdict]');
        await click('[data-next]');
      }
      await fits('end', '[data-title]');
    });
  }

  assert.deepEqual(errors, []);
  if (failed) throw new Error(`${failed} failed`);
  console.log('all passed');
}, { path: '/experiments/how-motion-works-in-css', ready: '[data-motion][data-ready]' });
