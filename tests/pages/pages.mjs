// Run after `npm run build`: node tests/pages/pages.mjs [part of a check's name]
import assert from 'node:assert/strict';
import { withPage } from '../canvas/chrome.mjs';

const only = process.argv[2];
let failed = 0;
const PAGES = ['/', '/projects', '/experiments', '/about', '/projects/design-system'];

await withPage(async ({ send, evaluate, open, errors, sleep }) => {
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await open(1440, 900);
  const base = await evaluate('location.origin');
  const inPage = (fn, ...args) => evaluate(`(${fn})(...${JSON.stringify(args)})`);
  const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 });
  const go = async (path) => {
    await send('Page.navigate', { url: base + path });
    for (let i = 0; i < 200; i++) {
      await sleep(20);
      if (await evaluate(`location.pathname === ${JSON.stringify(path)} && document.readyState === 'complete'`).catch(() => false)) return;
    }
    throw new Error(`${path} did not load`);
  };
  const point = async (selector) => {
    const [x, y] = selector ? await inPage((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, selector) : [2, 2];
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await sleep(40);
  };
  const tab = async () => {
    for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  };
  const lit = () => inPage(() => [...document.querySelectorAll('[data-path]')].map((path) => getComputedStyle(path).visibility === 'visible'));
  const check = async (name, fn) => {
    if (only && !name.includes(only)) return;
    try {
      await size(1440, 900);
      await go('/');
      await evaluate('localStorage.clear()');
      await go('/');
      await point(null);
      await fn();
      console.log(`ok    ${name}`);
    } catch (error) {
      failed++;
      console.log(`FAIL  ${name}\n      ${error.message.split('\n').slice(0, 12).join('\n      ')}`);
    }
  };

  await check('nothing is cut off at any size', async () => {
    for (const page of PAGES) for (const [width, height, zoom] of page === '/' ? [[320, 640], [390, 844], [705, 900], [768, 900], [844, 390], [1024, 768], [1100, 800], [1440, 900], [720, 450], [390, 844, 200], [844, 390, 200], [1440, 900, 200]] : [[320, 640], [844, 390], [1440, 900], [390, 844, 200], [1440, 900, 200]]) {
      await size(width, height);
      // The browser's own text-size setting: unlike a script, it also moves the em breakpoints.
      await send('Page.setFontSizes', { fontSizes: { standard: zoom ? 32 : 16 } });
      await go(page);
      const result = await inPage(() => {
        const over = document.documentElement.scrollWidth - innerWidth;
        scrollTo({ top: 1e6, behavior: 'instant' });
        const last = [...document.querySelectorAll('main a, main p, main button, footer a')].at(-1).getBoundingClientRect();
        return { over, reached: last.bottom <= innerHeight + 1 };
      });
      assert.deepEqual(result, { over: 0, reached: true }, `${page} ${width}×${height} ${zoom ?? 100}%`);
    }
    await send('Page.setFontSizes', { fontSizes: { standard: 16 } });
  });

  await check('the first screen shows that the page goes on', async () => {
    for (const [width, height] of [[1280, 680], [1366, 650], [1440, 700], [1440, 780], [1440, 900], [1920, 950]]) {
      await size(width, height);
      await go('/');
      const line = await inPage(() => { const h = document.querySelector('.work h2'); return h.getBoundingClientRect().top + parseFloat(getComputedStyle(h).lineHeight); });
      assert.ok(line <= height, `${width}×${height}: the next title ends at ${Math.round(line)}`);
    }
  });

  await check('every part of the token goes somewhere real', async () => {
    const paths = await inPage(() => [...document.querySelectorAll('[data-token] a')].map((a) => a.pathname));
    assert.deepEqual(paths, ['/about', '/projects', '/projects/design-system', '/experiments/build-a-folder-for-ai']);
    for (const path of paths) assert.equal(await evaluate(`fetch(${JSON.stringify(path)}).then((r) => r.status)`), 200, path);
  });

  await check('nothing moves by itself for more than five seconds', async () => {
    const moving = () => inPage(() => document.getAnimations().map((one) => one.effect.getComputedTiming().endTime).map((ms) => (Number.isFinite(ms) ? ms : 'forever')));
    const once = await moving();
    assert.ok(once.length && once.every((ms) => ms <= 5000), `Home: ${once}`);
    // Pointing at it and leaving doesn't start it again.
    await point('[data-token] li:nth-child(2) a');
    await point();
    assert.deepEqual(await moving(), []);
    for (const path of ['/projects', '/experiments', '/about']) { await go(path); assert.deepEqual(await moving(), [], path); }
  });

  await check('the whole name is on Home and About', async () => {
    for (const path of ['/', '/about']) { await go(path); assert.match(await inPage(() => document.querySelector('main').innerText), /Carlos Gamez/, path); }
  });

  await check('the route lights up under the pointer', async () => {
    assert.deepEqual(await lit(), [false, false, false, false]);
    await point('[data-token] li:nth-child(2) a');
    assert.deepEqual(await lit(), [false, true, false, false]);
    await point('[data-token] > a');
    assert.deepEqual(await lit(), [true, true, true, true]);
  });

  await check('the route lights up from the keyboard', async () => {
    for (let i = 0; i < 14; i++) {
      await tab();
      if (await inPage(() => document.activeElement.matches('[data-token] li:nth-child(1) a'))) break;
    }
    assert.deepEqual(await lit(), [true, false, false, false]);
  });

  await check('the theme changes, and the other pages follow it', async () => {
    const state = () => inPage(() => ({
      theme: document.documentElement.dataset.theme,
      pressed: [...document.querySelectorAll('[data-set-theme]')].map((b) => b.getAttribute('aria-pressed')),
      page: getComputedStyle(document.body).backgroundColor,
    }));
    const light = await state();
    assert.equal(light.theme, 'light');
    assert.deepEqual(light.pressed, ['true', 'false']);
    await inPage(() => document.querySelector('[data-set-theme="dark"]').click());
    const dark = await state();
    assert.deepEqual(dark.pressed, ['false', 'true']);
    assert.notEqual(dark.page, light.page);
    await go('/');
    assert.deepEqual(await state(), dark);
    for (const page of [...PAGES, '/experiments/build-a-folder-for-ai', '/experiments/how-motion-works-in-css']) {
      await go(page);
      assert.equal(await evaluate('getComputedStyle(document.body).backgroundColor'), dark.page, page);
      await evaluate(`localStorage.setItem('theme', 'light')`);
      await go(page);
      assert.equal(await evaluate('getComputedStyle(document.body).backgroundColor'), light.page, `${page} light`);
      await evaluate(`localStorage.setItem('theme', 'dark')`);
    }
  });

  await check('the email is copied from Home', async () => {
    const label = () => inPage(() => document.querySelector('[data-copy-status]').textContent.trim());
    assert.equal(await label(), 'Contact');
    await inPage(() => {
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text) => { window.copied = text; } } });
      document.querySelector('[data-copy-email]').click();
    });
    await sleep(60);
    assert.equal(await label(), 'Copied');
    assert.match(await evaluate('window.copied'), /^\S+@\S+\.\S+$/);
    await sleep(2600);
    assert.equal(await label(), 'Contact');
  });

  const WITH_ADDRESS = ['/about', '/experiments/build-a-folder-for-ai', '/experiments/how-motion-works-in-css'];
  const clipboard = (works) => inPage((works) => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text) => { if (!works) throw new Error('not allowed'); window.copied = text; } } });
    document.querySelector('[data-copy-email]').click();
  }, works);
  const says = () => inPage(() => document.querySelector('[data-copy-status]').textContent.trim());

  await check('the address can be read and copied on About and in the experiments, and no mail app opens', async () => {
    for (const path of WITH_ADDRESS) for (const width of [1280, 320]) {
      await size(width, 800);
      await go(path);
      const { address, copies, name, small, wide } = await inPage(() => {
        const button = document.querySelector('[data-copy-email]'), { width, height } = button.getBoundingClientRect();
        return { address: document.querySelector('[data-address]')?.innerText.trim(), copies: button?.dataset.copyEmail, name: button?.textContent.trim(), small: Math.min(width, height), wide: document.documentElement.scrollWidth > innerWidth };
      });
      assert.deepEqual([address, name, wide], [copies, `Copy ${copies}`, false], `${path} ${width}`);
      assert.equal(await inPage(() => document.querySelector('[data-address]').closest('button') === document.querySelector('[data-copy-email]')), true, 'the address is what you press');
      assert.ok(small >= 40, `${path} ${width}: ${small}`);
      await clipboard(true);
      await sleep(60);
      assert.deepEqual([await says(), await evaluate('window.copied')], ['Copied', address], path);
      assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth'), false, `${path} ${width}, copied`);
    }
    for (const path of [...PAGES, ...WITH_ADDRESS]) {
      await go(path);
      assert.equal(await inPage(() => document.querySelectorAll('a[href^="mailto:"]').length), 0, path);
    }
  });

  await check('when copying is not allowed, the address is there to copy by hand', async () => {
    for (const path of WITH_ADDRESS) {
      await go(path);
      await clipboard(false);
      await sleep(60);
      assert.equal(await evaluate('getSelection().toString().trim()'), await inPage(() => document.querySelector('[data-address]').textContent.trim()), path);
      assert.match(await says(), /by hand/);
    }
    await go('/');
    assert.equal(await inPage(() => document.querySelector('[data-copy-email]').textContent.trim()), 'Copy email');
    await clipboard(false);
    await sleep(800);
    assert.match(await evaluate('location.pathname'), /^\/about/, 'Home has no address, so it goes to About');
  });

  await check('the experiments say how to tell me about a mistake', async () => {
    for (const path of WITH_ADDRESS.slice(1)) {
      await go(path);
      const { text, below } = await inPage(() => {
        const el = document.querySelector('[data-tell-me]');
        return { text: el?.innerText ?? '', below: el && el.getBoundingClientRect().top >= document.querySelector('.experiment-detail__stage').getBoundingClientRect().bottom };
      });
      assert.match(text, /^Found a mistake, or an idea to make this better\?/, path);
      assert.equal(below, true);
    }
  });

  await check('the words in the drawings can be read at every size', async () => {
    const sizes = {};
    for (const path of ['/', '/projects', '/experiments', '/projects/design-system']) {
      await go(path);
      for (const width of [320, 360, 390, 480, 700, 768, 1024, 1440]) {
        await size(width, 800);
        await sleep(60);
        const words = await inPage(() => [...document.querySelectorAll('svg.plan text')].map((el) => {
          const { left, right } = el.getBoundingClientRect(), svg = el.closest('svg').getBoundingClientRect();
          const box = [...(el.parentElement.closest('svg g')?.querySelectorAll('rect') ?? [])].map((one) => one.getBoundingClientRect())[0];
          return { text: el.textContent, px: parseFloat(getComputedStyle(el).fontSize) * el.getScreenCTM().a, fits: left >= svg.left - 1 && right <= svg.right + 1, inBox: !el.matches('.name, .stop + *') || !box || (left > box.left && right < box.right) };
        }));
        assert.ok(words.length, path);
        for (const { text, px, fits, inBox } of words) {
          assert.ok(px >= 13.9 && fits && inBox, `${path} at ${width}: “${text}” is ${px.toFixed(1)} px${fits ? '' : ', and leaves the drawing'}${inBox ? '' : ', and leaves its box'}`);
          // Home and the lists show the same drawings.
          if (path !== '/projects/design-system') assert.equal((sizes[`${width} ${text}`] ??= px).toFixed(1), px.toFixed(1), `${path} at ${width}: “${text}”`);
        }
      }
    }
  });

  await check('the words stay beside what they measure when a drawing is small', async () => {
    for (const width of [320, 390, 1440]) {
      await size(width, 800);
      await sleep(60);
      const apart = await inPage(() => {
        const middle = (el) => { const { top, bottom } = el.getBoundingClientRect(); return (top + bottom) / 2; };
        const svg = [...document.querySelectorAll('svg.plan')].find((one) => one.querySelector('.way'));
        const [ease, time] = svg.querySelectorAll('text');
        // Letters sit a little above the middle of their line box, the same for both.
        return Math.abs((middle(time) - middle(ease)) - (middle(svg.querySelector('circle:not(.outline)')) - middle(svg.querySelector('rect'))));
      });
      assert.ok(apart < 0.5, `${width}: ${apart}`);
    }
  });

  await check('text and controls are readable in both themes', async () => {
    for (const theme of ['light', 'dark']) {
      for (const page of [...PAGES, '/experiments/build-a-folder-for-ai', '/experiments/how-motion-works-in-css']) {
      await inPage((t) => localStorage.setItem('theme', t), theme);
      await go(page);
      const weak = await inPage(() => {
        const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        const rgb = (color, over) => { canvas.clearRect(0, 0, 1, 1); if (over) { canvas.fillStyle = over; canvas.fillRect(0, 0, 1, 1); } canvas.fillStyle = color; canvas.fillRect(0, 0, 1, 1); return [...canvas.getImageData(0, 0, 1, 1).data]; };
        const light = ([r, g, b]) => [r, g, b].map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
        const ratio = (a, b) => { const [x, y] = [light(rgb(a, b)), light(rgb(b))].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
        const ground = (el) => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (rgb(c)[3] === 255) return c; } };
        const out = [];
        for (const el of document.querySelectorAll('body *')) {
          const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
          if (!own || !el.getClientRects().length || el.closest('script, style')) continue;
          const css = getComputedStyle(el);
          const color = el.closest('svg') ? css.fill : css.color;
          const r = ratio(color, ground(el));
          if (r < 4.5) out.push(`${el.textContent.trim().slice(0, 24)} ${r.toFixed(2)}`);
        }
        for (const el of document.querySelectorAll('[data-token] li a, [data-token] li button')) {
          const css = getComputedStyle(el);
          if (rgb(css.borderTopColor)[3] === 0) continue;
          const r = ratio(css.borderTopColor, ground(document.body));
          if (r < 3) out.push(`border of ${el.textContent.trim()} ${r.toFixed(2)}`);
        }
        return out;
      });
      assert.deepEqual(weak, [], `${page} ${theme}`);
      }
    }
  });

  await check('controls are big enough to tap', async () => {
    await size(390, 844);
    for (const page of PAGES) {
    await go(page);
    const small = await inPage(() => [...document.querySelectorAll('header a, .cta, [data-token] a, [data-token] button, [data-contact] a, [data-contact] button, .cs-back a')].filter((el) => { const r = el.getBoundingClientRect(); return r.height < 40 || r.width < 40; }).map((el) => el.textContent.trim()));
    assert.deepEqual(small, [], page);
    }
  });

  await check('old addresses still lead to the experiment', async () => {
    for (const old of ['/experiments/design-system-files', '/experiments/design-system-files/']) {
      // Not go(), because this page is meant to move on.
      await evaluate(`location.assign('${old}')`);
      for (let n = 0; n < 50 && !(await evaluate('location.pathname').catch(() => '')).startsWith('/experiments/build'); n++) await sleep(100);
      assert.match(await evaluate('location.pathname'), /^\/experiments\/build-a-folder-for-ai\/?$/, old);
      await go('/');
    }
  });

  await check('the menu says where you are', async () => {
    for (const [page, label] of [['/', null], ['/projects', 'Projects'], ['/projects/design-system', 'Projects'], ['/experiments', 'Experiments'], ['/experiments/build-a-folder-for-ai', 'Experiments'], ['/about', 'About']]) {
      await go(page);
      const current = await inPage(() => document.querySelector('nav [aria-current="page"]')?.textContent.replace(/^\d+/, '').trim() ?? null);
      assert.equal(current, label, page);
    }
  });

  await check('the circles stay under the text, also when the lists grow', async () => {
    for (const [page, width, extra] of [['/projects', 1440, 0], ['/projects', 1440, 4], ['/projects', 390, 2], ['/experiments', 1440, 0], ['/experiments', 1440, 4], ['/experiments', 390, 2], ['/about', 390, 0]]) {
      await size(width, 780);
      await go(page);
      const gap = await inPage((extra) => {
        for (let i = 0; i < extra; i++) { const row = document.querySelector('main li'); row.parentNode.append(row.cloneNode(true)); }
        const text = [...document.querySelectorAll('main li > *, main p')].map((el) => el.getBoundingClientRect().bottom);
        // Turning shapes reach half their longest side above the page's end.
        const reach = [...document.querySelectorAll('.circles svg')].map((el) => Math.max(el.width.baseVal.value, el.height.baseVal.value) / 2 * (parseFloat(getComputedStyle(el.parentElement).scale) || 1));
        return document.documentElement.scrollHeight - scrollY - Math.max(...reach) - Math.max(...text);
      }, extra);
      assert.ok(gap >= 8, `${page} ${width}, ${extra} more: ${Math.round(gap)} px`);
    }
  });

  await check('lists lead to the work', async () => {
    for (const [page, paths] of [['/projects', ['/projects/design-system']], ['/experiments', ['/experiments/build-a-folder-for-ai', '/experiments/how-motion-works-in-css']], ['/', ['/projects/design-system', '/experiments/build-a-folder-for-ai', '/experiments/how-motion-works-in-css']]]) {
      await go(page);
      const links = await inPage(() => [...document.querySelectorAll('main h2 a')].map((a) => a.pathname));
      assert.deepEqual(links, paths);
      assert.equal(await evaluate(`document.querySelectorAll('main h1').length`), 1);
    }
    for (const old of ['/experiments/all', '/experiments/spacing']) assert.match(await evaluate(`fetch('${old}').then((r) => r.text())`), /url=\/experiments"/, old);
  });

  if (!only) {
    const real = errors.filter((e) => !/umami|ERR_BLOCKED/.test(e));
    if (real.length) { failed++; console.log('FAIL  console errors', real); }
  }
}, { limitMs: 90_000, path: '/', ready: 'main' });

console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
