// The folder and its path: what is read, what each file says, and what happens without one.
// `node page.mjs use` and `node page.mjs fit` run one half each, so they can run side by side.
import assert from 'node:assert/strict';
import { withPage } from '../canvas/chrome.mjs';

await withPage(async ({ send, open, evaluate, errors, sleep }) => {
  const inPage = (fn, ...args) => evaluate(`(${fn})(...${JSON.stringify(args)})`);
  let failed = 0;
  const half = process.argv[2];
  const check = async (name, run) => {
    if (half && (half === 'fit') !== /nothing is cut|fold/.test(name)) return;
    try {
      await run();
      console.log('ok   ', name);
    } catch (error) {
      failed += 1;
      console.log('FAIL ', name, '\n     ', error.message);
    }
  };
  const settle = () => sleep(120);
  const pick = async (file) => {
    await inPage((file) => document.querySelector(`[data-file='${file}']`).click(), file);
    await settle();
  };
  const ask = async (request) => {
    await inPage((request) => document.querySelector(`[data-ask='${request}']`).click(), request);
    await settle();
  };
  const toggle = async () => {
    await inPage(() => {
      const button = document.querySelector('[data-toggle]');
      button.focus();
      button.click();
    });
    await settle();
  };
  const read = () => inPage(() => {
    const seen = (el) => el.checkVisibility();
    const text = (selector) => [...document.querySelectorAll(selector)].filter(seen).map((el) => el.textContent.trim().replace(/\s+/g, ' ')).join(' ');
    return {
      order: [...document.querySelectorAll('[data-file]')].filter((el) => el.dataset.order).sort((a, b) => a.dataset.order - b.dataset.order).map((el) => el.dataset.file),
      away: [...document.querySelectorAll('[data-away]')].map((el) => el.dataset.file),
      picked: [...document.querySelectorAll('[data-file][aria-pressed="true"]')].map((el) => el.dataset.file),
      notes: text('[data-notes] h2'),
      toggle: text('[data-toggle]'),
      asked: [...document.querySelectorAll('[data-ask][aria-pressed="true"]')].map((el) => el.dataset.ask),
      result: [...document.querySelectorAll('[data-result]')].filter(seen).map((el) => el.dataset.result),
      drawn: [...document.querySelectorAll('[data-for]')].filter(seen).map((el) => el.dataset.for),
      count: text('[data-count]'),
      status: document.querySelector('[data-status]').textContent,
      focus: document.activeElement.hasAttribute('data-toggle'),
    };
  });

  await check('it opens with the first request already followed', async () => {
    await open();
    const now = await read();
    assert.deepEqual([now.order, now.picked, now.notes, now.result, now.count], [['agents', 'design', 'button'], ['agents'], 'AGENTS.md', ['all'], '3 of 7 files read']);
    assert.match(await inPage(() => document.querySelector('.files').textContent), /prepared example/);
  });

  await check('taking a file away skips it and changes the result, and it can be put back', async () => {
    await pick('design');
    await toggle();
    let now = await read();
    assert.deepEqual([now.order, now.away, now.result, now.count, now.toggle, now.focus], [['agents', 'button'], ['design'], ['design'], '2 of 7 files read', 'Put it back', true]);
    assert.match(now.status, /DESIGN\.md.*away/);
    await toggle();
    now = await read();
    assert.deepEqual([now.order.length, now.away, now.result, now.toggle], [3, [], ['all'], 'Take it away']);
  });

  await check('without the entry file nothing is read', async () => {
    await pick('agents');
    await toggle();
    const now = await read();
    assert.deepEqual([now.order, now.result, now.count], [[], ['agents'], '0 of 7 files read']);
  });

  await check('taking a second file away brings the first one back', async () => {
    await pick('button');
    await toggle();
    const now = await read();
    assert.deepEqual([now.away, now.result, now.order], [['button'], ['button'], ['agents', 'design']]);
  });

  await check('a file this request doesn’t need says so, and stays', async () => {
    await open();
    await pick('card');
    const now = await read();
    assert.equal(now.toggle, '');
    assert.match(await inPage(() => document.querySelector('[data-notes]').innerText), /Not needed for this request/);
    assert.deepEqual(now.result, ['all']);
  });

  await check('each request has its own path and result', async () => {
    await open();
    for (const [request, order] of [['colour', ['agents', 'design']], ['review', ['agents', 'review', 'design', 'button', 'field']], ['button', ['agents', 'design', 'button']]]) {
      await ask(request);
      const now = await read();
      assert.deepEqual([now.asked, now.order, now.drawn, now.result, now.count], [[request], order, [request], ['all'], `${order.length} of 7 files read`]);
    }
  });

  await check('another request puts a missing file back', async () => {
    await open();
    await pick('button');
    await toggle();
    await ask('colour');
    const now = await read();
    assert.deepEqual([now.away, now.result, now.order, now.picked, now.toggle], [[], ['all'], ['agents', 'design'], ['agents'], 'Take it away']);
    assert.match(now.status, /^Change a colour\. 2 of 7 files read\./);
  });

  await check('a review finds one thing less for each missing file, and still works without the entry file', async () => {
    await open();
    await ask('review');
    const notes = () => inPage(() => [...document.querySelectorAll("[data-for='review'] [data-note]")].filter((el) => el.checkVisibility()).length);
    assert.equal(await notes(), 3);
    for (const [file, count] of [['design', 2], ['button', 2], ['field', 2], ['agents', 3]]) {
      await pick(file);
      await toggle();
      assert.equal(await notes(), count, file);
    }
    assert.deepEqual((await read()).order, ['review', 'design', 'button', 'field']);
  });

  await check('quick clicks end up in agreement', async () => {
    await open();
    await inPage(() => {
      for (const file of ['design', 'button', 'agents', 'design']) {
        document.querySelector(`[data-file='${file}']`).click();
        document.querySelector('[data-toggle]').click();
      }
    });
    await settle();
    const now = await read();
    assert.deepEqual([now.away, now.result, now.order, now.count], [['design'], ['design'], ['agents', 'button'], '2 of 7 files read']);
  });

  await check('all of it works by keyboard', async () => {
    await open();
    const press = async (key, code) => {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key, windowsVirtualKeyCode: code, ...(key === 'Enter' ? { text: '\r' } : {}) });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: code });
      await settle();
    };
    await inPage(() => document.querySelector("[data-file='agents']").focus());
    await press('Tab', 9);
    await press('Enter', 13);
    assert.deepEqual((await read()).picked, ['design']);
    for (let i = 0; i < 9 && !(await read()).focus; i++) await press('Tab', 9);
    await press('Enter', 13);
    assert.deepEqual((await read()).away, ['design']);
  });

  await check('the button that takes a file away is above the fold on a laptop', async () => {
    for (const width of [1280, 1440]) {
      await open(width, 780);
      for (const request of ['button', 'colour', 'review']) {
        await ask(request);
        await sleep(200);
        const bottom = await inPage(() => document.querySelector('[data-toggle]').getBoundingClientRect().bottom);
        assert.ok(bottom < 780, `${width}, ${request}: ends at ${Math.round(bottom)}`);
      }
    }
  });

  await check('on a phone, that button and the result fit on one screen, above the fold or not', async () => {
    await open(390, 844, { touch: true });
    for (const [request, file] of [['button', 'agents'], ['button', 'design'], ['button', 'button'], ['colour', 'agents'], ['colour', 'design']]) {
      await ask(request);
      await pick(file);
      const height = await inPage(() => document.querySelector('[data-outcome]').getBoundingClientRect().bottom - document.querySelector('[data-toggle]').getBoundingClientRect().top);
      assert.ok(height < 700, `${file}: ${Math.round(height)}`);
    }
  });

  for (const [width, height, large] of [[1440, 780], [1920, 1000], [1180, 800], [1024, 768], [768, 1000], [390, 844], [320, 700], [390, 844, true]]) {
    await check(`the line meets its files and nothing is cut at ${width}${large ? ', text at 200%' : ''}`, async () => {
      await open(width, height, { touch: width < 700 });
      if (large) await evaluate(`document.documentElement.style.fontSize = '200%'`);
      for (const [request, away] of [['button', null], ['button', 'design'], ['button', 'agents'], ['colour', null], ['colour', 'design'], ['review', null], ['review', 'review'], ['review', 'agents']]) {
        await ask(request);
        if (away) {
          await pick(away);
          await toggle();
        }
        await sleep(180);
        const found = await inPage(() => {
          const path = document.querySelector('[data-path]');
          const m = path.getScreenCTM();
          const d = path.getAttribute('d');
          const length = d ? path.getTotalLength() : 0;
          const points = Array.from({ length: length ? Math.ceil(length) + 1 : 0 }, (_, i) => path.getPointAtLength(i).matrixTransform(m));
          const middle = (el) => { const { x, y, width, height } = el.getBoundingClientRect(); return [x + width / 2, y + height / 2]; };
          const missed = [...document.querySelectorAll('[data-order]:not([data-order=""]) [data-number]')].filter((el) => {
            const [x, y] = middle(el);
            return !points.some((p) => Math.hypot(p.x - x, p.y - y) < 1.5);
          }).length;
          const words = [...document.querySelectorAll('.files :is(h1, h2, p, dt, dd, .name, .about, .button)')].filter((el) => el.checkVisibility() && !el.closest('.sr-only')).flatMap((el) => {
            const range = document.createRange();
            range.selectNodeContents(el);
            return [...range.getClientRects()];
          });
          const over = points.filter((p) => words.some((r) => p.x > r.left && p.x < r.right && p.y > r.top + 3 && p.y < r.bottom - 3)).length;
          const cut = [...document.querySelectorAll('.files *:not(svg *, .sr-only)')].filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1).map((el) => el.className || el.tagName);
          return { missed, over, cut, wide: Math.max(0, document.documentElement.scrollWidth - innerWidth) };
        });
        assert.deepEqual(found, { missed: 0, over: 0, cut: [], wide: 0 }, `${request}, ${away} away`);
      }
    });
  }

  assert.deepEqual(errors, []);
  if (failed) throw new Error(`${failed} failed`);
  console.log('all passed');
}, { path: '/experiments/design-system-files', ready: '[data-files][data-ready]' });
