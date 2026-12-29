// Building the folder: placing each piece, what the AI reads and makes, and whether all of it fits.
// Parts: use, end, then one or more widths, as in `node page.mjs 1440 320`. All of it takes longer than one page may.
import assert from 'node:assert/strict';
import { withPage } from '../canvas/chrome.mjs';

await withPage(async ({ send, open: load, evaluate, errors, sleep }) => {
  const inPage = (fn, ...args) => evaluate(`(${fn})(...${JSON.stringify(args)})`);
  let failed = 0;
  const parts = process.argv.slice(2);
  const check = async (name, run) => {
    const part = /^(\w+):/.exec(name)?.[1] ?? 'use';
    if (parts.length && !parts.includes(part)) return;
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
  /** Opens the page and goes past the opening. */
  const open = async (...size) => {
    await load(...size);
    await click('[data-start]');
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
      rows: seen('[data-row]').map((el) => el.dataset.row).filter((row) => !['assets', 'assets/logo.svg'].includes(row)),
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

  const WAY = [['agents', ''], ['design', ''], ['parts', ''], ['numbered', ''], ['context', '01_review'], ['output', '01_review']];
  /** Plays the first steps with the best choices, and stops at the start of the next one. */
  const play = async (count) => {
    for (const [piece, place] of WAY.slice(0, count)) {
      await add(piece, place);
      await click('[data-next]');
    }
  };

  await check('use: it opens with the goal, the words and one way to start, and you can come back to them', async () => {
    const seen = (selector) => inPage((selector) => [...document.querySelectorAll(selector)].filter((el) => el.checkVisibility()).length, selector);
    await load(1280, 780);
    assert.deepEqual([await seen('h1'), await seen('dt'), await seen('[data-start]'), await seen('[data-piece]'), await seen('[data-tree]')], [1, 6, 1, 0, 0]);
    // All of it fits on a laptop.
    const bottom = await inPage(() => document.querySelector('.terms dl').getBoundingClientRect().bottom);
    assert.ok(bottom < 780, `the words end at ${bottom}`);
    await click('[data-start]');
    assert.deepEqual([(await read()).views, await seen('h1'), await seen('dt')], [['0-start'], 1, 0]);
    assert.equal(await inPage(() => document.activeElement.tagName), 'H2');
    await add('agents', '');
    await click('[data-words]');
    assert.deepEqual([await seen('dt'), await seen('[data-tree]'), await inPage(() => document.querySelector('[data-start]').textContent)], [6, 0, 'Keep building']);
    await click('[data-start]');
    assert.deepEqual([(await read()).views, (await read()).rows], [['0-agents'], ['AGENTS.md']]);
    // The line is still measured from the right place after being hidden.
    assert.ok(await inPage(() => document.querySelector('[data-path]').getTotalLength() > 40));
  });

  await check('it opens with a logo, a problem and three pieces to choose from', async () => {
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
    assert.deepEqual([(await read()).held, (await read()).puts], [['agents'], ['', 'assets']]);
    await click("[data-put='assets']");
    const now = await read();
    assert.deepEqual([now.views, now.rows, now.order, now.held, now.puts, now.next, now.file], [['0-agents-inside'], ['assets/AGENTS.md'], [], [], [], 0, 'assets/AGENTS.md']);
    assert.match(now.status, /AGENTS\.md is in assets\..*wrong place/);
  });

  await check('a piece can be dragged from one place to another, and from the pieces', async () => {
    await dragTo("[data-open='assets/AGENTS.md']", '.top');
    let now = await read();
    assert.deepEqual([now.views, now.rows, now.order, now.next, now.ghosts], [['0-agents'], ['AGENTS.md'], ['AGENTS.md'], 1, 0]);
    await dragTo("[data-piece='readme']", "[data-row='assets/logo.svg']");
    now = await read();
    assert.deepEqual([now.views, now.rows], [['0-readme'], ['assets/README.md']]);
    // The space under the last file is the top of the folder.
    const under = await inPage(() => { const { x, width, bottom } = document.querySelector('[data-tree]').getBoundingClientRect(); return { x: x + width / 2, y: bottom - 20 }; });
    await dragTo("[data-piece='agents']", under);
    assert.deepEqual((await read()).rows, ['AGENTS.md']);
  });

  await check('dropping outside, or pressing Escape, changes nothing', async () => {
    await dragTo("[data-piece='early']", '[data-top]');
    let now = await read();
    assert.deepEqual([now.rows, now.held, now.ghosts], [['AGENTS.md'], [], 0]);
    await dragTo("[data-piece='early']", '.top', false);
    assert.equal((await read()).ghosts, 1);
    await press('Escape', 27);
    await mouse('mouseReleased', await middle('.top'));
    await settle();
    now = await read();
    assert.deepEqual([now.rows, now.held, now.ghosts], [['AGENTS.md'], [], 0]);
    await click("[data-piece='early']");
    await press('Escape', 27);
    assert.deepEqual([(await read()).held, await inPage(() => document.activeElement.dataset.piece)], [[], 'early']);
  });

  await check('folders close and open, files can be read, and a piece put in a closed folder opens it', async () => {
    const fold = "[data-row='assets'] [data-fold]";
    const logo = () => inPage(() => document.querySelector("[data-open='assets/logo.svg']").checkVisibility());
    await click(fold);
    assert.equal(await logo(), false);
    await click(fold);
    await click("[data-open='assets/logo.svg']");
    assert.equal((await read()).file, 'assets/logo.svg');
    await click("[data-open='AGENTS.md']");
    assert.match((await read()).text, /book classes/);
    await click(fold);
    await add('early', 'assets');
    assert.deepEqual((await read()).rows, ['assets/DESIGN.md']);
    assert.equal(await logo(), true);
    await add('agents', '');
  });

  await check('the next step keeps the folder and moves focus to what went wrong', async () => {
    await click('[data-next]');
    const now = await read();
    assert.deepEqual([now.views, now.rows, now.order], [['1-start'], ['AGENTS.md'], ['AGENTS.md']]);
    assert.match(await inPage(() => document.activeElement.textContent), /chose its own blue/);
  });

  await check('lines go in a file, and the new line in AGENTS.md is marked and on screen', async () => {
    await click("[data-piece='colours']");
    assert.deepEqual((await read()).puts, ['AGENTS.md']);
    await click("[data-put='AGENTS.md']");
    let now = await read();
    assert.deepEqual([now.rows, now.file, now.views], [['AGENTS.md'], 'AGENTS.md', ['1-colours']]);
    assert.ok(now.added.includes('Main: #a63d24'));
    await add('sample', '');
    assert.equal((await read()).file, 'output/button.svg');
    await add('design', '');
    assert.equal((await read()).file, 'DESIGN.md');
    await click("[data-open='AGENTS.md']");
    assert.deepEqual((await read()).added, ['- How things look: DESIGN.md']);
    const [line, box] = await inPage(() => ['[data-lines] [data-added]', '[data-page]'].map((one) => { const { top, bottom } = document.querySelector(one).getBoundingClientRect(); return { top, bottom }; }));
    assert.ok(line.top >= box.top && line.bottom <= box.bottom);
  });

  await check('going back and undoing a step closes the later ones until it is put right', async () => {
    await click('[data-step]');
    await add('agents', 'assets');
    assert.equal((await read()).open, 1);
    await add('agents', '');
    assert.equal((await read()).open, 3);
    await click('li:nth-child(2) > [data-step]');
    assert.deepEqual((await read()).views, ['1-design']);
  });

  await check('starting again empties the folder', async () => {
    await click('[data-again]');
    const now = await read();
    assert.deepEqual([now.views, now.rows, now.open, now.file], [['0-start'], [], 1, 'No file open']);
  });

  await check('end: all six steps lead to the ending', async () => {
    await open();
    await play(3);
    await add('numbered', '');
    let now = await read();
    // Two empty folders have nothing to open, so it shows the line that points to them.
    assert.deepEqual([now.views, now.file, now.added], [['3-numbered'], 'AGENTS.md', ['- Reviewing a page: 01_review/']]);
    await dragTo("[data-row='02_fix'] [data-fold]", "[data-row='components']");
    assert.deepEqual((await read()).views, ['3-numbered-inside']);
    await add('numbered', '');
    await click('[data-next]');
    await add('context', '02_fix');
    assert.deepEqual((await read()).views, ['4-context-in-fix']);
    await add('context', '01_review');
    now = await read();
    assert.ok(now.rows.includes('02_fix/CONTEXT.md'));
    await click('[data-next]');
    await add('output', '01_review');
    await click('[data-next]');
    now = await read();
    assert.deepEqual([now.views, now.order], [['end-whole'], ['AGENTS.md', '01_review/CONTEXT.md', 'DESIGN.md', 'components/button.md', 'components/field.md', '01_review/output/notes.md', '02_fix/CONTEXT.md']]);
    assert.equal(now.next, 0);
  });

  await check('end: taking something out shows where it gets stuck, one at a time', async () => {
    await click("[data-out='no-design']");
    let now = await read();
    assert.deepEqual([now.views, now.rows.includes('DESIGN.md'), now.order.length], [['end-no-design'], false, 6]);
    await click("[data-out='no-agents']");
    now = await read();
    assert.deepEqual([now.views, now.rows.includes('DESIGN.md'), now.rows.includes('AGENTS.md'), now.order], [['end-no-agents'], true, false, []]);
    await click("[data-out='no-agents']");
    assert.deepEqual((await read()).views, ['end-whole']);
  });

  await check('end: the folder downloads, and the sentence can be copied or selected', async () => {
    const got = await inPage(async () => {
      const make = URL.createObjectURL;
      let blob;
      URL.createObjectURL = (one) => { blob = one; return make.call(URL, one); };
      const { click } = HTMLAnchorElement.prototype;
      let name;
      HTMLAnchorElement.prototype.click = function () { name = this.download; };
      document.querySelector('[data-download]').click();
      HTMLAnchorElement.prototype.click = click;
      URL.createObjectURL = make;
      return { name, size: blob.size, start: [...new Uint8Array(await blob.arrayBuffer()).slice(0, 2)] };
    });
    assert.deepEqual([got.name, got.start], ['design-system.zip', [0x50, 0x4b]]);
    assert.ok(got.size > 1500);
    await click('.ending details:first-of-type summary');
    await click('[data-copy]');
    await sleep(200);
    assert.ok(await inPage(() => document.querySelector('[data-copy]').textContent === 'Copied' || getSelection().toString().startsWith('Read this folder')));
  });

  await check('end: the finished folder is one press away, and the steps can still be opened', async () => {
    await load();
    await click('[data-skip]');
    let now = await read();
    assert.deepEqual([now.views, now.open], [['end-whole'], 6]);
    await click('li:nth-child(5) > [data-step]');
    now = await read();
    assert.deepEqual([now.views, now.rows.includes('01_review/output')], [['4-context'], false]);
    await click('[data-again]');
    assert.deepEqual((await read()).rows, []);
  });

  await check('end: it can all be played by keyboard', async () => {
    await open();
    for (const [i, [piece, place]] of WAY.entries()) {
      await inPage((at, piece) => document.querySelector(`[data-of='${at}'][data-piece='${piece}']`).focus(), i, piece);
      await press('Enter', 13);
      for (let n = 0; n < 40 && (await inPage(() => document.activeElement.dataset.put)) !== place; n++) await press('Tab', 9);
      await press('Enter', 13);
      assert.ok(await inPage(() => document.activeElement.matches('[data-next]')), `${piece}: the next step is ready to press`);
      await press('Enter', 13);
    }
    assert.deepEqual((await read()).views, ['end-whole']);
  });

  await check('use: on a laptop the pieces, and later the next button, are above the fold', async () => {
    for (const width of [1280, 1440]) {
      await open(width, 780);
      const bottom = (selector) => inPage((selector) => Math.max(...[...document.querySelectorAll(selector)].filter((el) => el.checkVisibility()).map((el) => el.getBoundingClientRect().bottom)), selector);
      for (const [piece, place] of WAY) {
        assert.ok(await bottom('[data-piece]') < 780, `${width}, ${piece}: pieces end at ${await bottom('[data-piece]')}`);
        await add(piece, place);
        assert.ok(await bottom('[data-next]') < 780, `${width}, ${piece}: next ends at ${await bottom('[data-next]')}`);
        await click('[data-next]');
      }
      assert.ok(await bottom('[data-out]') < 780, `${width}, ending: ${await bottom('[data-out]')}`);
    }
  });

  await check('use: on a phone each answer comes into view, and so does the folder when a piece is picked up', async () => {
    await open(390, 844, { touch: true });
    const top = (selector) => inPage((selector) => document.querySelector(selector).getBoundingClientRect().top, selector);
    for (const [piece, place] of WAY) {
      await click(`[data-piece='${piece}']`);
      const put = await inPage((place) => document.querySelector(`[data-put='${place}']`).getBoundingClientRect().top, place);
      assert.ok(put >= 0 && put < 844, `${piece}: "Put here" is at ${put}`);
      await click(`[data-put='${place}']`);
      assert.ok(await top('[data-top]') >= -1 && await top('[data-top]') < 500, `${piece}: the answer is at ${await top('[data-top]')}`);
      const next = await inPage(() => document.querySelector('[data-next]').getBoundingClientRect().bottom);
      assert.ok(next < 844, `${piece}: the next button ends at ${next}`);
      await click('[data-next]');
    }
  });

  for (const [width, height, large] of [[1440, 780], [1920, 1000], [1180, 800], [1024, 768], [768, 1000], [390, 844], [320, 700], [390, 844, true]]) {
    await check(`${width}${large ? 'large' : ''}: the line meets its files and nothing is cut`, async () => {
      await load(width, height, { touch: width < 700 });
      if (large) await evaluate(`document.documentElement.style.fontSize = '200%'`);
      const moves = [[], ['start'], ['early', 'assets'], ['agents', ''], ['next'], ['colours', 'AGENTS.md'], ['sample', 'assets'], ['design', ''], ['next'], ['one-file', ''], ['part-lines', 'DESIGN.md'], ['parts', ''], ['next'], ['plain', 'components'], ['numbered', ''], ['next'], ['context', 'components'], ['context', '01_review'], ['next'], ['notes', 'assets'], ['output', '01_review'], ['hold', 'notes-lines'], ['next'], ['out', 'no-design'], ['out', 'no-agents'], ['out', 'no-output']];
      for (const [piece, place] of moves) {
        if (piece === 'next' || piece === 'start') await click(`[data-${piece}]`);
        else if (piece === 'hold') await click(`[data-piece='${place}']`);
        else if (piece === 'out') await click(`[data-out='${place}']`);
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
          const missed = [...document.querySelectorAll('[data-row]:not([data-order=""]) > .row > [data-number]')].filter((el) => el.checkVisibility()).filter((el) => {
            const [x, y] = middle(el);
            return !points.some((p) => Math.hypot(p.x - x, p.y - y) < 1.5);
          }).length;
          const words = [...document.querySelectorAll('.folder :is(h1, h2, p, .name, .button, .piece span, .here, summary, dt, dd)')].filter((el) => el.checkVisibility() && !el.closest('.sr-only')).flatMap((el) => {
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
