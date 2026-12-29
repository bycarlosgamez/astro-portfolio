// Building the folder: placing each piece, what the AI reads and makes, and whether all of it fits.
// `node page.mjs use`, `wide` and `narrow` run one part each, because all of it takes longer than one page may.
import assert from 'node:assert/strict';
import { withPage } from '../canvas/chrome.mjs';

await withPage(async ({ send, open, evaluate, errors, sleep }) => {
  const inPage = (fn, ...args) => evaluate(`(${fn})(...${JSON.stringify(args)})`);
  let failed = 0;
  const part = process.argv[2];
  const check = async (name, run) => {
    const belongs = /laptop|cut at (1440|1920|1180|1024)/.test(name) ? 'wide' : /phone|nothing is cut/.test(name) ? 'narrow' : 'use';
    if (part && part !== belongs) return;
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
  /** Selects a piece and puts it somewhere. */
  const add = async (piece, place) => {
    await click(`[data-piece='${piece}']`);
    await click(`[data-put='${place}']`);
  };
  const read = () => inPage(() => {
    const seen = (selector) => [...document.querySelectorAll(selector)].filter((el) => el.checkVisibility());
    return {
      views: [...new Set(seen('[data-view]').map((el) => el.dataset.view))],
      rows: seen('[data-row]').map((el) => el.dataset.row).filter((row) => !['root/assets', 'assets/logo'].includes(row)),
      order: seen('[data-row]').filter((el) => el.dataset.order).sort((a, b) => a.dataset.order - b.dataset.order).map((el) => el.dataset.row),
      held: seen('[data-piece][aria-pressed="true"]').map((el) => el.dataset.piece),
      puts: seen('[data-put]').map((el) => el.dataset.put),
      file: document.querySelector('[data-file-name]').textContent,
      text: seen('[data-lines] li').map((el) => el.textContent).join('|'),
      added: seen('[data-lines] li[data-added]').map((el) => el.textContent),
      open: seen('[data-step]').filter((el) => !el.disabled).length,
      next: seen('[data-next]').length,
      ghosts: seen('[data-ghost]').length,
      status: document.querySelector('[data-status]').textContent,
    };
  });
  const middle = (selector) => inPage((selector) => {
    const { x, y, width, height } = [...document.querySelectorAll(selector)].find((el) => el.checkVisibility()).getBoundingClientRect();
    return { x: x + width / 2, y: y + height / 2 };
  }, selector);
  const mouse = (type, { x, y }) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
  const dragTo = async (from, to, drop = true) => {
    const [a, b] = [await middle(from), typeof to === 'string' ? await middle(to) : to];
    await mouse('mousePressed', a);
    for (const part of [0.3, 0.7, 1]) await mouse('mouseMoved', { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part });
    if (drop) await mouse('mouseReleased', b);
    await settle();
  };
  const press = async (key, code) => {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key, windowsVirtualKeyCode: code, ...(key === 'Enter' ? { text: '\r' } : {}) });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: code });
    await settle();
  };

  await check('it opens with a logo, a problem and three pieces to place', async () => {
    await open();
    const now = await read();
    assert.deepEqual([now.views, now.rows, now.open, now.next, now.puts, now.file], [['0-start'], [], 1, 0, [], 'No file open']);
    assert.equal(await inPage(() => [...document.querySelectorAll('[data-piece]')].filter((el) => el.checkVisibility()).length), 3);
    assert.match(await inPage(() => document.querySelector('.folder').textContent), /prepared example/);
    // The question is right above the pieces, and says to choose one.
    const asked = await inPage(() => [...document.querySelectorAll('[data-pieces]')].find((el) => el.checkVisibility()).innerText);
    assert.match(asked, /^Which file should the AI open first\?\s+Choose one/);
  });

  await check('selecting a piece shows where it can go, and a wrong place shows what happens', async () => {
    await click("[data-piece='agents']");
    assert.deepEqual([(await read()).held, (await read()).puts], [['agents'], ['root', 'assets']]);
    await click("[data-put='assets']");
    const now = await read();
    assert.deepEqual([now.views, now.rows, now.order, now.held, now.puts, now.next, now.file], [['0-agents-in-assets'], ['assets/agents'], [], [], [], 0, 'assets/AGENTS.md']);
    assert.match(now.status, /AGENTS\.md is in assets\..*wrong place/);
  });

  await check('a piece can be dragged from one place to another, and from the pieces', async () => {
    await dragTo("[data-open='assets/agents']", '.top');
    let now = await read();
    assert.deepEqual([now.views, now.rows, now.order, now.next, now.ghosts], [['0-agents'], ['root/agents'], ['root/agents'], 1, 0]);
    await dragTo("[data-piece='readme']", "[data-row='assets/logo']");
    now = await read();
    assert.deepEqual([now.views, now.rows], [['0-readme'], ['assets/readme']]);
    // The space under the last file is the top of the folder.
    const under = await inPage(() => { const { x, width, bottom } = document.querySelector('[data-tree]').getBoundingClientRect(); return { x: x + width / 2, y: bottom - 20 }; });
    await dragTo("[data-piece='agents']", under);
    assert.deepEqual((await read()).rows, ['root/agents']);
  });

  await check('dropping outside, or pressing Escape, changes nothing', async () => {
    await dragTo("[data-piece='design']", '[data-top]');
    let now = await read();
    assert.deepEqual([now.rows, now.held, now.ghosts], [['root/agents'], [], 0]);
    await dragTo("[data-piece='design']", '.top', false);
    assert.equal((await read()).ghosts, 1);
    await press('Escape', 27);
    await mouse('mouseReleased', await middle('.top'));
    await settle();
    now = await read();
    assert.deepEqual([now.rows, now.held, now.ghosts], [['root/agents'], [], 0]);
    await click("[data-piece='design']");
    await press('Escape', 27);
    assert.deepEqual([(await read()).held, await inPage(() => document.activeElement.dataset.piece)], [[], 'design']);
  });

  await check('folders close and open, and files can be read', async () => {
    await click("[data-row='root/assets'] [data-fold]");
    assert.equal(await inPage(() => document.querySelector("[data-open='assets/logo']").checkVisibility()), false);
    await click("[data-row='root/assets'] [data-fold]");
    await click("[data-open='assets/logo']");
    assert.equal((await read()).file, 'assets/logo.svg');
    await click("[data-open='root/agents']");
    assert.match((await read()).text, /book classes/);
  });

  await check('a piece put in a closed folder opens it', async () => {
    await click("[data-row='root/assets'] [data-fold]");
    await add('design', 'assets');
    assert.deepEqual((await read()).rows, ['assets/design']);
    await add('agents', 'root');
  });

  await check('the next step keeps the folder and moves focus to what went wrong', async () => {
    await click('[data-next]');
    const now = await read();
    assert.deepEqual([now.views, now.rows, now.order], [['1-start'], ['root/agents'], ['root/agents']]);
    assert.match(await inPage(() => document.activeElement.textContent), /chose its own blue/);
  });

  await check('step two: lines in a file, a finished button, a hard place to find, then the right one', async () => {
    await click("[data-piece='lines']");
    assert.deepEqual((await read()).puts, ['agents']);
    await click("[data-put='agents']");
    let now = await read();
    assert.deepEqual([now.rows, now.file, now.views], [['root/agents'], 'AGENTS.md', ['1-lines']]);
    assert.ok(now.added.includes('Main: #a63d24'));
    await add('output', 'root');
    now = await read();
    assert.deepEqual([now.rows, now.file], [['root/output', 'output/sample', 'root/agents'], 'output/button.svg']);
    await add('design', 'assets');
    assert.deepEqual([(await read()).views, (await read()).order], [['1-design-in-assets'], ['root/agents', 'assets/design']]);
    await add('design', 'root');
    now = await read();
    assert.deepEqual([now.rows, now.order, now.views, now.file], [['root/agents', 'root/design'], ['root/agents', 'root/design'], ['1-design'], 'DESIGN.md']);
    await click("[data-open='root/agents']");
    assert.deepEqual((await read()).added, ['- How things look: DESIGN.md']);
  });

  await check('going back and undoing a step closes the later one until it is put right', async () => {
    await click('[data-step]');
    await add('agents', 'assets');
    assert.equal((await read()).open, 1);
    await add('agents', 'root');
    assert.equal((await read()).open, 2);
    await click('li:nth-child(2) > [data-step]');
    assert.deepEqual((await read()).views, ['1-design']);
  });

  await check('starting again empties the folder', async () => {
    await click('[data-again]');
    const now = await read();
    assert.deepEqual([now.views, now.rows, now.open, now.file], [['0-start'], [], 1, 'No file open']);
  });

  await check('both steps can be played by keyboard', async () => {
    await open();
    const until = async (selector) => {
      for (let i = 0; i < 30; i++) {
        if (await inPage((selector) => document.activeElement.matches(selector), selector)) return;
        await press('Tab', 9);
      }
      assert.fail(`never reached ${selector}`);
    };
    await until("[data-piece='agents']");
    await press('Enter', 13);
    assert.equal(await inPage(() => document.activeElement.dataset.put), 'root');
    await press('Enter', 13);
    assert.equal(await inPage(() => document.activeElement.dataset.open), 'root/agents');
    await until('[data-next]');
    await press('Enter', 13);
    await inPage(() => document.querySelector("[data-of='1'][data-piece='design']").focus());
    await press('Enter', 13);
    await press('Enter', 13);
    assert.deepEqual((await read()).views, ['1-design']);
  });

  await check('on a laptop the AI, the pieces and the next button are above the fold', async () => {
    for (const width of [1280, 1440]) {
      await open(width, 780);
      const bottom = (selector) => inPage((selector) => Math.max(...[...document.querySelectorAll(selector)].filter((el) => el.checkVisibility()).map((el) => el.getBoundingClientRect().bottom)), selector);
      assert.ok(await bottom('[data-piece]') < 780, `${width}: pieces end at ${await bottom('[data-piece]')}`);
      await add('agents', 'root');
      await click('[data-next]');
      await add('design', 'root');
      assert.ok(await bottom('[data-piece]') < 780, `${width}: pieces then end at ${await bottom('[data-piece]')}`);
      await click('[data-step]');
      assert.ok(await bottom('[data-next]') < 780, `${width}: next ends at ${await bottom('[data-next]')}`);
    }
  });

  await check('on a phone the AI’s answer and the folder fit on one screen, whatever the fold', async () => {
    await open(390, 844, { touch: true });
    const tall = () => inPage(() => document.querySelector('[data-tree]').getBoundingClientRect().bottom - document.querySelector('[data-top]').getBoundingClientRect().top);
    for (const [piece, place] of [['readme', 'assets'], ['agents', 'assets'], ['agents', 'root'], ['next'], ['output', 'root'], ['design', 'root']]) {
      if (piece === 'next') await click('[data-next]');
      else await add(piece, place);
      assert.ok(await tall() < 664, `${piece}: ${await tall()}`);
    }
  });

  for (const [width, height, large] of [[1440, 780], [1920, 1000], [1180, 800], [1024, 768], [768, 1000], [390, 844], [320, 700], [390, 844, true]]) {
    await check(`the line meets its files and nothing is cut at ${width}${large ? ', text at 200%' : ''}`, async () => {
      await open(width, height, { touch: width < 700 });
      if (large) await evaluate(`document.documentElement.style.fontSize = '200%'`);
      for (const [piece, place] of [[], ['design', 'assets'], ['readme', 'root'], ['agents', 'assets'], ['agents', 'root'], ['next'], ['lines', 'agents'], ['output', 'assets'], ['design', 'assets'], ['design', 'root'], ['hold']]) {
        if (piece === 'next') await click('[data-next]');
        else if (piece === 'hold') await click("[data-piece='output']");
        else if (piece) await add(piece, place);
        // Past the short movement of a new row.
        await sleep(350);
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
          const words = [...document.querySelectorAll('.folder :is(h1, h2, p, .name, .button, .piece span, .here, .empty)')].filter((el) => el.checkVisibility() && !el.closest('.sr-only')).flatMap((el) => {
            const range = document.createRange();
            range.selectNodeContents(el);
            return [...range.getClientRects()];
          });
          const over = points.filter((p) => words.some((r) => p.x > r.left && p.x < r.right && p.y > r.top + 3 && p.y < r.bottom - 3)).length;
          const cut = [...document.querySelectorAll('.folder *:not(svg *, .sr-only)')].filter((el) => el.clientWidth > 1 && el.scrollWidth > el.clientWidth + 1).map((el) => el.className || el.tagName);
          return { missed, over, cut, wide: Math.max(0, document.documentElement.scrollWidth - innerWidth) };
        });
        assert.deepEqual(found, { missed: 0, over: 0, cut: [], wide: 0 }, `after ${piece} ${place}`);
      }
    });
  }

  assert.deepEqual(errors, []);
  if (failed) throw new Error(`${failed} failed`);
  console.log('all passed');
}, { path: '/experiments/design-system-files', ready: '[data-folder][data-ready]' });
