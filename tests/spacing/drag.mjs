// Run after `npm run build`: node tests/spacing/drag.mjs [part of a check's name]
import assert from 'node:assert/strict';
import { withPage } from '../canvas/chrome.mjs';

const only = process.argv[2];
let failed = 0;

try {
  await withPage(async ({ send, evaluate, open, errors, sleep }) => {
    const check = async (name, fn, options) => {
      if (only && !name.includes(only)) return;
      try {
        await open(1440, 900, options);
        await Promise.race([fn(), sleep(8000).then(() => { throw new Error('No result after 8s'); })]);
        console.log(`ok    ${name}`);
      } catch (error) {
        failed++;
        console.log(`FAIL  ${name}\n      ${error.message.split('\n').slice(0, 14).join('\n      ')}`);
      }
    };
    const inPage = (fn, ...args) => evaluate(`(${fn})(...${JSON.stringify(args)})`);
    const frames = (n = 2) => evaluate(`new Promise((done) => { let n = ${n}; const next = () => (n-- ? requestAnimationFrame(next) : done()); next(); })`);
    const settle = () => sleep(220).then(() => frames());

    const css = (selector, prop) => inPage((s, p) => {
      const { doc } = window.spacing.app.state.get().frame;
      return doc.defaultView.getComputedStyle(doc.querySelector(s)).getPropertyValue(p);
    }, selector, prop);
    /** The middle of a drawn area, on the screen. */
    const area = (selector, prop, index = 0) => inPage((s, p, i) => {
      const { frame, values } = window.spacing.app.state.get();
      const value = values.find((v) => v.element === frame.doc.querySelector(s) && v.prop === p);
      const drawn = [...document.querySelectorAll(`[data-area="${value?.id}"]`)].filter((e) => !e.hidden)[i];
      if (!drawn) return null;
      const r = drawn.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, left: r.x, top: r.y, locked: 'locked' in drawn.dataset, label: drawn.textContent };
    }, selector, prop, index);
    const mouse = (type, x, y, extra = {}) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, ...extra });
    const hover = (x, y) => send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    const key = (name, modifiers = 0) => send('Input.dispatchKeyEvent', { type: 'keyDown', key: name, modifiers });
    const touch = (type, points) => send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
    const canUndo = () => inPage(() => window.spacing.app.state.get().edits.canUndo());
    const undo = () => inPage(() => window.spacing.app.state.get().edits.undo());
    const load = (html, css) => inPage((h, c) => window.spacing.app.load(h, c), html, css);
    const setZoom = async (zoom) => {
      await inPage((zoom) => window.spacing.app.state.set({ camera: { x: 60, y: 40, zoom } }), zoom);
      await frames();
    };
    /** Largest distance between a drawn area and the space it stands for, in screen pixels. */
    const drift = () => inPage(() => {
      const { frame, values, camera } = window.spacing.app.state.get();
      const stage = document.querySelector('[data-stage]').getBoundingClientRect();
      let worst = 0;
      for (const v of values.filter((v) => v.prop === 'row-gap')) {
        const kids = [...v.element.children].map((e) => e.getBoundingClientRect());
        const drawn = [...document.querySelectorAll(`[data-area="${v.id}"]`)].filter((e) => !e.hidden).map((e) => e.getBoundingClientRect());
        drawn.forEach((d, i) => {
          worst = Math.max(worst, Math.abs(d.top - stage.top - (kids[i].bottom * camera.zoom + camera.y)), Math.abs(d.bottom - stage.top - (kids[i + 1].top * camera.zoom + camera.y)));
        });
      }
      return frame ? worst : -1;
    });

    await check('starts with the sample, its areas in place', async () => {
      assert.deepEqual([await css('.card', 'padding'), await css('.card', 'row-gap')], ['18px', '14px']);
      assert.ok(await area('.card', 'padding-top'));
      assert.ok(await area('.card', 'row-gap', 2));
      assert.ok((await drift()) < 1);
      assert.match((await area('.card', 'row-gap')).label, /gap 14.*off scale/);
      assert.deepEqual(errors, []);
    });

    await check('a drag moves the real elements through scale values only, and is one undo step', async () => {
      const from = await area('.card', 'row-gap');
      const zoom = await inPage(() => window.spacing.app.state.get().camera.zoom);
      await inPage(() => {
        window.seen = new Set();
        const { edits, values } = window.spacing.app.state.get();
        const { source } = values.find((v) => v.prop === 'row-gap');
        edits.subscribe(() => window.seen.add(source.style.getPropertyValue('row-gap')));
      });
      await mouse('mousePressed', from.x, from.y);
      for (let i = 1; i <= 12; i++) await mouse('mouseMoved', from.x, from.y + i * zoom);
      await frames();
      await mouse('mouseReleased', from.x, from.y + 12 * zoom);
      await settle();
      assert.equal(await css('.card', 'row-gap'), '24px');
      assert.deepEqual(await inPage(() => [...window.seen]), ['16px', '24px']);
      assert.ok((await drift()) < 1);
      await undo();
      await settle();
      assert.equal(await css('.card', 'row-gap'), '14px');
      assert.equal(await canUndo(), false);
      assert.ok((await drift()) < 1);
    });

    await check('Alt allows a whole pixel off the scale', async () => {
      await setZoom(1);
      const from = await area('.card', 'row-gap');
      await mouse('mousePressed', from.x, from.y);
      await mouse('mouseMoved', from.x, from.y + 5, { modifiers: 1 });
      await mouse('mouseReleased', from.x, from.y + 5, { modifiers: 1 });
      await settle();
      assert.equal(await css('.card', 'row-gap'), '19px');
    });

    for (const zoom of [0.5, 1, 2]) {
      await check(`the third gap stays under the pointer at zoom ${zoom}`, async () => {
        await setZoom(zoom);
        const from = await area('.card', 'row-gap', 2);
        const to = from.y + 30 * zoom; // the third gap moves 3 px for each px of gap
        await mouse('mousePressed', from.x, from.y);
        await mouse('mouseMoved', from.x, to, { modifiers: 1 });
        await settle();
        const now = await area('.card', 'row-gap', 2);
        assert.equal(await css('.card', 'row-gap'), '24px');
        assert.ok(to >= now.top - 1 && to <= now.top + now.h + 1, `pointer ${to}, gap ${now.top} to ${now.top + now.h}`);
        await mouse('mouseReleased', from.x, to);
      });
    }

    await check('padding: down, right and outwards make it bigger, and left does for the right side', async () => {
      await setZoom(1);
      for (const [prop, dx, dy] of [['padding-top', 0, 8], ['padding-left', 8, 0], ['padding-right', -8, 0], ['padding-bottom', 0, 8]]) {
        const from = await area('.card', prop);
        await mouse('mousePressed', from.x, from.y);
        await mouse('mouseMoved', from.x + dx, from.y + dy, { modifiers: 1 });
        await mouse('mouseReleased', from.x + dx, from.y + dy, { modifiers: 1 });
        await settle();
        assert.equal(await css('.card', prop), '26px', prop);
        await undo();
        await settle();
      }
    });

    await check('values glide, and the areas follow on every frame', async () => {
      await setZoom(1);
      const from = await area('.card', 'row-gap');
      await mouse('mousePressed', from.x, from.y);
      await mouse('mouseMoved', from.x, from.y + 10);
      const seen = await inPage(async () => {
        const { frame, values } = window.spacing.app.state.get();
        const v = values.find((v) => v.prop === 'row-gap');
        const out = [];
        const start = performance.now();
        while (performance.now() - start < 200) {
          await new Promise(requestAnimationFrame);
          await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); // after the draw
          const gap = parseFloat(frame.doc.defaultView.getComputedStyle(v.element).rowGap);
          const drawn = document.querySelector(`[data-area="${v.id}"]`).getBoundingClientRect().height;
          out.push([gap, Math.abs(drawn - gap)]);
        }
        return out;
      });
      await mouse('mouseReleased', from.x, from.y + 10);
      assert.ok(seen.some(([gap]) => gap > 14.2 && gap < 23.8), `no value in between: ${seen.map(([g]) => g)}`);
      assert.ok(Math.max(...seen.map(([, off]) => off)) < 1, 'an area fell behind');
      assert.equal(seen.at(-1)[0], 24);
    });

    await check('with reduced motion there is no glide', async () => {
      await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
      try {
        await setZoom(1);
        const from = await area('.card', 'row-gap');
        await mouse('mousePressed', from.x, from.y);
        await mouse('mouseMoved', from.x, from.y + 10);
        assert.equal(await css('.card', 'row-gap'), '24px');
        await mouse('mouseReleased', from.x, from.y + 10);
      } finally {
        await send('Emulation.setEmulatedMedia', { features: [] });
      }
    });

    const interruptions = {
      Escape: () => key('Escape'),
      'undo in the middle': () => key('z', 2),
      'the window losing focus': () => inPage(() => { window.dispatchEvent(new Event('blur')); }),
      'pointercancel': () => inPage(() => { document.querySelector('[data-stage]').dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, bubbles: true })); }),
      'a new width': () => inPage(() => window.spacing.app.setWidth(500)),
    };
    for (const [name, interrupt] of Object.entries(interruptions)) {
      await check(`interrupted by ${name}: the value goes back, with no undo step`, async () => {
        const from = await area('.card', 'row-gap');
        await mouse('mousePressed', from.x, from.y);
        await mouse('mouseMoved', from.x, from.y + 20);
        await settle();
        assert.notEqual(await css('.card', 'row-gap'), '14px');
        await interrupt();
        await mouse('mouseMoved', from.x, from.y + 30);
        await mouse('mouseReleased', from.x, from.y + 30);
        await settle();
        assert.equal(await css('.card', 'row-gap'), '14px');
        assert.equal(await canUndo(), false);
      });
    }

    await check('interrupted by new code: the old change is dropped and history starts empty', async () => {
      const from = await area('.card', 'row-gap');
      await mouse('mousePressed', from.x, from.y);
      await mouse('mouseMoved', from.x, from.y + 20);
      await load('<div class="card"><p>a</p><p>b</p></div>', '.card{display:grid;gap:9px}p{margin:0}');
      await mouse('mouseMoved', from.x, from.y + 40);
      await mouse('mouseReleased', from.x, from.y + 40);
      await settle();
      assert.equal(await css('.card', 'row-gap'), '9px');
      assert.equal(await canUndo(), false);
      assert.equal(await inPage(() => document.querySelectorAll('[data-layer] iframe').length), 1);
      assert.deepEqual(errors, []);
    });

    await check('hovering a shared value outlines the others and counts them', async () => {
      await load('<div class="a">1</div><div class="a">2</div><div class="a">3</div><div class="a">4</div>', '.a{padding:18px 0 0}');
      await setZoom(1);
      const at = await area('.a', 'padding-top');
      await hover(at.x, at.y);
      await frames();
      assert.match((await area('.a', 'padding-top')).label, /Also changes 3 others/);
      assert.equal(await inPage(() => [...document.querySelectorAll('[data-shared]')].filter((e) => !e.hidden).length), 3);
    });

    await check('a value that cannot be changed says why and has no handle', async () => {
      await load('<div class="a">text</div><ul class="b"><li>x</li></ul>', ':root{--p:8px 18px}.a{padding:var(--p)}');
      await setZoom(1);
      for (const [selector, prop, words] of [['.a', 'padding-top', /./], ['.b', 'padding-left', /Can’t find the rule that sets this/]]) {
        const at = await area(selector, prop);
        assert.equal(at.locked, true, selector);
        await hover(at.x, at.y);
        await frames();
        assert.match((await area(selector, prop)).label, words);
        const before = await css(selector, prop);
        await mouse('mousePressed', at.x, at.y);
        await mouse('mouseMoved', at.x + 20, at.y + 20);
        await mouse('mouseReleased', at.x + 20, at.y + 20);
        await settle();
        assert.equal(await css(selector, prop), before);
      }
    });

    await check('a grid column gap has order 1', async () => {
      await load('<div class="g"><p>a</p><p>b</p><p>c</p><p>d</p></div>', '.g{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}p{margin:0;height:80px}');
      await setZoom(1);
      const from = await area('.g', 'column-gap', 2);
      await mouse('mousePressed', from.x, from.y);
      await mouse('mouseMoved', from.x + 6, from.y, { modifiers: 1 });
      await mouse('mouseReleased', from.x + 6, from.y, { modifiers: 1 });
      await settle();
      assert.equal(await css('.g', 'column-gap'), '20px');
    });

    await check('even a thin gap can be grabbed', async () => {
      await load('<div class="g"><p>a</p><p>b</p></div>', '.g{display:grid;gap:2px}p{margin:0;height:80px}');
      await setZoom(1);
      const from = await area('.g', 'row-gap');
      await mouse('mousePressed', from.x, from.y + 10);
      await mouse('mouseMoved', from.x, from.y + 20);
      await mouse('mouseReleased', from.x, from.y + 20);
      await settle();
      assert.equal(await css('.g', 'row-gap'), '12px');
    });

    await check('a gap dragged down to zero can be grabbed again', async () => {
      await load('<div class="g"><p>a</p><p>b</p></div>', '.g{display:grid;gap:12px}p{margin:0;height:80px}');
      await setZoom(1);
      const from = await area('.g', 'row-gap');
      await mouse('mousePressed', from.x, from.y);
      await mouse('mouseMoved', from.x, from.y - 30);
      await mouse('mouseReleased', from.x, from.y - 30);
      await settle();
      assert.equal(await css('.g', 'row-gap'), '0px');
      const zero = await area('.g', 'row-gap');
      assert.ok(zero, 'the area is gone');
      await mouse('mousePressed', zero.x, zero.y);
      await mouse('mouseMoved', zero.x, zero.y + 8);
      await mouse('mouseReleased', zero.x, zero.y + 8);
      await settle();
      assert.equal(await css('.g', 'row-gap'), '8px');
    });

    await check('new code between the press and the first move: nothing is dragged', async () => {
      const from = await area('.card', 'row-gap');
      await mouse('mousePressed', from.x, from.y);
      await load('<div class="card"><p>a</p><p>b</p></div>', '.card{display:grid;gap:9px}p{margin:0}');
      await mouse('mouseMoved', from.x, from.y + 40);
      await mouse('mouseReleased', from.x, from.y + 40);
      await settle();
      assert.equal(await css('.card', 'row-gap'), '9px');
      assert.equal(await canUndo(), false);
      assert.deepEqual(errors, []);
    });

    await check('a resting label never covers the component, and the dragged one always shows', async () => {
      const labels = () => inPage(() => [...document.querySelectorAll('[data-labelled]')].filter((e) => !e.hidden).map((e) => {
        const [a, l] = [e, e.firstChild].map((n) => n.getBoundingClientRect());
        return { text: e.textContent, fits: l.width <= a.width + 0.5 && l.height <= a.height + 0.5 };
      }));
      const resting = await labels();
      assert.ok(resting.length > 0);
      assert.deepEqual(resting.filter((l) => !l.fits), []);
      const from = await area('.actions', 'column-gap');
      await mouse('mousePressed', from.x, from.y);
      await mouse('mouseMoved', from.x + 12, from.y);
      await frames();
      assert.match((await labels()).map((l) => l.text).join(), /^gap (12|16)$/);
      await mouse('mouseReleased', from.x + 12, from.y);
    });

    await check('wheel pans, and Ctrl + wheel zooms towards the pointer', async () => {
      const camera = () => inPage(() => window.spacing.app.state.get().camera);
      const stage = await inPage(() => { const r = document.querySelector('[data-stage]').getBoundingClientRect(); return { x: r.x, y: r.y }; });
      const start = await camera();
      const wheel = (deltaX, deltaY, modifiers = 0) => send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: stage.x + 200, y: stage.y + 150, deltaX, deltaY, modifiers });
      await wheel(10, 30);
      const panned = await camera();
      assert.deepEqual([start.x - panned.x, start.y - panned.y].map(Math.round), [10, 30]);
      await wheel(0, -20, 2);
      const zoomed = await camera();
      assert.ok(zoomed.zoom > panned.zoom);
      const world = (c) => [(200 - c.x) / c.zoom, (150 - c.y) / c.zoom];
      // The stage can start on a fraction of a pixel, but the pointer is on a whole one.
      const off = world(zoomed).map((n, i) => Math.abs(n - world(panned)[i]));
      assert.ok(Math.max(...off) < 0.1, `moved by ${off}`);
      assert.ok((await drift()) < 1.01 || (await frames(), await drift()) < 1);
    });

    await check('touch: one finger drags a gap', async () => {
      await setZoom(1);
      const from = await area('.card', 'row-gap');
      await touch('touchStart', [[from.x, from.y]]);
      for (const d of [4, 9, 12]) await touch('touchMove', [[from.x, from.y + d]]);
      await touch('touchEnd', []);
      await settle();
      assert.equal(await css('.card', 'row-gap'), '24px');
    }, { touch: true });

    await check('touch: a second finger cancels the drag and zooms', async () => {
      await setZoom(1);
      const from = await area('.card', 'row-gap');
      await touch('touchStart', [[from.x, from.y]]);
      await touch('touchMove', [[from.x, from.y + 12]]);
      await touch('touchStart', [[from.x, from.y + 12], [from.x + 100, from.y + 12]]);
      await touch('touchMove', [[from.x - 50, from.y + 12], [from.x + 150, from.y + 12]]);
      await touch('touchEnd', []);
      await settle();
      assert.equal(await css('.card', 'row-gap'), '14px');
      assert.equal(await canUndo(), false);
      assert.ok((await inPage(() => window.spacing.app.state.get().camera.zoom)) > 1.5);
    }, { touch: true });

    await check('no errors at the end', async () => assert.deepEqual(errors, []));
  }, { path: '/experiments/spacing#test', ready: '[data-spacing-ready]', limitMs: 100_000 });
} catch (error) {
  failed++;
  console.log(`FAIL  ${error.message}`);
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
