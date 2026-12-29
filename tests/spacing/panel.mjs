// Run after `npm run build`: node tests/spacing/panel.mjs [part of a check's name]
import assert from 'node:assert/strict';
import { withPage } from '../canvas/chrome.mjs';

const only = process.argv[2];
let failed = 0;

try {
  await withPage(async ({ send, evaluate, open, errors, sleep }) => {
    await send('Emulation.setFocusEmulationEnabled', { enabled: true }); // headless pages get no focus events otherwise
    const check = async (name, fn, { width = 1440, limitMs = 8000, ...options } = {}) => {
      if (only && !name.includes(only)) return;
      try {
        const startedAt = Date.now();
        await open(width, 900, options);
        await Promise.race([fn(), sleep(limitMs).then(() => { throw new Error(`No result after ${limitMs / 1000}s`); })]);
        console.log(`ok    ${name} (${Date.now() - startedAt} ms)`);
      } catch (error) {
        failed++;
        console.log(`FAIL  ${name}\n      ${error.message.split('\n').slice(0, 14).join('\n      ')}`);
      }
    };
    const inPage = (fn, ...args) => evaluate(`(${fn})(...${JSON.stringify(args)})`);
    const frames = () => evaluate('new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))');
    const until = async (fn, what) => {
      for (let i = 0; i < 150; i++) {
        const value = await fn();
        if (value) return value;
        await sleep(30);
      }
      throw new Error(`Never happened: ${what}`);
    };
    const CODES = { Tab: 9, Enter: 13, ' ': 32, Escape: 27, End: 35, Home: 36, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
    const key = async (name, modifiers = 0) => {
      const text = name === 'Enter' ? '\r' : name === ' ' ? ' ' : undefined;
      const common = { key: name, modifiers, windowsVirtualKeyCode: CODES[name] ?? name.toUpperCase().charCodeAt(0) };
      await send('Input.dispatchKeyEvent', { type: 'keyDown', text, ...common });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', ...common });
      await frames();
    };
    const text = (selector) => inPage((s) => document.querySelector(s)?.textContent.trim().replace(/\s+/g, ' ') ?? null, selector);
    const click = async (action) => {
      await inPage((a) => document.querySelector(`button[data-action="${a}"]`).click(), action);
      await frames();
    };
    const rows = () => inPage(() => [...document.querySelectorAll('[data-row]')].map((row) => {
      const slider = row.querySelector('input');
      return { name: slider?.getAttribute('aria-label') ?? null, value: slider?.getAttribute('aria-valuetext') ?? null, off: row.hasAttribute('data-off'), text: row.textContent.replace(/\s+/g, ' ') };
    }));
    const css = (selector, prop) => inPage((s, p) => {
      const { doc } = window.spacing.app.state.get().frame;
      return doc.defaultView.getComputedStyle(doc.querySelector(s)).getPropertyValue(p);
    }, selector, prop);
    const load = async (html, css) => {
      await inPage((h, c) => window.spacing.app.load(h, c), html, css);
      await frames();
    };
    const type = async (selector, value) => {
      await inPage((s, v) => {
        const field = document.querySelector(s);
        field.focus();
        field.value = v;
        field.dispatchEvent(new Event('input', { bubbles: true }));
        field.dispatchEvent(new Event('change', { bubbles: true }));
      }, selector, value);
      await frames();
    };
    const focused = () => inPage(() => { const e = document.activeElement; return e.getAttribute('aria-label') ?? e.dataset.action ?? e.id ?? ''; });
    const tabTo = async (name) => {
      for (let i = 0; i < 40; i++) {
        if ((await focused()) === name) return;
        await key('Tab');
      }
      throw new Error(`Tab never reached ${name}`);
    };
    const stubClipboard = (works) => inPage((works) => {
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { if (!works) throw new Error('no'); window.copied = t; } } });
    }, works);

    await check('first view: the sample, a count that matches the list, Fix all and Copy CSS', async () => {
      const off = (await rows()).filter((r) => r.off).length;
      assert.equal(off, 4);
      assert.equal(await text('[data-count]'), '4 values off the scale');
      const visible = await inPage(() => ['fix', 'copy'].map((a) => document.querySelector(`button[data-action="${a}"]`).getBoundingClientRect()).every((r) => r.width > 0 && r.bottom <= innerHeight));
      assert.ok(visible);
      assert.deepEqual(errors, []);
    });

    for (const width of [1440, 390]) {
      await check(`${width}px: the title and explanation come first, in the side panel or above the card`, async () => {
        const r = await inPage(() => {
          const [title, intro, stage, panel] = ['h1', '[data-intro]', '[data-stage]', '[data-panel]'].map((s) => document.querySelector(s)?.getBoundingClientRect());
          return !!title && !!intro && title.width > 100 && intro.top >= title.bottom - 1 && intro.bottom <= panel.top && (innerWidth > 1008 ? title.left >= stage.right && title.top < stage.top + 60 : intro.bottom <= stage.top);
        });
        assert.equal(r, true);
        assert.match(await text('[data-intro]'), /spacing scale/);
      }, { width });
    }

    await check('sliders: names, values, arrows, Home and End, and the element is outlined', async () => {
      assert.deepEqual((await rows())[0], { name: 'Card, padding', value: '18 pixels, off the scale', off: true, text: (await rows())[0].text });
      await inPage(() => document.querySelector('[data-row] input').focus());
      await frames();
      assert.equal(await inPage(() => { const e = document.querySelector('[data-element]'); return !!e && !e.hidden; }), true);
      const values = [];
      for (const name of ['ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End']) {
        await key(name);
        values.push(await css('.card', 'padding-left'));
      }
      assert.deepEqual(values, ['24px', '24px', '16px', '0px', '24px']);
      assert.equal((await rows())[0].value, '24 pixels, on the scale');
    });

    await check('a value with no handle is plain text with the reason', async () => {
      await load('<ul class="b"><li>x</li></ul>', '.b{margin:0}');
      const [row] = await rows();
      assert.equal(row.name, null);
      assert.match(row.text, /B.*padding left.*Can’t find the rule that sets this/);
    });

    await check('a shared value says what else it changes, before it changes', async () => {
      await load('<p class="a">1</p><p class="a">2</p><p class="a">3</p>', '.a{padding:18px 0 0}');
      assert.equal((await rows()).length, 1);
      assert.match((await rows())[0].text, /Also changes 2 others/);
    });

    await check('fixed, undone, redone and copied with only the keyboard', async () => {
      await stubClipboard(true);
      await tabTo('fix');
      await key('Enter');
      assert.equal(await text('[data-count]'), '1 value off the scale');
      assert.deepEqual([await css('.card', 'padding-top'), await css('.card', 'row-gap'), await css('.actions', 'column-gap')], ['16px', '12px', '8px']);
      await until(async () => (await text('[data-status]')) === 'Fixed 3. Skipped 1: --card-gap.', 'the announcement');
      await tabTo('Facts, column gap');
      await key('ArrowRight');
      assert.equal(await text('[data-count]'), 'Everything is on the scale');
      await key('z', 2);
      await key('z', 2);
      assert.equal(await text('[data-count]'), '4 values off the scale');
      await key('z', 2 + 8);
      await key('z', 2 + 8);
      assert.equal(await text('[data-count]'), 'Everything is on the scale');
      await key('Tab', 8);
      await inPage(() => document.activeElement.blur());
      await tabTo('copy');
      await key('Enter');
      const copied = await until(() => inPage(() => window.copied), 'a copy');
      assert.match(copied, /\.card \{\s+padding: 16px;\s+gap: 12px;/);
      assert.match(copied, /\.facts \{\s+column-gap: 12px;/);
    });

    await check('undo does not fire inside a text field', async () => {
      await click('fix');
      await inPage(() => document.querySelector('#spacing-scale').focus());
      await key('z', 2);
      assert.equal(await css('.card', 'padding-top'), '16px');
    });

    await check('a change is announced once the keys settle', async () => {
      await inPage(() => document.querySelector('[data-row] input').focus());
      await key('ArrowLeft');
      await key('ArrowLeft');
      assert.notEqual(await text('[data-status]'), 'Card, padding: 12 pixels. 3 values off the scale.');
      await until(async () => (await text('[data-status]')) === 'Card, padding: 12 pixels. 3 values off the scale.', 'the announcement');
    });

    await check('the scale: a new one applies, a bad entry is named and the last good one stays', async () => {
      await type('#spacing-scale', '--space-1: 10px; --space-2: 18px');
      assert.equal(await text('[data-count]'), '3 values off the scale'); // gap 14, and the buttons' 8 and 16
      await type('#spacing-scale', '10 twelve 18');
      assert.match(await text('[data-scale-error]'), /twelve/);
      assert.equal(await inPage(() => document.querySelector('#spacing-scale').getAttribute('aria-invalid')), 'true');
      assert.equal(await text('[data-count]'), '3 values off the scale');
      await type('#spacing-scale', '');
      assert.match(await text('[data-scale-error]'), /at least one/);
      await click('fix');
      assert.match(await text('[data-changes]'), /var\(--space-/);
      assert.deepEqual(errors, []);
    });

    await check('the code dialog: warns about lost changes, refuses empty code, applies', async () => {
      await click('fix');
      await click('edit');
      assert.equal(await inPage(() => document.querySelector('dialog').open), true);
      assert.match(await text('[data-lost]'), /3 changes/);
      await type('#spacing-html', '  ');
      await click('apply');
      assert.equal(await inPage(() => document.querySelector('dialog').open), true);
      assert.match(await text('[data-code-error]'), /HTML/);
      await type('#spacing-html', '<div className="a">x</div>');
      await type('#spacing-css', '.a{padding:18px}');
      await click('apply');
      assert.equal(await inPage(() => document.querySelector('dialog').open), false);
      await until(async () => /className to class/.test(await text('[data-notes]')), 'the JSX note');
      assert.equal(await text('[data-count]'), 'No padding or gap found');
      assert.deepEqual(errors, []);
    });

    await check('Tailwind code gets a note, and Copy CSS still works', async () => {
      await stubClipboard(true);
      await load('<div class="p-[18px]">x</div>', String.raw`@layer utilities{.p-\[18px\]{padding:18px}}`);
      assert.match(await text('[data-notes]'), /Tailwind/);
      await click('fix');
      await click('copy');
      assert.match(await until(() => inPage(() => window.copied), 'a copy'), /@layer utilities/);
    });

    await check('long checks show progress, and Stop keeps the earlier component', async () => {
      const before = await css('.card', 'padding-top');
      await inPage(() => {
        const html = Array.from({ length: 400 }, () => '<p class="r">x</p>').join('');
        const css = Array.from({ length: 1500 }, (_, i) => `.r{padding:${i}px}`).join('');
        window.loading = window.spacing.app.load(html, css);
      });
      await until(() => inPage(() => !document.querySelector('[data-progress]').hidden), 'progress');
      await click('stop');
      await inPage(() => window.loading);
      await frames();
      assert.equal(await inPage(() => document.querySelector('[data-progress]').hidden), true);
      assert.equal(await css('.card', 'padding-top'), before);
      assert.equal((await rows()).length, 6);
      assert.equal(await inPage(() => document.querySelectorAll('[data-layer] iframe').length), 1);
      assert.match(await text('[data-status]'), /Stopped/);
      assert.deepEqual(errors, []);
    });

    await check('clipboard refused: the CSS is selected, with a message', async () => {
      await stubClipboard(false);
      await click('fix');
      await click('copy');
      await until(async () => /Ctrl|⌘|Cmd/.test(await text('[data-status]')), 'the message');
      const selected = await inPage(() => { const e = document.activeElement; return e.value.slice(e.selectionStart, e.selectionEnd); });
      assert.match(selected, /\.card \{/);
    });

    await check('the width is checked again, and kept between 240 and 1440', async () => {
      await type('#spacing-width', '5000');
      await until(async () => (await inPage(() => window.spacing.app.state.get().width)) === 1440, 'the width');
      assert.equal(await inPage(() => document.querySelector('#spacing-width').value), '1440');
      await until(async () => (await rows()).length === 6, 'the list');
    });

    await check('a drag on the canvas ends up in the list', async () => {
      const from = await inPage(() => {
        const r = [...document.querySelectorAll('[data-area]')].find((e) => /^gap 14/.test(e.textContent)).getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      });
      const mouse = (type, y, buttons) => send('Input.dispatchMouseEvent', { type, x: from.x, y, button: 'left', buttons, clickCount: 1 });
      await mouse('mousePressed', from.y, 1);
      await mouse('mouseMoved', from.y + 24, 1);
      await mouse('mouseReleased', from.y + 24, 0);
      await until(async () => (await rows())[1].value === '24 pixels, on the scale', 'the new value');
      assert.match(await text('[data-changes]'), /14px.*24px/);
    });

    for (const width of [320, 390, 768]) {
      await check(`${width}px: nothing overflows, the panel is below, targets are 44px`, async () => {
        const r = await inPage(() => {
          const stage = document.querySelector('[data-stage]').getBoundingClientRect();
          const panel = document.querySelector('[data-panel]').getBoundingClientRect();
          const small = [...document.querySelectorAll(':is([data-panel], [data-view]) :is(button, input, textarea)')]
            .filter((e) => e.checkVisibility()).map((e) => [e.dataset.action ?? e.id, e.getBoundingClientRect()])
            .filter(([, b]) => b.height < 43.9 || b.width < 43.9).map(([name]) => name);
          const scale = document.querySelector('#spacing-scale');
          return { cut: scale.scrollHeight - scale.clientHeight, overflow: document.documentElement.scrollWidth - innerWidth, below: panel.top >= stage.bottom - 1, small };
        });
        assert.deepEqual(r, { cut: 0, overflow: 0, below: true, small: [] });
      }, { width, touch: true });
    }

    await check('forced colours: off-scale values are still marked', async () => {
      await send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] });
      try {
        assert.notEqual(await inPage(() => getComputedStyle(document.querySelector('[data-area][data-off]')).backgroundImage), 'none');
        assert.match((await rows())[0].text, /off scale/);
      } finally {
        await send('Emulation.setEmulatedMedia', { features: [] });
      }
    });

    for (const width of [1440, 320]) {
      await check(`${width}px: Center brings a lost card back, and the zoom buttons work`, async () => {
        const camera = () => inPage(() => window.spacing.app.state.get().camera);
        const inView = () => inPage(() => {
          const [card, stage, bar] = ['[data-layer] iframe', '[data-stage]', '[data-view]'].map((s) => document.querySelector(s).getBoundingClientRect());
          return card.left >= stage.left && card.right <= stage.right && card.top >= stage.top && card.bottom <= bar.top && bar.left >= stage.left && bar.right <= stage.right;
        });
        assert.equal(await inView(), true);
        const start = await camera();
        await inPage(() => window.spacing.app.state.set({ camera: { x: -5000, y: 3000, zoom: 3 } }));
        await frames();
        assert.equal(await inView(), false);
        // A real press, because the canvas under it listens for presses too.
        const at = await inPage(() => { const r = document.querySelector('button[data-action="center"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
        for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, ...at, button: 'left', clickCount: 1 });
        await sleep(300);
        assert.equal(await inView(), true);
        assert.deepEqual(await camera(), start);
        await click('zoomIn');
        await sleep(300);
        assert.ok((await camera()).zoom > start.zoom);
        await click('center');
        await sleep(300);
        await inPage(() => { const b = document.querySelector('button[data-action="zoomOut"]'); b.click(); b.click(); });
        await sleep(300);
        assert.ok(Math.abs((await camera()).zoom - start.zoom / 1.25 ** 2) < 0.001, 'quick presses add up');
        await click('zoomOut');
        await click('zoomReset');
        await sleep(300);
        assert.equal((await camera()).zoom, 1);
        assert.match(await text('button[data-action="zoomReset"]'), /100%/);
      }, { width });
    }

    // ---- Found by the final review

    await check('review: fixing padding leaves a later padding-inline alone, and the copied CSS agrees', async () => {
      await stubClipboard(true);
      await load('<div class="a">x</div>', '.a{padding:18px;padding-inline:12px}');
      await click('fix');
      assert.equal(await css('.a', 'padding'), '16px 12px');
      await click('copy');
      const copied = await until(() => inPage(() => window.copied), 'a copy');
      assert.match(copied, /\.a \{\s+padding: 16px;\s+\}/);
      await click('undo');
      assert.equal(await css('.a', 'padding'), '18px 12px');
      await click('redo');
      assert.equal(await css('.a', 'padding'), '16px 12px');
    });

    await check('review: tokens in use survive a new scale', async () => {
      await load('<div class="a">x</div>', '.a{padding:18px}');
      await type('#spacing-scale', '--s-2: 8px; --s-4: 16px');
      await click('fix');
      assert.equal(await css('.a', 'padding'), '16px');
      await type('#spacing-scale', '4 8 12 24');
      assert.equal(await css('.a', 'padding'), '16px');
      assert.equal(await text('[data-count]'), '1 value off the scale');
      await type('#spacing-scale', '--s-4: 20px');
      assert.equal(await css('.a', 'padding'), '20px');
    });

    await check('review: one declaration with different sizes is off the scale if any of them is', async () => {
      await load('<p class="b" style="font-size:16px">x</p><p class="b" style="font-size:18px">x</p>', '.b{padding:1em}');
      assert.equal(await text('[data-count]'), '1 value off the scale');
      const [row] = await rows();
      assert.match(row.text, /16–18px/);
      assert.equal(row.value, '16 to 18 pixels, off the scale');
    });

    await check('review: the canvas counts elements that share only some sides', async () => {
      await load('<div class="c">1</div><div class="c n">2</div>', '.c{padding:18px}.c.n{padding-top:0}');
      const label = await inPage(async () => {
        const { state } = window.spacing.app;
        const value = state.get().values.find((v) => v.prop === 'padding-top');
        state.set({ activeId: value.id });
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        return { text: document.querySelector(`[data-area="${value.id}"]`).textContent, outlined: [...document.querySelectorAll('[data-shared]')].filter((e) => !e.hidden).length };
      });
      assert.match(label.text, /Also changes 1 other/);
      assert.equal(label.outlined, 1);
    });

    await check('review: the body is checked too', async () => {
      await load('<p>x</p><p>y</p>', 'body{padding:18px;display:flex;gap:14px}p{margin:0}');
      assert.deepEqual((await rows()).map((r) => r.name), ['Body, padding', 'Body, gap']);
      await load('<div class="a">x</div>', 'body, .a{padding:18px}');
      assert.match((await rows())[0].text, /Also changes 1 other/);
    });

    await check('review: the frame is as tall as the page needs, and stops growing', async () => {
      const height = () => inPage(() => window.spacing.app.state.get().frame.element.offsetHeight);
      await load('<div class="t">x</div>', 'html,body{height:100%}.t{height:900px}');
      assert.ok((await height()) >= 900, `cut off at ${await height()}`);
      await load('<div class="a">x</div>', '.a{min-height:100vh;padding:18px}');
      const first = await height();
      await sleep(500);
      assert.equal(await height(), first);
      assert.ok(first > 300 && first < 900, `${first}px`);
      await load('<div class="m">x</div>', '.m{position:fixed;top:40px;left:0;height:200px;padding:18px}');
      assert.ok((await height()) >= 240, `modal cut off at ${await height()}`);
      await load('<div class="a">x</div>', '.a{height:100px;padding:18px}');
      assert.equal(await height(), 136);
    });

    const slow = (rules) => [Array.from({ length: 400 }, () => '<p class="r">x</p>').join(''), Array.from({ length: rules }, (_, i) => `.r{padding:${i % 40}px}`).join('') + '.r{padding:18px}'];

    await check('review: a scale entered while code loads is the one that counts', async () => {
      await inPage((h, c) => { window.loading = window.spacing.app.load(h, c); }, ...slow(20));
      await sleep(150);
      await type('#spacing-scale', '5 10 18');
      await inPage(() => window.loading);
      await frames();
      assert.deepEqual(await inPage(() => window.spacing.app.state.get().tokens.map((t) => t.px)), [0, 5, 10, 18]);
      assert.equal(await text('[data-count]'), 'Everything is on the scale');
    });

    await check('review: a stopped width check says so, and can be done again', async () => {
      await load(...slow(35));
      await type('#spacing-width', '500');
      assert.equal(await text('[data-count]'), 'Checking…');
      await until(() => inPage(() => !document.querySelector('[data-progress]').hidden), 'progress');
      await click('stop');
      await sleep(150);
      await frames();
      assert.equal(await text('[data-count]'), 'Not checked at this width');
      assert.match(await text('[data-status]'), /Stopped/);
      await click('retry');
      await until(async () => (await text('[data-count]')) === '1 value off the scale', 'the second check');
    }, { limitMs: 20_000 });

    await check('review: one slider drag is one undo step', async () => {
      const r = await inPage(() => {
        const slider = document.querySelector('[data-row] input');
        const { x, y, width, height } = slider.getBoundingClientRect();
        return { x: x + 8, y: y + height / 2, w: width - 16 };
      });
      const at = (px) => r.x + (px / 24) * r.w;
      const mouse = (type, px, buttons) => send('Input.dispatchMouseEvent', { type, x: at(px), y: r.y, button: 'left', buttons, clickCount: 1 });
      await mouse('mousePressed', 18, 1);
      for (const px of [16, 14, 12, 10, 8, 6, 4]) {
        await mouse('mouseMoved', px, 1);
        await frames();
      }
      await mouse('mouseReleased', 4, 0);
      await frames();
      assert.equal(await css('.card', 'padding-top'), '4px');
      await click('undo');
      assert.equal(await css('.card', 'padding-top'), '18px');
      assert.equal(await inPage(() => window.spacing.app.state.get().edits.canUndo()), false);
    });

    await check('review: Stop keeps the pasted code for another try', async () => {
      const [html, styles] = slow(1500);
      await click('edit');
      await type('#spacing-html', html);
      await type('#spacing-css', styles);
      await click('apply');
      await until(() => inPage(() => !document.querySelector('[data-progress]').hidden), 'progress');
      await click('stop');
      await sleep(100);
      await click('edit');
      assert.equal(await inPage(() => document.querySelector('#spacing-css').value.length), styles.length);
    });

    await check('no errors at the end', async () => assert.deepEqual(errors, []));
  }, { path: '/experiments/spacing#test', ready: '[data-spacing-ready]', limitMs: 100_000 });
} catch (error) {
  failed++;
  console.log(`FAIL  ${error.message}`);
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
