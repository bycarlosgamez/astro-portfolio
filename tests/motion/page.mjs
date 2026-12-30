// Making a menu move: every action, the words, the real movement, less motion, and whether all of it fits.
// Parts: use, then one or more widths, as in `node page.mjs 1440 320`.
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
  const click = async (selector) => { await inPage((selector) => [...document.querySelectorAll(selector)].find((el) => el.checkVisibility()).click(), selector); await sleep(60); };
  const press = async (key, code) => {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key, windowsVirtualKeyCode: code, ...(key === 'Enter' ? { text: '\r' } : {}) });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: code });
    await sleep(60);
  };
  const read = () => inPage(() => {
    const text = (selector) => [...document.querySelectorAll(selector)].filter((el) => el.checkVisibility()).map((el) => el.textContent.trim());
    return {
      title: text('[data-title]')[0], solid: text('.solid'), code: [...document.querySelectorAll('[data-code] li')].map((el) => el.textContent).join('\n'),
      frames: document.querySelectorAll('.frame[data-seen]').length, drawn: document.querySelector('[data-motion]').hasAttribute('data-drawn'),
      lit: document.querySelector('[data-motion]').dataset.lit, means: text('[data-means]')[0], choices: text('.choice'), open: document.querySelector('[data-menu]').classList.contains('open'),
    };
  });
  const WAY = ['[data-play]', '[data-next]', '[data-change]', '[data-play]', '[data-next]', '[data-change]', '[data-play]', '[data-next]', '[data-change]'];
  const doIt = async (one) => { await click(one); if (one === '[data-play]') await sleep(420); };
  const calm = (on) => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: on ? 'reduce' : 'no-preference' }] });
  await calm(false);

  await check('use: one solid button at a time, from a jump to the whole movement', async () => {
    await load(1280, 780);
    const seen = [];
    for (const one of WAY) {
      const before = await read();
      assert.equal(before.solid.length, 1, `before ${one}: ${before.solid}`);
      await doIt(one);
      const now = await read();
      assert.equal(await inPage(() => document.activeElement.hasAttribute('data-title')), true, `focus after ${one}`);
      seen.push([now.title, now.frames, now.lit]);
    }
    assert.deepEqual(seen, [['It jumps', 2, ''], ['Give it time', 2, ''], ['Open it again', 2, ''], ['The browser drew the rest', 7, 'time'], ['Change the speed on the way', 7, ''], ['Open it again', 2, ''], ['Same time, different feeling', 7, 'ease'], ['Let people turn it off', 7, ''], ['A movement you can explain', 7, 'less']]);
    assert.deepEqual((await read()).solid, ['Copy the code']);
    await click('[data-back]');
    assert.deepEqual((await read()).solid, ['Add these lines']);
  });

  await check('use: the menu is moved by the code on the page, and by nothing else', async () => {
    await load(1280, 780);
    const style = () => inPage(() => { const { opacity, translate, transitionProperty, transitionDuration, transitionTimingFunction } = getComputedStyle(document.querySelector('[data-menu]')); return [opacity, translate, transitionProperty, transitionDuration, transitionTimingFunction]; });
    assert.deepEqual((await style()).slice(0, 2), ['0', '0px -16px']);
    await doIt('[data-play]');
    assert.deepEqual((await style()).slice(0, 1), ['1']);
    for (const one of WAY.slice(1, 7)) await doIt(one);
    assert.deepEqual((await style()).slice(2), ['opacity, translate', '0.24s, 0.24s', 'ease-out, ease-out']);
    // The drawing is where the real menu is at those moments.
    for (const ease of ['ease-out', 'ease-in', 'linear']) {
      await inPage((ease) => [...document.querySelectorAll('.choice')].find((el) => el.textContent === ease).click(), ease);
      await sleep(400);
      const apart = await inPage(() => {
        const menu = document.querySelector('[data-menu]');
        const places = [...document.querySelectorAll('.frame')].map((el) => [Number(el.dataset.ms), Number(el.style.getPropertyValue('--y'))]);
        menu.style.transition = 'none'; menu.classList.remove('open'); menu.getBoundingClientRect(); menu.style.transition = ''; menu.classList.add('open');
        const all = menu.getAnimations();
        return places.slice(0, -1).map(([ms, y]) => { for (const one of all) { one.pause(); one.currentTime = ms; } return Math.abs(Number(getComputedStyle(menu).opacity) - y); });
      });
      assert.equal(apart.length, 6);
      assert.ok(Math.max(...apart) < 0.01, `${ease}: ${apart}`);
    }
  });

  await check('use: a word lights up its part, says what it does, and offers other values', async () => {
    await load(1280, 780);
    await click("[data-word='distance']");
    let now = await read();
    assert.equal(now.lit, 'distance');
    assert.match(now.means, /16 pixels higher/);
    await click("[data-word='distance']");
    assert.equal((await read()).lit, '');
    for (const one of WAY.slice(0, 4)) await doIt(one);
    assert.deepEqual((await read()).choices, ['120ms', '240ms', '480ms']);
    for (const [time, frames] of [['480ms', 13], ['120ms', 4]]) {
      await inPage((time) => [...document.querySelectorAll('.choice')].find((el) => el.textContent === time).click(), time);
      await sleep(700);
      now = await read();
      assert.deepEqual([now.frames, now.code.split(time).length - 1, await inPage(() => document.activeElement.textContent)], [frames, 2, time]);
    }
    // The other speeds wait for their own step.
    await click("[data-word='ease']");
    assert.deepEqual((await read()).choices, []);
  });

  await check('use: slowly is the same movement, eight times slower, and the drawing follows it', async () => {
    await load(1280, 780);
    for (const one of WAY.slice(0, 4)) await doIt(one);
    await click('[data-slow]');
    await sleep(900);
    const half = await read();
    assert.ok(half.frames > 2 && half.frames < 7 && !half.drawn, `${half.frames} seen halfway`);
    await sleep(1500);
    assert.deepEqual([(await read()).frames, (await read()).drawn], [7, true]);
  });

  await check('use: the finished code is there from the start, and your place is kept', async () => {
    await load(1280, 780);
    await click('[data-finished]');
    const now = await read();
    assert.deepEqual([now.title, now.solid, now.lit, now.frames], ['The finished code', ['Make it step by step'], 'ease', 7]);
    assert.match(now.code, /prefers-reduced-motion/);
    await click('[data-return]');
    assert.deepEqual([(await read()).title, (await read()).solid], ['Open a menu', ['Open it']]);
    for (const one of WAY.slice(0, 3)) await doIt(one);
    const before = await read();
    await click('[data-finished]');
    await click('[data-return]');
    assert.deepEqual(await read(), before);
  });

  await check('use: with less motion nothing moves, and everything can still be learned', async () => {
    await calm(true);
    await load(1280, 780);
    for (const one of WAY) {
      await click(one);
      assert.equal(await inPage(() => document.getAnimations().filter((one) => document.querySelector('[data-motion]').contains(one.effect.target)).length), 0, one);
    }
    const now = await read();
    assert.deepEqual([now.title, now.frames, await inPage(() => document.querySelector('.calm').checkVisibility())], ['A movement you can explain', 7, true]);
    await calm(false);
  });

  await check('use: it can all be done by keyboard', async () => {
    await load(1280, 780);
    const solid = () => inPage(() => document.activeElement.matches('.solid'));
    for (const one of WAY) {
      for (let n = 0; n < 40 && !(await solid()); n++) await press('Tab', 9);
      assert.ok(await solid(), `reaches ${one}`);
      await press('Enter', 13);
      if (one === '[data-play]') await sleep(420);
    }
    assert.equal((await read()).title, 'A movement you can explain');
  });

  for (const [width, height, large] of [[1440, 780], [1920, 1000], [1280, 780], [1024, 768], [768, 1000], [390, 844], [320, 700], [390, 844, true]]) {
    await check(`${width}${large ? 'large' : ''}: nothing is cut, and the thing to press is on screen`, async () => {
      await load(width, height, { touch: width < 700 });
      if (large) await evaluate(`document.documentElement.style.fontSize = '200%'`);
      for (const one of ['', ...WAY, '[data-finished]']) {
        if (one) await doIt(one);
        await sleep(60);
        const found = await inPage(() => {
          const cut = [...document.querySelectorAll('.motion *:not(svg *, .sr-only, .trace, .trace *)')].filter((el) => el.checkVisibility() && el.clientWidth > 1 && el.scrollWidth > el.clientWidth + 1).map((el) => el.className || el.tagName);
          // The drawing's labels sit in its margin, so they're checked against the box around it.
          const box = document.querySelector('.drawing-box').getBoundingClientRect();
          for (const el of document.querySelectorAll('.trace span')) { const { left, right, bottom } = el.getBoundingClientRect(); if (left < box.left || right > box.right + 1 || bottom > box.bottom) cut.push(`drawing: ${el.textContent}`); }
          return { cut, wide: Math.max(0, document.documentElement.scrollWidth - innerWidth) };
        });
        assert.deepEqual(found, { cut: [], wide: 0 }, `after ${one}`);
        const { bottom, top } = await inPage(() => { const { bottom, top } = [...document.querySelectorAll('.solid')].find((el) => el.checkVisibility()).getBoundingClientRect(); return { bottom, top }; });
        if (!large && height > 740) assert.ok(top >= 0 && bottom <= height, `after ${one}: the button is at ${Math.round(top)} to ${Math.round(bottom)}`);
      }
    });
  }

  assert.deepEqual(errors, []);
  if (failed) throw new Error(`${failed} failed`);
  console.log('all passed');
}, { path: '/experiments/motion', ready: '[data-motion][data-ready]' });
