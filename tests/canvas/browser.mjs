// Run after `npm run build`: node tests/canvas/browser.mjs [part of a check's name]
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { withPage } from './chrome.mjs';

const only = process.argv[2];
let failed = 0;

// Two browsers side by side: faster, and headless Chrome stops drawing after about 40 page loads.
const PARTS = 2;
const part = process.env.CANVAS_PART === undefined ? null : Number(process.env.CANVAS_PART);
if (part === null && !only) {
  const results = await Promise.all(
    Array.from({ length: PARTS }, (_, i) =>
      new Promise((resolve) => {
        const child = spawn(process.execPath, [import.meta.filename], {
          env: { ...process.env, CANVAS_PART: String(i) },
          stdio: 'inherit',
        });
        child.once('exit', (code) => resolve(code === 0));
      }),
    ),
  );
  const ok = results.every(Boolean);
  console.log(ok ? 'both parts passed' : 'some checks failed');
  process.exit(ok ? 0 : 1);
}
let turn = 0;

try {
  await withPage(async (page) => {
    const { evaluate, open, errors } = page;
    const check = async (name, fn) => {
      if (only && !name.includes(only)) return;
      try {
        await Promise.race([
          fn(),
          page.sleep(8000).then(() => { throw new Error('No result after 8s'); }),
        ]);
        console.log(`ok    ${name}`);
      } catch (error) {
        failed++;
        console.log(`FAIL  ${name}\n      ${error.message.split('\n').slice(0, 6).join('\n      ')}`);
      }
    };

    for (const [width, height] of [[1440, 900], [390, 844], [320, 640]]) {
      await open(width, height, { touch: width < 500 });
      await check(`ten objects drawn at ${width}`, async () =>
        assert.equal(await evaluate(`document.querySelectorAll('[data-object]').length`), 10));
      await check(`chair fits the view at ${width}`, async () => {
        const r = await evaluate(`(() => {
          const s = document.querySelector('[data-stage]').getBoundingClientRect();
          const rs = [...document.querySelectorAll('[data-object]')].map(e => e.getBoundingClientRect());
          return { inside: rs.every(r => r.left >= s.left && r.right <= s.right && r.top >= s.top && r.bottom <= s.bottom),
            chair: Math.max(...rs.map(r => r.bottom)) - Math.min(...rs.map(r => r.top)), stage: s.height, stageW: s.width };
        })()`);
        assert.ok(r.inside, JSON.stringify(r));
        assert.ok(r.stage >= 300 && r.chair > r.stage * 0.4, JSON.stringify(r));
      });
      await check(`no page overflow at ${width}`, async () =>
        assert.equal(await evaluate(`document.documentElement.scrollWidth`), width));
    }

    await open();
    await check('wheel pans, and ctrl+wheel zooms towards the pointer', async () => {
      const wheel = (extra) => `document.querySelector('[data-stage]').dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: 700, clientY: 500, ...${JSON.stringify(extra)} }))`;
      const cam = () => evaluate(`canvasStore.get().camera`);
      const before = await cam();
      await evaluate(wheel({ deltaX: 10, deltaY: 30 }));
      const panned = await cam();
      assert.deepEqual([panned.x - before.x, panned.y - before.y].map(Math.round), [-10, -30]);
      await evaluate(wheel({ deltaY: -20, ctrlKey: true }));
      const zoomed = await cam();
      const s = await evaluate(`(({ left, top }) => ({ left, top }))(document.querySelector('[data-stage]').getBoundingClientRect())`);
      const world = (c) => (700 - s.left - c.x) / c.zoom;
      assert.ok(zoomed.zoom > panned.zoom);
      assert.ok(Math.abs(world(zoomed) - world(panned)) < 0.01);
    });

    // --- Pointer and touch ---
    const ALT = 1;
    const CTRL = 2;
    const SHIFT = 8;
    const { send, sleep } = page;
    const frame = () => evaluate(`new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`);
    const box = (id) => evaluate(`(({ x, y, width: w, height: h }) => ({ x, y, w, h }))(document.querySelector('[data-object="${id}"]').getBoundingClientRect())`);
    const centre = async (id) => { const r = await box(id); return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; };
    const world = (id) => evaluate(`canvasStore.get().objects.find(o => o.id === '${id}')`);
    const selected = () => evaluate(`[...canvasStore.get().selection].sort()`);
    const mouse = (type, { x, y }, modifiers = 0, extra = {}) =>
      send('Input.dispatchMouseEvent', { type, x, y, modifiers, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, ...extra });
    const press = async (from, by, modifiers = 0) => {
      await mouse('mousePressed', from, modifiers);
      for (const part of [0.25, 0.5, 0.75, 1]) {
        await mouse('mouseMoved', { x: from.x + by.x * part, y: from.y + by.y * part }, modifiers);
      }
      await frame();
    };
    const drag = async (from, by, modifiers = 0) => {
      await press(from, by, modifiers);
      await mouse('mouseReleased', { x: from.x + by.x, y: from.y + by.y }, modifiers);
      await frame();
    };
    const click = (at, modifiers) => drag(at, { x: 0, y: 0 }, modifiers);
    const key = async (k, { code = k, modifiers = 0, vk = 0 } = {}) => {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, modifiers, windowsVirtualKeyCode: vk });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, modifiers, windowsVirtualKeyCode: vk });
      await frame();
    };
    const near = (actual, expected, by, what) =>
      assert.ok(Math.abs(actual - expected) <= by, `${what}: ${actual}, expected ${expected} ±${by}`);
    const fresh = async (name, fn, size = []) => {
      if (only ? !name.includes(only) : turn++ % PARTS !== part) return;
      const failures = failed;
      await open(...size);
      await check(name, fn);
      // A check that failed mid-drag still holds the button, which would block the next page.
      if (failed > failures) await Promise.race([mouse('mouseReleased', { x: 1, y: 1 }), sleep(1000)]);
    };

    await fresh('drag at 200% zoom moves the seat by half the screen distance', async () => {
      await evaluate(`canvasStore.setCamera({ x: 400, y: -100, zoom: 2 })`);
      await frame();
      const before = await world('seat');
      await drag(await centre('seat'), { x: 100, y: 40 }, ALT);
      const after = await world('seat');
      near(after.x - before.x, 50, 0.01, 'x');
      near(after.y - before.y, 20, 0.01, 'y');
      assert.deepEqual(await selected(), ['seat']);
    });
    await fresh('shift-click adds and removes', async () => {
      await click(await centre('seat'));
      await click(await centre('stretcher'), SHIFT);
      assert.deepEqual(await selected(), ['seat', 'stretcher']);
      await click(await centre('seat'), SHIFT);
      assert.deepEqual(await selected(), ['stretcher']);
    });
    await fresh('dragging one of several selected objects moves them all', async () => {
      await click(await centre('upper-slat'));
      await click(await centre('lower-slat'), SHIFT);
      const [a, b] = [await world('upper-slat'), await world('lower-slat')];
      await drag(await centre('lower-slat'), { x: 60, y: 0 }, ALT);
      const [c, d] = [await world('upper-slat'), await world('lower-slat')];
      assert.ok(c.x - a.x > 20);
      near(c.x - a.x, d.x - b.x, 0.001, 'same distance');
      await click(await centre('lower-slat'));
      assert.deepEqual(await selected(), ['lower-slat']);
    });
    await fresh('box selects what it touches, and clicking empty space clears', async () => {
      const slat = await box('upper-slat');
      const lower = await box('lower-slat');
      await drag({ x: slat.x + 60, y: slat.y - 12 }, { x: 40, y: lower.y - slat.y + 18 });
      assert.deepEqual(await selected(), ['lower-slat', 'upper-slat']);
      const post = await box('left-post');
      await click({ x: post.x - 100, y: post.y + 40 });
      assert.deepEqual(await selected(), []);
    });
    await fresh('corner handle resizes, never below 8 units', async () => {
      await click(await centre('seat'));
      const handle = await evaluate(`(({ x, y }) => ({ x, y }))(document.querySelector('[data-handle="se"]').getBoundingClientRect())`);
      const before = await world('seat');
      await press(handle, { x: 40, y: 30 }, ALT);
      const bigger = await world('seat');
      assert.ok(bigger.w > before.w && bigger.h > before.h && bigger.x === before.x && bigger.y === before.y, JSON.stringify(bigger));
      await mouse('mouseMoved', { x: handle.x - 900, y: handle.y - 400 }, ALT);
      await mouse('mouseReleased', { x: handle.x - 900, y: handle.y - 400 }, ALT);
      const small = await world('seat');
      assert.deepEqual([small.w, small.h], [8, 8]);
    });
    await fresh('snap line appears within 6px, and not with Alt held', async () => {
      const from = await centre('seat');
      const guide = () => evaluate(`canvasStore.get().guides.x !== null && !document.querySelector('[data-guide="x"]').hidden`);
      await press(from, { x: 4, y: 150 });
      assert.equal(await guide(), true);
      assert.equal((await world('seat')).x, -12); // back in line with the chair's centre
      await mouse('mouseMoved', { x: from.x + 4, y: from.y + 151 }, ALT);
      await frame();
      assert.equal(await guide(), false);
      await mouse('mouseReleased', { x: from.x + 4, y: from.y + 151 }, ALT);
    });
    for (const [name, interrupt] of [
      ['pointercancel', () => evaluate(`document.querySelector('[data-stage]').dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: canvasPointerId }))`)],
      ['window blur', () => evaluate(`window.dispatchEvent(new Event('blur'))`)],
      ['Escape', () => key('Escape', { vk: 27 })],
      ['Ctrl+Z', () => key('z', { code: 'KeyZ', modifiers: CTRL, vk: 90 })],
    ]) {
      await fresh(`${name} during a drag puts the object back`, async () => {
        await evaluate(`document.querySelector('[data-stage]').addEventListener('pointerdown', e => { window.canvasPointerId = e.pointerId }, true)`);
        const before = await world('seat');
        const from = await centre('seat');
        await press(from, { x: 90, y: 60 }, ALT);
        assert.notDeepEqual(await world('seat'), before);
        await interrupt();
        assert.deepEqual(await world('seat'), before);
        await mouse('mouseMoved', { x: from.x + 200, y: from.y }, ALT);
        await mouse('mouseReleased', { x: from.x + 200, y: from.y }, ALT);
        assert.deepEqual(await world('seat'), before);
        assert.deepEqual(await evaluate(`[canvasStore.canUndo(), canvasStore.canRedo(), canvasStore.gestureActive()]`), [false, false, false]);
      });
    }
    await fresh('after resizing the window, a dragged object stays under the pointer', async () => {
      await send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 760, deviceScaleFactor: 1, mobile: false });
      await sleep(200);
      const from = await centre('seat');
      await drag(from, { x: 70, y: 50 }, ALT);
      const to = await centre('seat');
      near(to.x, from.x + 70, 1, 'x');
      near(to.y, from.y + 50, 1, 'y');
    });
    await fresh('middle button pans', async () => {
      const before = await evaluate(`canvasStore.get().camera`);
      const at = await centre('seat');
      const middle = { button: 'middle', buttons: 4 };
      await mouse('mousePressed', at, 0, middle);
      await mouse('mouseMoved', { x: at.x + 50, y: at.y + 20 }, 0, middle);
      await mouse('mouseReleased', { x: at.x + 50, y: at.y + 20 }, 0, { ...middle, buttons: 0 });
      const after = await evaluate(`canvasStore.get().camera`);
      near(after.x - before.x, 50, 0.01, 'x');
      near(after.y - before.y, 20, 0.01, 'y');
    });
    const touch = (type, points) => send('Input.dispatchTouchEvent', { type, touchPoints: points.map((p, id) => ({ ...p, id })) });
    const phone = [390, 844, { touch: true }];
    await fresh('one finger pans empty space and drags an object', async () => {
      const slat = await box('upper-slat');
      const empty = { x: slat.x + 100, y: slat.y + slat.h + 15 };
      const before = await evaluate(`canvasStore.get().camera`);
      await touch('touchStart', [empty]);
      for (const y of [10, 20, 30]) await touch('touchMove', [{ x: empty.x, y: empty.y + y }]);
      await touch('touchEnd', []);
      near((await evaluate(`canvasStore.get().camera`)).y - before.y, 30, 1, 'pan');
      await frame();
      const seat = await world('seat');
      const at = await centre('seat');
      await touch('touchStart', [at]);
      for (const y of [20, 40, 60]) await touch('touchMove', [{ x: at.x, y: at.y + y }]);
      await touch('touchEnd', []);
      assert.ok((await world('seat')).y > seat.y + 30);
    }, phone);

    // --- Keyboard, announcements and controls ---
    const focusStage = () => evaluate(`document.querySelector('[data-stage]').focus()`);
    const focused = () => evaluate(`document.activeElement.dataset.action ?? (document.activeElement.hasAttribute('data-stage') ? 'stage' : document.activeElement.tagName)`);
    const said = async () => { await sleep(120); return evaluate(`document.querySelector('[data-live]').textContent`); };
    const tab = (modifiers = 0) => key('Tab', { vk: 9, modifiers });
    const arrow = (name, modifiers = 0) => key(`Arrow${name}`, { modifiers, vk: { Left: 37, Up: 38, Right: 39, Down: 40 }[name] });

    await fresh('Tab enters the canvas once, then leaves it', async () => {
      await evaluate(`document.querySelector('.experiment-detail__back a').focus()`);
      await tab();
      assert.equal(await focused(), 'stage');
      await tab();
      assert.equal(await focused(), 'undo');
      await tab(SHIFT);
      assert.equal(await focused(), 'stage');
    });
    await fresh('N selects the next object, brings it into view and says so', async () => {
      await focusStage();
      await evaluate(`canvasStore.setCamera({ x: -5000, y: 0, zoom: 1 })`);
      await key('n');
      assert.deepEqual(await selected(), ['left-post']);
      const r = await evaluate(`(() => { const o = document.querySelector('[data-object="left-post"]').getBoundingClientRect(), s = document.querySelector('[data-stage]').getBoundingClientRect(); return o.left >= s.left && o.right <= s.right && o.top >= s.top && o.bottom <= s.bottom; })()`);
      assert.equal(r, true);
      await key('p');
      assert.deepEqual(await selected(), ['seat']);
      assert.equal(await said(), 'Seat selected');
      assert.equal(await evaluate(`document.getElementById(document.querySelector('[data-stage]').getAttribute('aria-activedescendant')).getAttribute('aria-label')`), 'Seat');
      await key('P', { modifiers: SHIFT });
      assert.equal(await said(), '2 objects selected');
    });
    await fresh('after deleting the active object, focus stays and N selects another', async () => {
      await focusStage();
      await key('n');
      await key('Delete', { vk: 46 });
      assert.equal(await said(), 'Left post deleted');
      assert.equal(await focused(), 'stage');
      assert.equal(await evaluate(`document.querySelector('[data-stage]').hasAttribute('aria-activedescendant')`), false);
      await key('n');
      assert.equal((await selected()).length, 1);
    });
    await fresh('arrow keys move by 1 and 10, resize with Alt, and pan when nothing is selected', async () => {
      await focusStage();
      const cam = await evaluate(`canvasStore.get().camera.x`);
      await arrow('Right');
      near(await evaluate(`canvasStore.get().camera.x`), cam - 40, 0.01, 'pan');
      await key('p');
      const a = await world('seat');
      await arrow('Right');
      await arrow('Down', SHIFT);
      await arrow('Right', ALT);
      await arrow('Up', ALT | SHIFT);
      const b = await world('seat');
      assert.deepEqual([b.x - a.x, b.y - a.y, b.w - a.w, b.h - a.h], [1, 10, 1, -10]);
      await sleep(600);
      assert.equal(await said(), 'Seat, 265 by 18');
      await key('z', { modifiers: CTRL, vk: 90 });
      assert.equal(await said(), 'Undone');
    });
    await fresh('Help opens, Escape closes it, and focus returns to its button', async () => {
      await evaluate(`document.querySelector('[data-action="help"]').focus()`);
      await evaluate(`document.activeElement.click()`);
      assert.equal(await evaluate(`document.querySelector('dialog[data-help]').open`), true);
      await key('Escape', { vk: 27 });
      assert.equal(await evaluate(`document.querySelector('dialog[data-help]').open`), false);
      assert.equal(await focused(), 'help');
    });
    await fresh('Undo and Redo show when they do nothing, without losing focus', async () => {
      const off = () => evaluate(`['undo', 'redo'].map(a => document.querySelector('[data-action="' + a + '"]').getAttribute('aria-disabled'))`);
      assert.deepEqual(await off(), ['true', 'true']);
      await evaluate(`canvasStore.edit(os => os.slice(1))`);
      await frame();
      assert.deepEqual(await off(), ['false', 'true']);
      await evaluate(`document.querySelector('[data-action="undo"]').focus(); document.activeElement.click()`);
      await frame();
      assert.deepEqual(await off(), ['true', 'false']);
      assert.equal(await focused(), 'undo');
    });
    await fresh('Add 500 and Reset can both be undone', async () => {
      const count = () => evaluate(`canvasStore.get().objects.length`);
      const act = (name) => evaluate(`document.querySelector('[data-action="${name}"]').click()`);
      await act('add');
      assert.equal(await count(), 510);
      await act('reset');
      assert.equal(await count(), 10);
      await act('undo');
      assert.equal(await count(), 510);
      await act('undo');
      assert.equal(await count(), 10);
    });
    await fresh('every control is at least 44px on a touch screen, and all fit at 320px', async () => {
      const bad = await evaluate(`[...document.querySelectorAll('[data-canvas] button')].filter(b => b.offsetParent).map(b => [b.dataset.action, b.getBoundingClientRect()]).filter(([, r]) => r.width < 44 || r.height < 44 || r.right > 320 || r.left < 0).map(([a, r]) => a + ' ' + Math.round(r.width) + 'x' + Math.round(r.height))`);
      assert.deepEqual(bad, []);
      assert.equal(await evaluate(`document.documentElement.scrollWidth`), 320);
      assert.ok(await evaluate(`document.querySelectorAll('[data-canvas] [data-action]').length`) >= 9);
    }, [320, 640, { touch: true }]);
    await fresh('Help opens at the top on a phone', async () => {
      await evaluate(`document.querySelector('[data-action="help"]').click()`);
      await frame();
      assert.equal(await evaluate(`document.querySelector('dialog[data-help]').scrollTop`), 0);
    }, [390, 640, { touch: true }]);
    await fresh('Fit glides there, and stops if you scroll', async () => {
      const cam = () => evaluate(`canvasStore.get().camera`);
      const start = await cam();
      await evaluate(`canvasStore.setCamera({ x: 0, y: 0, zoom: 4 })`);
      // Two frames in, it should be on its way but not there.
      const midway = await evaluate(`new Promise(r => { document.querySelector('[data-action="fit"]').click(); requestAnimationFrame(() => requestAnimationFrame(() => r(canvasStore.get().camera.zoom))); })`);
      assert.ok(midway > start.zoom && midway <= 4, String(midway));
      await sleep(400);
      near((await cam()).zoom, start.zoom, 1e-9, 'zoom');
      await evaluate(`document.querySelector('[data-action="zoomReset"]').click(); canvasStore.setCamera({ x: 5, y: 6, zoom: 3 })`);
      await sleep(400);
      assert.deepEqual(await cam(), { x: 5, y: 6, zoom: 3 });
    });
    await fresh('with reduced motion, Fit is immediate', async () => {
      await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
      const start = await evaluate(`canvasStore.get().camera.zoom`);
      const after = await evaluate(`canvasStore.setCamera({ x: 0, y: 0, zoom: 4 }); document.querySelector('[data-action="fit"]').click(); canvasStore.get().camera.zoom`);
      await send('Emulation.setEmulatedMedia', { features: [] });
      assert.equal(after, start);
    });
    await fresh('hovering outlines an unselected object', async () => {
      const hover = () => evaluate(`document.querySelector('[data-hover]')?.hidden === false`);
      const at = await centre('seat');
      const free = { button: 'none', buttons: 0 };
      await mouse('mouseMoved', at, 0, free);
      await frame();
      assert.equal(await hover(), true);
      await click(at);
      assert.equal(await hover(), false);
      await mouse('mouseMoved', { x: 60, y: 260 }, 0, free);
      await frame();
      assert.equal(await hover(), false);
    });
    // --- Found in review ---
    const camera = () => evaluate(`canvasStore.get().camera`);
    const guides = () => evaluate(`document.querySelectorAll('[data-guide]:not([hidden])').length`);
    // A real wheel event can go unacknowledged while a button is held, so this one comes from the page.
    const scroll = (x, y, { deltaY, ctrlKey = false, altKey = false }) =>
      evaluate(`document.querySelector('[data-stage]').dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: ${x}, clientY: ${y}, deltaY: ${deltaY}, ctrlKey: ${ctrlKey}, altKey: ${altKey} }))`);

    await fresh('other keys do nothing during a drag, and Escape still puts it back', async () => {
      const from = await centre('seat');
      await press(from, { x: 90, y: 60 }, ALT);
      await arrow('Right');
      await key('Delete', { vk: 46 });
      assert.equal(await evaluate(`canvasStore.get().objects.length`), 10);
      await mouse('mouseMoved', { x: from.x + 120, y: from.y + 60 }, ALT);
      await key('Escape', { vk: 27 });
      assert.equal((await world('seat')).x, -12);
      assert.equal(await evaluate(`canvasStore.canUndo()`), false);
      await mouse('mouseReleased', { x: from.x + 120, y: from.y + 60 }, ALT);
    });
    await fresh('a toolbar action during a drag ends the drag cleanly', async () => {
      const from = await centre('seat');
      await press(from, { x: 4, y: 150 });
      await evaluate(`document.querySelector('[data-action="reset"]').click()`);
      await mouse('mouseMoved', { x: from.x + 5, y: from.y + 160 });
      await mouse('mouseReleased', { x: from.x + 5, y: from.y + 160 });
      await frame();
      assert.equal((await world('seat')).y, 220);
      assert.equal(await guides(), 0);
    });
    await fresh('a lost release does not leave the object stuck to the pointer', async () => {
      const from = await centre('seat');
      await press(from, { x: 50, y: 0 }, ALT);
      const x = (await world('seat')).x;
      await evaluate(`document.querySelector('[data-stage]').dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', pointerId: 1, buttons: 0, clientX: ${from.x + 300}, clientY: ${from.y} }))`);
      assert.equal((await world('seat')).x, x);
      assert.equal(await evaluate(`canvasStore.gestureActive()`), false);
      assert.equal(await evaluate(`canvasStore.canUndo()`), true);
      await mouse('mouseReleased', { x: from.x + 50, y: from.y }, ALT);
    });
    await fresh('scrolling during a drag keeps the object under the pointer', async () => {
      const from = await centre('seat');
      await press(from, { x: 60, y: 40 }, ALT);
      await scroll(from.x + 60, from.y + 40, { deltaY: 80, altKey: true });
      await sleep(100);
      await frame();
      const at = await centre('seat');
      near(at.x, from.x + 60, 1, 'x');
      near(at.y, from.y + 40, 1, 'y');
      await mouse('mouseReleased', { x: from.x + 60, y: from.y + 40 }, ALT);
    });
    await fresh('zooming during a pan is kept', async () => {
      const at = await centre('seat');
      const middle = { button: 'middle', buttons: 4 };
      await mouse('mousePressed', at, 0, middle);
      await mouse('mouseMoved', { x: at.x + 20, y: at.y }, 0, middle);
      await evaluate(`canvasStore.setCamera({ ...canvasStore.get().camera, zoom: 3 })`);
      await mouse('mouseMoved', { x: at.x + 40, y: at.y }, 0, middle);
      assert.equal((await camera()).zoom, 3);
      await mouse('mouseReleased', { x: at.x + 40, y: at.y }, 0, { ...middle, buttons: 0 });
    });
    await fresh('Escape while drawing a box brings the old selection back', async () => {
      await click(await centre('seat'));
      const slat = await box('upper-slat');
      await press({ x: slat.x + 60, y: slat.y - 12 }, { x: 40, y: 30 });
      assert.deepEqual(await selected(), ['upper-slat']);
      await key('Escape', { vk: 27 });
      assert.deepEqual(await selected(), ['seat']);
      await mouse('mouseReleased', { x: slat.x + 100, y: slat.y + 18 });
    });
    await fresh('no snap line for an edge that could not get there', async () => {
      await evaluate(`canvasStore.edit(os => [{ id: 'a', label: 'A', x: 8, y: 0, w: 40, h: 40 }, { id: 'b', label: 'B', x: 3, y: 200, w: 40, h: 40 }]); canvasStore.setCamera({ x: 300, y: 100, zoom: 1 }); canvasStore.select(['b'])`);
      await frame();
      const se = await evaluate(`(({ x, y }) => ({ x, y }))(document.querySelector('[data-handle="se"]').getBoundingClientRect())`);
      // At its smallest, the right edge is at 11: close to the line at 8, but unable to reach it.
      await press(se, { x: -41, y: 0 });
      assert.equal((await world('b')).w, 8);
      assert.equal(await evaluate(`canvasStore.get().guides.x`), null);
      await mouse('mouseReleased', { x: se.x - 41, y: se.y });
    });
    await fresh('selecting and dragging with the mouse are announced', async () => {
      await click(await centre('seat'));
      assert.equal(await said(), 'Seat selected');
      await drag(await centre('seat'), { x: 0, y: 100 });
      assert.match(await said(), /^Seat, x -12, y 3\d\d$/);
      await click({ x: 80, y: 260 });
      assert.equal(await said(), 'Selection cleared');
    });
    await fresh('of two quick zoom commands, the last one wins', async () => {
      await evaluate(`canvasStore.setCamera({ x: 0, y: 0, zoom: 4 }); document.querySelector('[data-action="fit"]').click()`);
      await sleep(50);
      await evaluate(`document.querySelector('[data-action="zoomReset"]').click()`);
      await sleep(400);
      assert.equal((await camera()).zoom, 1);
    });
    await fresh('after Fit, the scene still refits when the window changes', async () => {
      await evaluate(`canvasStore.setCamera({ x: 0, y: 0, zoom: 4 }); document.querySelector('[data-action="fit"]').click()`);
      await sleep(400);
      await send('Emulation.setDeviceMetricsOverride', { width: 600, height: 900, deviceScaleFactor: 1, mobile: false });
      await sleep(300);
      const r = await box('seat');
      assert.ok(r.x > 0 && r.x + r.w < 600, JSON.stringify(r));
    });
    await fresh('zoom stays under the pointer after the stage has moved', async () => {
      await send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 760, deviceScaleFactor: 1, mobile: false });
      await sleep(200);
      // Content above can also push the stage down without resizing it.
      await evaluate(`document.querySelector('.experiment-detail__back').style.marginTop = '60px'`);
      await frame();
      const at = await centre('upper-slat');
      await scroll(at.x, at.y, { deltaY: -25, ctrlKey: true });
      await sleep(100);
      await frame();
      const after = await centre('upper-slat');
      near(after.x, at.x, 1, 'x');
      near(after.y, at.y, 1, 'y');
    });
    await fresh('parts stand out from the background by at least 3:1', async () => {
      const low = await evaluate(`(() => {
        const lum = (css) => { const [r, g, b] = css.match(/[\\d.]+/g).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        const of = (e) => lum(getComputedStyle(e).backgroundColor);
        const back = of(document.querySelector('[data-stage]'));
        return [...document.querySelectorAll('[data-object]')].map(e => [e.dataset.object, (of(e) + 0.05) / (back + 0.05)]).filter(([, c]) => c < 3).map(([id, c]) => id + ' ' + c.toFixed(2));
      })()`);
      assert.deepEqual(low, []);
    });
    await fresh('the bar keeps its height when the reading appears', async () => {
      const height = () => evaluate(`document.querySelector('.canvas__bar').offsetHeight`);
      const status = (text) => evaluate(`document.querySelector('[data-status]').textContent = '${text}'`);
      for (const width of [640, 700, 760, 800]) {
        await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
        await sleep(150);
        await status('10 objects');
        const before = await height();
        await status('510 objects · 12.5 ms per frame');
        assert.equal(await height(), before, `at ${width}`);
      }
    });
    await fresh('the experiments page opens on Canvas and leaves out unpublished experiments', async () => {
      const html = await evaluate(`fetch('/experiments').then(r => r.text()).then(t => { const d = new DOMParser().parseFromString(t, 'text/html'); return { buttons: [...d.querySelectorAll('button')].map(b => b.textContent.trim()).join('|') }; })`);
      assert.match(html.buttons, /Canvas/);
      assert.doesNotMatch(html.buttons, /Floating Delta/);
    });
    await fresh('tapping empty space clears the selection', async () => {
      await evaluate(`canvasStore.select(['seat'])`);
      const slat = await box('upper-slat');
      await touch('touchStart', [{ x: slat.x + 100, y: slat.y + slat.h + 15 }]);
      await touch('touchEnd', []);
      assert.deepEqual(await selected(), []);
    }, phone);
    await fresh('the whole canvas fits a laptop screen', async () =>
      assert.ok(await evaluate(`document.querySelector('[data-canvas]').getBoundingClientRect().bottom <= innerHeight`)));

    // Last: after a simulated pinch, headless Chrome drops the first touch on the next page it opens.
    await fresh('pinch keeps its midpoint still', async () => {
      const mid = await centre('seat');
      const fingers = (gap) => [{ x: mid.x - gap, y: mid.y }, { x: mid.x + gap, y: mid.y }];
      const before = await evaluate(`canvasStore.get().camera.zoom`);
      await touch('touchStart', fingers(30));
      for (const gap of [40, 50, 60]) await touch('touchMove', fingers(gap));
      // One finger at a time: Chrome loses track of the next touch if both lift in one call.
      await touch('touchEnd', fingers(60).slice(0, 1));
      await touch('touchEnd', []);
      await frame();
      near((await evaluate(`canvasStore.get().camera.zoom`)) / before, 2, 0.01, 'zoom');
      const after = await centre('seat');
      near(after.x, mid.x, 1, 'x');
      near(after.y, mid.y, 1, 'y');
      assert.equal(await evaluate(`canvasStore.canUndo()`), false);
      const empty = { x: 20, y: mid.y - 60 };
      const from = await evaluate(`canvasStore.get().camera`);
      await touch('touchStart', [empty]);
      await touch('touchMove', [{ x: empty.x, y: empty.y + 30 }]);
      await touch('touchEnd', []);
      near((await evaluate(`canvasStore.get().camera`)).y - from.y, 30, 1, 'pan after the pinch');
    }, phone);
    await check('no console errors', async () => assert.deepEqual(errors, []));
  });
} catch (error) {
  failed++;
  console.log(`FAIL  ${error.message}`);
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
