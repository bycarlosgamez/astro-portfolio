// Building the folder: what each choice changes, what is read, and whether all of it fits.
// `node page.mjs use` and `node page.mjs fit` run one half each, so they can run side by side.
import assert from 'node:assert/strict';
import { withPage } from '../canvas/chrome.mjs';

await withPage(async ({ send, open, evaluate, errors, sleep }) => {
  const inPage = (fn, ...args) => evaluate(`(${fn})(...${JSON.stringify(args)})`);
  let failed = 0;
  const half = process.argv[2];
  const check = async (name, run) => {
    if (half && (half === 'fit') !== /nothing is cut|fold\b/.test(name)) return;
    try {
      await run();
      console.log('ok   ', name);
    } catch (error) {
      failed += 1;
      console.log('FAIL ', name, '\n     ', error.message);
    }
  };
  const settle = () => sleep(120);
  const click = async (selector) => {
    await inPage((selector) => [...document.querySelectorAll(selector)].find((el) => el.checkVisibility()).click(), selector);
    await settle();
  };
  const add = (option) => click(`[data-option='${option}']`);
  const read = () => inPage(() => {
    const seen = (selector) => [...document.querySelectorAll(selector)].filter((el) => el.checkVisibility());
    return {
      views: [...new Set(seen('[data-view]').map((el) => el.dataset.view))],
      rows: seen('[data-row]').map((el) => el.dataset.row),
      order: seen('[data-row]').filter((el) => el.dataset.order).sort((a, b) => a.dataset.order - b.dataset.order).map((el) => el.dataset.row),
      pressed: seen('[data-option][aria-pressed="true"]').map((el) => el.dataset.option),
      step: seen('[data-step] button').findIndex((el) => el.hasAttribute('aria-current')) + 1,
      open: seen('[data-step] button').filter((el) => !el.disabled).length,
      next: seen('[data-next]').length,
      status: document.querySelector('[data-status]').textContent,
    };
  });

  await check('it opens on an empty folder with a problem and three choices', async () => {
    await open();
    const now = await read();
    assert.deepEqual([now.views, now.rows, now.step, now.open, now.next], [['0-start'], [], 1, 1, 0]);
    assert.equal(await inPage(() => [...document.querySelectorAll('[data-option]')].filter((el) => el.checkVisibility()).length), 3);
    assert.match(await inPage(() => document.querySelector('.folder').textContent), /prepared example/);
  });

  await check('a wrong choice shows what it leads to, and another one takes its place', async () => {
    await add('components');
    let now = await read();
    assert.deepEqual([now.views, now.rows, now.pressed, now.next], [['0-components'], ['components'], ['components'], 0]);
    assert.match(now.status, /folder says nothing by itself/);
    await add('agents');
    now = await read();
    assert.deepEqual([now.views, now.rows, now.order, now.pressed, now.next, now.open], [['0-agents'], ['agents'], ['agents'], ['agents'], 1, 2]);
  });

  await check('the next step keeps the folder and moves focus to what went wrong', async () => {
    await click('[data-next]');
    const now = await read();
    assert.deepEqual([now.views, now.rows, now.step], [['1-start'], ['agents'], 2]);
    assert.match(await inPage(() => document.activeElement.textContent), /chose its own blue/);
  });

  await check('step two: lines in the entry file, a finished button, then the right file', async () => {
    await add('more');
    assert.deepEqual((await read()).rows, ['agents']);
    assert.ok(await inPage(() => document.querySelector("[data-row='agents'] [data-extra]").checkVisibility()));
    await add('output');
    assert.deepEqual((await read()).rows, ['agents', 'output']);
    await add('design');
    const now = await read();
    assert.deepEqual([now.rows, now.order, now.views, now.next], [['agents', 'design'], ['agents', 'design'], ['1-design'], 0]);
    assert.ok(await inPage(() => document.querySelector('[data-end]').checkVisibility()));
  });

  await check('going back and choosing worse closes the later step until it is put right', async () => {
    await click('[data-step]:nth-child(1) button');
    await add('design');
    assert.equal((await read()).open, 1);
    await add('agents');
    assert.equal((await read()).open, 2);
    await click('[data-step]:nth-child(2) button');
    assert.deepEqual((await read()).views, ['1-design']);
  });

  await check('starting again empties the folder', async () => {
    await click('[data-again]');
    const now = await read();
    assert.deepEqual([now.views, now.rows, now.open, now.pressed], [['0-start'], [], 1, []]);
  });

  await check('quick clicks end up in agreement', async () => {
    await open();
    await inPage(() => ['design', 'agents', 'components', 'agents', 'agents'].forEach((id) => document.querySelector(`[data-of='0'][data-option='${id}']`).click()));
    await settle();
    const now = await read();
    assert.deepEqual([now.views, now.rows, now.order, now.pressed], [['0-agents'], ['agents'], ['agents'], ['agents']]);
  });

  await check('both steps can be played by keyboard', async () => {
    await open();
    const press = async (key, code) => {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key, windowsVirtualKeyCode: code, ...(key === 'Enter' ? { text: '\r' } : {}) });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: code });
      await settle();
    };
    const until = async (selector) => {
      for (let i = 0; i < 20; i++) {
        if (await inPage((selector) => document.activeElement.matches(selector), selector)) return;
        await press('Tab', 9);
      }
      assert.fail(`never reached ${selector}`);
    };
    for (const selector of ["[data-of='0'][data-option='agents']", '[data-next]', "[data-of='1'][data-option='design']"]) {
      await until(selector);
      await press('Enter', 13);
    }
    assert.deepEqual((await read()).views, ['1-design']);
  });

  await check('on a laptop the problem and the choices, and later the next button, are above the fold', async () => {
    for (const width of [1280, 1440]) {
      await open(width, 780);
      const bottom = (selector) => inPage((selector) => Math.max(...[...document.querySelectorAll(selector)].filter((el) => el.checkVisibility()).map((el) => el.getBoundingClientRect().bottom)), selector);
      assert.ok(await bottom('[data-choices]') < 780, `${width}: choices end at ${await bottom('[data-choices]')}`);
      await add('agents');
      assert.ok(await bottom('[data-next]') < 780, `${width}: next ends at ${await bottom('[data-next]')}`);
      assert.ok(await bottom('[data-option]') < 780, `${width}: choices then end at ${await bottom('[data-option]')}`);
    }
  });

  await check('on a phone the result and the choices fit on one screen, whatever the fold', async () => {
    await open(390, 844, { touch: true });
    const tall = () => inPage(() => {
      const last = [...document.querySelectorAll('[data-option]')].filter((el) => el.checkVisibility()).at(-1);
      return last.getBoundingClientRect().bottom - document.querySelector('[data-outcome]').getBoundingClientRect().top;
    });
    for (const option of ['design', 'components', 'agents']) {
      await add(option);
      assert.ok(await tall() < 664, `${option}: ${await tall()}`);
    }
    await click('[data-next]');
    for (const option of ['more', 'output', 'design']) {
      await add(option);
      assert.ok(await tall() < 664, `${option}: ${await tall()}`);
    }
  });

  for (const [width, height, large] of [[1440, 780], [1920, 1000], [1180, 800], [1024, 768], [768, 1000], [390, 844], [320, 700], [390, 844, true]]) {
    await check(`the line meets its files and nothing is cut at ${width}${large ? ', text at 200%' : ''}`, async () => {
      await open(width, height, { touch: width < 700 });
      if (large) await evaluate(`document.documentElement.style.fontSize = '200%'`);
      for (const option of [null, 'design', 'components', 'agents', 'next', 'more', 'output', 'design']) {
        if (option === 'next') await click('[data-next]');
        else if (option) await add(option);
        // Past the short movement of a new row.
        await sleep(400);
        const found = await inPage(() => {
          const path = document.querySelector('[data-path]');
          const m = path.getScreenCTM();
          const d = path.getAttribute('d');
          const length = d ? path.getTotalLength() : 0;
          const points = Array.from({ length: length ? Math.ceil(length) + 1 : 0 }, (_, i) => path.getPointAtLength(i).matrixTransform(m));
          const middle = (el) => { const { x, y, width, height } = el.getBoundingClientRect(); return [x + width / 2, y + height / 2]; };
          const missed = [...document.querySelectorAll('[data-order]:not([data-order=""]) [data-number]')].filter((el) => el.checkVisibility()).filter((el) => {
            const [x, y] = middle(el);
            return !points.some((p) => Math.hypot(p.x - x, p.y - y) < 1.5);
          }).length;
          const words = [...document.querySelectorAll('.folder :is(h1, h2, h3, p, pre, figcaption, .name, .about, .extra, .button, .choice span)')].filter((el) => el.checkVisibility() && !el.closest('.sr-only')).flatMap((el) => {
            const range = document.createRange();
            range.selectNodeContents(el);
            return [...range.getClientRects()];
          });
          const over = points.filter((p) => words.some((r) => p.x > r.left && p.x < r.right && p.y > r.top + 3 && p.y < r.bottom - 3)).length;
          const cut = [...document.querySelectorAll('.folder *:not(svg *, .sr-only)')].filter((el) => el.clientWidth > 1 && el.scrollWidth > el.clientWidth + 1).map((el) => el.className || el.tagName);
          return { missed, over, cut, wide: Math.max(0, document.documentElement.scrollWidth - innerWidth) };
        });
        assert.deepEqual(found, { missed: 0, over: 0, cut: [], wide: 0 }, `after ${option}`);
      }
    });
  }

  assert.deepEqual(errors, []);
  if (failed) throw new Error(`${failed} failed`);
  console.log('all passed');
}, { path: '/experiments/design-system-files', ready: '[data-folder][data-ready]' });
