// Making the folder together: every action, wrong names, going back, and whether all of it fits.
// Parts: use, then one or more widths, as in `node page.mjs 1440 320`.
import assert from 'node:assert/strict';
import { withPage } from '../canvas/chrome.mjs';

await withPage(async ({ send, open: visit, evaluate, errors, sleep }) => {
  const inPage = (fn, ...args) => evaluate(`(${fn})(...${JSON.stringify(args)})`);
  // Your place is kept for the visit, so every check starts a new one.
  const load = async (...how) => { await evaluate('try { Storage.prototype.setItem = () => {}; sessionStorage.clear(); } catch {}'); await visit(...how); };
  const parts = process.argv.slice(2);
  let failed = 0;
  const check = async (name, run) => {
    const part = /^(\w+):/.exec(name)[1];
    if (parts.length && !parts.includes(part)) return;
    try {
      await run();
      console.log('ok   ', name);
    } catch (error) {
      failed += 1;
      console.log('FAIL ', name, '\n     ', error.message);
    }
  };
  const click = async (selector) => {
    await inPage((selector) => [...document.querySelectorAll(selector)].find((el) => el.checkVisibility()).click(), selector);
    await sleep(80);
  };
  const type = async (text) => { await send('Input.insertText', { text }); };
  const press = async (key, code) => {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key, windowsVirtualKeyCode: code, ...(key === 'Enter' ? { text: '\r' } : {}) });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: code });
    await sleep(80);
  };
  const read = () => inPage(() => {
    const seen = (selector) => [...document.querySelectorAll(selector)].filter((el) => el.checkVisibility());
    const text = (selector) => seen(selector).map((el) => el.textContent.trim());
    return {
      title: text('[data-title]')[0], solid: text('.solid'), files: text('[data-open] .name'), numbers: text('.number').filter(Boolean),
      made: seen('[data-made]').map((el) => el.dataset.made)[0], file: text('[data-file-name]')[0], lines: text('[data-lines] li').filter(Boolean),
      marked: text('[data-lines] [data-added]'), problem: text('[data-problem]').join(''), panes: seen('[data-pane]').map((el) => el.dataset.pane),
      now: seen('[data-now]').map((el) => el.dataset.pane), done: seen('[data-actions] [data-state="done"]').length,
    };
  });
  /** What to press for each action, in order. A name is typed and created. */
  const WAY = ['[data-ask]', '[data-next]', 'my-site', '[data-open-folder]', 'AGENTS.md', '[data-add]', '[data-ask]', '[data-next]', 'DESIGN.md', '[data-add]', '[data-ask]', '[data-next]', '[data-add]', '[data-ask]', '[data-next]', 'components', '[data-add]', 'button.md', '[data-add]', '[data-ask]'];
  /** Part 2, from the end of part 1. */
  const MORE = ['[data-more]', '[data-ask]', '[data-next]', '[data-add]', '[data-add]', 'tokens.css', '[data-add]', '[data-ask]', '[data-next]',
    'src', '[data-add]', 'button.css', '[data-add]', '[data-ask]', '[data-next]', '[data-add]', 'review.md', '[data-add]', '[data-ask]'];
  const doIt = async (one) => {
    if (one.startsWith('[')) return click(one);
    await click('[data-new]');
    await type(one);
    await click('[data-create]');
  };

  await check('use: the opening leads to one thing to press, with only the folder and the AI', async () => {
    await load(1280, 780);
    assert.equal(await inPage(() => [...document.querySelectorAll('dt')].filter((el) => el.checkVisibility()).length), 5);
    assert.deepEqual((await read()).solid, ['Start']);
    await click('[data-start]');
    const now = await read();
    assert.deepEqual([now.title, now.solid, now.panes, now.now], ['Ask for a button', ['Ask the AI'], ['folder', 'ai'], ['ai']]);
  });

  await check('use: every moment has exactly one solid button, and it ends with the right button', async () => {
    const answers = [];
    for (const [i, one] of [...WAY, ...MORE].entries()) {
      const before = await read();
      assert.equal(before.solid.length, 1, `before ${i} (${one}): ${before.solid}`);
      await doIt(one);
      const now = await read();
      assert.equal(await inPage(() => document.activeElement.hasAttribute('data-title')), true, `focus after ${one}`);
      if (one === '[data-ask]') answers.push([now.made, now.numbers]);
      if (one === '[data-add]') assert.ok(now.marked.length, 'new lines are marked');
      const add = await inPage(() => { const el = document.querySelector('[data-add]'); return el.checkVisibility() && { label: el.textContent, todo: document.querySelector('[data-todo]').textContent }; });
      if (add) assert.ok(add.todo.includes(`press ${add.label}.`), 'the instructions and the button say the same');
    }
    assert.deepEqual(answers, [['nothing', []], ['blue', ['1']], ['blue', ['1']], ['red', ['1', '2']], ['right', ['1', '2', '3']], ['page-typed', ['1', '2', '3']], ['page-tokens', ['1', '2', '3', '4']], ['page-parts', ['1', '2', '3', '4', '5']], ['page-checked', ['1', '2', '3', '4', '5', '6']]]);
    const now = await read();
    assert.deepEqual([now.files, now.solid, now.done], [['AGENTS.md', 'DESIGN.md', 'button.md', 'tokens.css', 'button.css', 'review.md'], ['Download your folder'], 4]);
    await click("[data-open='DESIGN.md']");
    assert.match((await read()).lines.join(), /Main: --color-main/);
    assert.equal(await inPage(() => document.querySelector('[data-more]').checkVisibility()), false);
    await click('[data-back]');
    assert.deepEqual([(await read()).solid, (await read()).made], [['Ask again'], undefined]);
  });

  await check('use: the numbers go down in order, joined by one line, and the folder downloads', async () => {
    await load(1280, 780);
    await click('[data-start]');
    for (const one of WAY) await doIt(one);
    const { tops, lanes } = await inPage(() => ({
      tops: [...document.querySelectorAll('.number')].map((el) => el.getBoundingClientRect().top),
      lanes: [...document.querySelectorAll('.lane')].map((el) => { const { top, bottom } = el.getBoundingClientRect(); return [top, bottom, 'above' in el.dataset, 'below' in el.dataset]; }),
    }));
    assert.deepEqual(tops, [...tops].sort((a, b) => a - b));
    assert.deepEqual(lanes.map(([, , above, below]) => [above, below]), [[false, true], [true, true], [true, true], [true, false]]);
    lanes.slice(1).forEach(([top], i) => assert.ok(Math.abs(top - lanes[i][1]) < 1, 'no gap in the line'));
    const got = await inPage(async () => {
      const [makeUrl, { click }] = [URL.createObjectURL, HTMLAnchorElement.prototype];
      let blob, name;
      URL.createObjectURL = (one) => { blob = one; return makeUrl.call(URL, one); };
      HTMLAnchorElement.prototype.click = function () { name = this.download; };
      document.querySelector('[data-download]').click();
      HTMLAnchorElement.prototype.click = click;
      URL.createObjectURL = makeUrl;
      return { name, start: [...new Uint8Array(await blob.arrayBuffer()).slice(0, 2)] };
    });
    assert.deepEqual(got, { name: 'my-site.zip', start: [0x50, 0x4b] });
    await click('[data-again]');
    assert.deepEqual([(await read()).title, (await read()).files], ['Ask for a button', []]);
  });

  await check('use: part 2 is a choice, asks a new question, and crosses out the line that goes', async () => {
    await load(1280, 780);
    await click('[data-start]');
    for (const one of WAY) await doIt(one);
    const step = () => inPage(() => document.querySelector('[data-step-name]').textContent);
    const asked = () => inPage(() => document.querySelector('.chat [data-question]').textContent);
    assert.deepEqual([await step(), await asked()], ['Step 3 of 3: Give each part its own rules', 'Make a button for our site.']);
    await click('[data-more]');
    assert.deepEqual([await step(), await asked(), (await read()).solid], ['Step 4 of 6: Keep each value in one place', 'Build our booking page.', ['Ask the AI']]);
    for (const one of MORE.slice(1, 3)) await doIt(one);
    const old = () => inPage(() => [...document.querySelectorAll('[data-lines] del')].map((el) => [el.textContent, el.parentElement.nextElementSibling.textContent]));
    assert.deepEqual([await old(), (await read()).solid], [[['Main: #a63d24', 'Main: --color-main']], ['Change this line']]);
    await click('[data-add]');
    assert.deepEqual([await old(), (await read()).solid], [[], ['Add these lines']]);
    assert.ok((await read()).marked.includes('Main: --color-main'), 'what changed stays on screen');
  });

  await check('use: the measures are beside the page the AI made, each in line with its space', async () => {
    for (const [width, height] of [[1280, 780], [320, 700]]) {
      await load(width, height);
      for (const one of ['[data-start]', ...WAY, ...MORE]) await doIt(one);
      const rows = await inPage(() => [...document.querySelectorAll("[data-made='page-checked'] code")].map((code) => {
        const [a, b] = [code, code.previousElementSibling].map((el) => el.getBoundingClientRect());
        return { apart: a.left - b.right, off: Math.abs(a.top + a.height / 2 - b.top - b.height / 2) };
      }));
      assert.equal(rows.length, 5);
      for (const { apart, off } of rows) assert.ok(apart > 0 && off < 2, `${width}: ${apart} apart, ${off} off`);
    }
  });

  await check('use: the finished folder can be seen without the steps, and your own is still there after', async () => {
    const ALL = ['AGENTS.md', 'DESIGN.md', 'button.md', 'tokens.css', 'button.css', 'review.md'];
    const look = () => inPage(() => ({ about: [...document.querySelectorAll('.about')].filter((el) => el.checkVisibility() && el.textContent).length, step: document.querySelector('[data-step-name]').checkVisibility(), name: document.querySelector('[data-folder-name]').textContent }));
    await load(1280, 780);
    await click('[data-finished]');
    let now = await read();
    assert.deepEqual([now.title, now.solid, now.files, now.numbers, now.file], ['The finished folder', ['Make it step by step'], ALL, ['1', '2', '3', '4', '5', '6'], 'AGENTS.md']);
    assert.deepEqual(await look(), { about: 8, step: false, name: 'my-site' });
    await click("[data-open='review.md']");
    assert.match((await read()).lines.join(), /Before you finish/);
    await click('[data-return]');
    assert.deepEqual([(await read()).title, (await read()).files], ['Ask for a button', []]);
    // On a phone, the file you press comes into view.
    await load(390, 844, { touch: true });
    await click('[data-finished]');
    await click("[data-open='review.md']");
    assert.ok(await inPage(() => { const { top } = document.querySelector('[data-lines]').getBoundingClientRect(); return top > 0 && top < innerHeight - 100; }), 'the file is on screen');
    const gaps = await inPage(() => { const lanes = [...document.querySelectorAll('.lane')].map((el) => el.getBoundingClientRect()); return lanes.slice(1).map((one, i) => one.top - lanes[i].bottom); });
    assert.ok(gaps.every((gap) => Math.abs(gap) < 1), `gaps in the line: ${gaps}`);
    await load(1280, 780);
    await click('[data-start]');
    // From the middle of the steps, with a name of your own.
    for (const one of ['[data-ask]', '[data-next]', 'My system', '[data-open-folder]', 'AGENTS.md']) await doIt(one);
    const before = await read();
    await click('[data-finished]');
    assert.deepEqual([(await read()).files, (await read()).solid, (await look()).name], [ALL, ['Back to where you were'], 'My system']);
    await click('[data-return]');
    assert.deepEqual(await read(), before);
    assert.equal((await look()).about, 0);
  });

  await check('use: a name that has to be exact stands out, in the instructions and beside the field', async () => {
    await load(1280, 780);
    await click('[data-start]');
    for (const one of [...WAY, ...MORE]) {
      if (one.startsWith('[')) { await doIt(one); continue; }
      await click('[data-new]');
      const { name, size, body, rule } = await inPage(() => {
        const el = document.querySelector('[data-exact-name]');
        const px = (one) => parseFloat(getComputedStyle(one).fontSize);
        return { name: el.checkVisibility() && el.textContent, size: px(el), body: px(document.querySelector('[data-why]')), rule: document.querySelector('[data-rule]').textContent };
      });
      assert.equal(name, one);
      assert.ok(size > body * 1.2);
      assert.match(rule, one === 'my-site' ? /^Any name works/ : new RegExp(`^Exactly ${one}, .*${one === one.toLowerCase() ? 'small' : 'capital'} letters`));
      await type(one);
      await click('[data-create]');
    }
    assert.equal(await inPage(() => document.querySelector('[data-exact]').checkVisibility()), false);
  });

  await check('use: a wrong name says what to fix, and Escape and "Type it for me" work', async () => {
    await load(1280, 780);
    for (const one of ['[data-start]', ...WAY.slice(0, 2)]) await click(one);
    await doIt('My system');
    await click('[data-open-folder]');
    assert.equal(await inPage(() => document.querySelector('[data-which]').textContent), 'My system is open');
    await click('[data-new]');
    await type('agents.md');
    await press('Enter', 13);
    let now = await read();
    assert.match(now.problem, /capital letters/);
    assert.deepEqual([now.solid, now.files, await inPage(() => document.activeElement.matches('[data-name][aria-invalid="true"]'))], [['Create'], [], true]);
    await press('Escape', 27);
    now = await read();
    assert.deepEqual([now.solid, now.problem, await inPage(() => document.activeElement.matches('[data-new]'))], [['New file'], '', true]);
    await click('[data-new]');
    await click('[data-fill]');
    await press('Enter', 13);
    now = await read();
    assert.deepEqual([now.files, now.file, await inPage(() => document.querySelector('[data-folder-name]').textContent)], [['AGENTS.md'], 'AGENTS.md', 'My system']);
    // The words are one press away, and nothing is lost.
    await click('[data-words]');
    assert.deepEqual((await read()).solid, ['Keep going']);
    await click('[data-start]');
    assert.deepEqual((await read()).files, ['AGENTS.md']);
  });

  await check('more: a reload keeps your place, and Start again can be undone', async () => {
    await load(1280, 780);
    for (const one of ['[data-start]', '[data-ask]', '[data-next]', 'My system', '[data-open-folder]', 'AGENTS.md', '[data-add]', '[data-ask]']) await doIt(one);
    const before = await read();
    await visit(1280, 780);
    assert.deepEqual(await read(), before);
    assert.equal(await inPage(() => document.querySelector('[data-folder-name]').textContent), 'My system');
    await click('[data-again]');
    assert.deepEqual([(await read()).title, (await read()).files], ['Ask for a button', []]);
    await click('[data-undo]');
    assert.deepEqual(await read(), before);
    await click('[data-finished]');
    await visit(1280, 780);
    assert.deepEqual(await read(), before, 'looking at the finished folder is not your place');
    await click('[data-again]'); await click('[data-ask]');
    assert.equal(await inPage(() => document.querySelector('[data-undo]').checkVisibility()), false, 'once you go on, it goes');
    await inPage(() => { for (const key of Object.keys(sessionStorage)) sessionStorage.setItem(key, '{"at":999}'); });
    await visit(1280, 780);
    assert.deepEqual((await read()).solid, ['Start'], 'a place that can not be read is a new start');
  });

  await check('more: the opening says how long it is', async () => {
    await load(1280, 780);
    const says = await inPage(() => document.querySelector('.opening').innerText);
    await click('[data-start]');
    const actions = WAY.filter((one) => one !== '[data-next]').length;
    assert.ok(says.includes(`${actions} small actions, in 3 steps`), says);
    assert.match(says, /3 more steps/);
    assert.match(await inPage(() => document.querySelector('[data-step-name]').textContent), /^Step 1 of 3/);
  });

  await check('more: both endings lead to the other experiment', async () => {
    await load(1280, 780);
    const onward = () => inPage(() => { const el = document.querySelector('[data-onward]'); return el.checkVisibility() && [el.querySelector('a').textContent, el.querySelector('a').getAttribute('href')]; });
    await click('[data-start]');
    assert.equal(await onward(), false);
    for (const one of WAY) await doIt(one);
    const [title, href] = await onward();
    assert.equal(title, 'How motion works in CSS');
    assert.equal(await evaluate(`fetch('${href}').then((r) => r.ok)`), true);
    for (const one of MORE) await doIt(one);
    assert.ok(await onward());
  });

  await check('more: by keyboard, the button to press is one Tab away', async () => {
    await load(1280, 780);
    await click('[data-start]');
    const focused = () => inPage(() => ({ solid: document.activeElement.matches('.solid'), says: document.activeElement.textContent, seen: document.activeElement.getBoundingClientRect().width > 40 }));
    for (const one of [...WAY, ...MORE]) {
      await press('Tab', 9);
      let now = await focused();
      if (!now.solid && one !== '[data-more]') {
        assert.ok(now.seen && now.says.startsWith('Go to '), `${one}: ${JSON.stringify(now)}`);
        await press('Enter', 13);
        const there = await focused();
        assert.deepEqual([there.solid, now.says], [true, `Go to “${there.says}”`]);
        now = there;
      }
      await doIt(one);
    }
  });

  await check('more: All experiments is big enough to tap', async () => {
    await load(390, 844, { touch: true });
    const height = await inPage(() => document.querySelector('.experiment-detail__back a').getBoundingClientRect().height);
    assert.ok(height >= 40, `${height}`);
  });

  await check('use: it can all be done by keyboard', async () => {
    await load(1280, 780);
    await inPage(() => document.querySelector('[data-start]').focus());
    await press('Enter', 13);
    const solid = () => inPage(() => document.activeElement.matches('.solid'));
    for (const one of WAY) {
      for (let n = 0; n < 25 && !(await solid()); n++) await press('Tab', 9);
      assert.ok(await solid(), `reaches the button for ${one}`);
      await press('Enter', 13);
      if (one.startsWith('[')) continue;
      await type(one);
      await press('Enter', 13);
    }
    assert.equal((await read()).made, 'right');
  });

  for (const [width, height, large] of [[1440, 780], [1920, 1000], [1280, 780], [1024, 768], [768, 1000], [390, 844], [320, 700], [390, 844, true]]) {
    await check(`${width}${large ? 'large' : ''}: nothing is cut, and the thing to press is on screen`, async () => {
      await load(width, height, { touch: width < 700 });
      if (large) await evaluate(`document.documentElement.style.fontSize = '200%'`);
      await click('[data-finished]');
      await sleep(350);
      assert.deepEqual(await inPage(() => [...document.querySelectorAll('.folder *:not(svg *, .sr-only)')].filter((el) => el.checkVisibility() && el.clientWidth > 1 && el.scrollWidth > el.clientWidth + 1).map((el) => el.className || el.tagName)), [], 'the finished folder');
      await click('[data-return]');
      await click('[data-words]');
      for (const one of ['', '[data-start]', ...WAY, ...MORE]) {
        if (one) await doIt(one);
        await sleep(350);
        const found = await inPage(() => {
          const cut = [...document.querySelectorAll('.folder *:not(svg *, .sr-only)')].filter((el) => el.checkVisibility() && el.clientWidth > 1 && el.scrollWidth > el.clientWidth + 1).map((el) => el.className || el.tagName);
          return { cut, wide: Math.max(0, document.documentElement.scrollWidth - innerWidth) };
        });
        assert.deepEqual(found, { cut: [], wide: 0 }, `after ${one}`);
        if (width < 700 && !large && one === '[data-ask]') assert.ok(await inPage(() => [...document.querySelectorAll('[data-made]')].find((el) => el.checkVisibility()).getBoundingClientRect().bottom <= innerHeight + 1) || height < 740, 'what the AI made is on screen');
        const { bottom, top } = await inPage(() => { const { bottom, top } = [...document.querySelectorAll('.solid')].find((el) => el.checkVisibility()).getBoundingClientRect(); return { bottom, top }; });
        if (!large && height > 740) assert.ok(top >= 0 && bottom <= height, `after ${one}: the button is at ${Math.round(top)} to ${Math.round(bottom)}`);
      }
    });
  }

  assert.deepEqual(errors, []);
  if (failed) throw new Error(`${failed} failed`);
  console.log('all passed');
}, { path: '/experiments/build-a-folder-for-ai', ready: '[data-folder][data-ready]' });
