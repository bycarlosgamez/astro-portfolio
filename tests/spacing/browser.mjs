// Run after `npm run build`: node tests/spacing/browser.mjs [part of a check's name]
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { withPage } from '../canvas/chrome.mjs';
import { cases, expected, traceCase } from './trace-cases.mjs';

const only = process.argv[2];
let failed = 0;

const requests = [];
const outside = createServer((request, response) => {
  requests.push(request.url);
  response.end('<!doctype html>');
}).listen(0, '127.0.0.1');
await new Promise((resolve) => outside.once('listening', resolve));
const away = `http://127.0.0.1:${outside.address().port}`;

const hostile = {
  html: `<script>parent.hacked = 'script'</script>
    <img src="${away}/image" onerror="parent.hacked = 'onerror'">
    <svg onload="parent.hacked = 'onload'"></svg>
    <a id="js" href="javascript:parent.hacked = 'link'">x</a>
    <a id="link" href="${away}/link">x</a><a id="top" target="_top" href="${away}/top">x</a>
    <form action="${away}/form"><button id="submit">x</button></form>
    <iframe src="${away}/frame"></iframe><link rel="stylesheet" href="${away}/stylesheet">
    <meta http-equiv="refresh" content="0;url=${away}/refresh">`,
  css: `@import url(${away}/import);body{background:url(${away}/background)}</style><script>parent.hacked = 'css'</script>`,
};

try {
  await withPage(async ({ evaluate, open, errors, sleep }) => {
    const check = async (name, fn) => {
      if (only && !name.includes(only)) return;
      try {
        await Promise.race([fn(), sleep(8000).then(() => { throw new Error('No result after 8s'); })]);
        console.log(`ok    ${name}`);
      } catch (error) {
        failed++;
        console.log(`FAIL  ${name}\n      ${error.message.split('\n').slice(0, 14).join('\n      ')}`);
      }
    };
    const inPage = (fn, ...args) => evaluate(`(${fn})(...${JSON.stringify(args)})`);

    await open();
    await check('no errors on load', async () => assert.deepEqual(errors, []));

    for (const c of cases) {
      await check(`trace: ${c.name}`, async () => assert.deepEqual(await inPage(traceCase, c), JSON.parse(JSON.stringify(expected(c)))));
    }

    await check('trace: Bootstrap sample, everything but browser defaults on <option>', async () => {
      const [html, css] = await Promise.all(['html', 'css'].map((type) => readFile(new URL(`fixtures/bootstrap-sample.${type}`, import.meta.url), 'utf8')));
      const r = await inPage(async (html, css) => {
        const frame = await window.spacing.createFrame(document.body, html, css);
        frame.setWidth(900);
        const values = await window.spacing.traceSpacing(frame.doc);
        const win = frame.doc.defaultView;
        let exact = 0;
        for (const { source, element, prop } of values) {
          if (!source) continue;
          const saved = source.style.cssText;
          source.style.setProperty(source.prop, '16px', source.style.getPropertyPriority(source.prop));
          if (win.getComputedStyle(element).getPropertyValue(prop) === '16px') exact++;
          source.style.cssText = saved;
        }
        frame.destroy();
        const lost = values.filter((v) => !v.source);
        return { total: values.length, exact, lost: lost.length, lostTags: [...new Set(lost.map((v) => v.element.localName))] };
      }, html, css);
      assert.ok(r.total > 30, JSON.stringify(r));
      assert.equal(r.exact, r.total - r.lost);
      assert.deepEqual(r.lostTags, ['option']);
    });

    await check('trace: can be stopped, and leaves the page as it was', async () => {
      const r = await inPage(async () => {
        const html = '<div class="a"><p>x</p></div>'.repeat(400);
        const css = Array.from({ length: 200 }, (_, i) => `.a:not(.n${i}){padding:${i + 1}px}`).join('');
        const frame = await window.spacing.createFrame(document.body, html, css);
        const text = () => [...frame.doc.styleSheets].map((s) => [...s.cssRules].map((r) => r.cssText).join('')).join('');
        const before = text();
        const stop = new AbortController();
        let progress = 0;
        const result = await window.spacing
          .traceSpacing(frame.doc, { signal: stop.signal, onProgress: (done, total) => { progress = done / total; stop.abort(); } })
          .then(() => 'finished', (error) => error.name);
        const same = text() === before;
        frame.destroy();
        return { result, same, early: progress > 0 && progress < 1 };
      });
      assert.deepEqual(r, { result: 'AbortError', same: true, early: true });
    });


    // Runs `steps` against a traced component. `value(selector, prop)` finds a value.
    const editing = (html, css, scale, steps, ...args) => evaluate(`(async (html, css, scale, args) => {
      const { createFrame, traceSpacing, readValues, parseScale, createEdits, changedCss } = window.spacing;
      const frame = await createFrame(document.body, html, css);
      frame.setWidth(900);
      const { doc } = frame;
      const win = doc.defaultView;
      const { tokens } = parseScale(scale, 16);
      frame.setTokens(tokens);
      const values = await traceSpacing(doc);
      const edits = createEdits(doc);
      const px = (selector, prop) => win.getComputedStyle(doc.querySelector(selector)).getPropertyValue(prop);
      const sheets = () => [...doc.styleSheets].map((s) => [...s.cssRules].map((r) => r.cssText).join('\\n')).join('\\n');
      const spacing = (d) => [...d.body.querySelectorAll('*')].map((e) => ['padding', 'row-gap', 'column-gap'].map((p) => d.defaultView.getComputedStyle(e).getPropertyValue(p)).join('|'));
      const value = (selector, prop) => values.find((v) => v.element === doc.querySelector(selector) && v.prop === prop);
      try { return await (${steps})({ frame, doc, tokens, values, edits, px, sheets, spacing, value, createFrame, readValues, changedCss, html, css }, ...args); }
      finally { frame.destroy(); }
    })(...${JSON.stringify([html, css, scale, args])})`);
    const plain = '<div class="card"><p>a</p><p>b</p></div>';
    const SCALE = '4 8 12 16 24';

    await check('edit: one side of a variable shorthand keeps the other three', async () => {
      const r = await editing(plain, ':root{--p:18px}.card{padding:var(--p)}', SCALE, ({ edits, value, px, changedCss }) => {
        const ok = edits.preview(value('.card', 'padding-top'), '16px');
        edits.commit();
        return { ok, padding: px('.card', 'padding'), css: changedCss(edits.changes()) };
      });
      assert.deepEqual([r.ok, r.padding], [true, '16px']);
      assert.match(r.css, /\.card \{\n  padding: 16px;\n\}/);
    });

    await check('edit: cancel restores everything, and many previews are one undo step', async () => {
      const r = await editing(plain, '.card{display:flex;padding:18px 12px;gap:14px}', SCALE, ({ edits, value, px, sheets }) => {
        const start = sheets();
        const v = value('.card', 'padding-top');
        edits.preview(v, '16px');
        const during = px('.card', 'padding');
        edits.cancel();
        const cancelled = sheets() === start;
        for (let i = 1; i <= 10; i++) edits.preview(v, `${i}px`);
        edits.commit();
        const committed = px('.card', 'padding');
        edits.preview(v, '10px'); // back where it was: not a step
        edits.commit();
        const undone = edits.undo() && sheets() === start;
        const nothingLeft = edits.undo();
        const redone = edits.redo() && px('.card', 'padding');
        return { during, cancelled, committed, undone, nothingLeft, redone };
      });
      assert.deepEqual(r, { during: '16px 12px', cancelled: true, committed: '10px 12px', undone: true, nothingLeft: false, redone: '10px 12px' });
    });

    await check('edit: undo in the middle of a change only cancels it', async () => {
      const r = await editing(plain, '.card{padding:18px}', SCALE, ({ edits, value, px }) => {
        const v = value('.card', 'padding-top');
        edits.preview(v, '16px'); edits.commit();
        edits.preview(v, '24px');
        edits.undo();
        const first = px('.card', 'padding');
        edits.undo();
        return [first, px('.card', 'padding')];
      });
      assert.deepEqual(r, ['16px', '18px']);
    });

    await check('edit: Fix all is one step and skips what it should', async () => {
      const css = ':root{--g:14px}.card{display:flex;padding:18px;gap:var(--g)}.a{padding:1.1em}.b{padding:12px 14px}.c{padding:0.7rem}';
      const html = '<div class="card"><p class="a">a</p><p class="b">b</p><p class="b">b</p><p class="c">c</p></div>';
      const r = await editing(html, css, SCALE, ({ edits, values, tokens, px, sheets, changedCss }) => {
        const start = sheets();
        const { fixed, skipped } = edits.fixAll(values, tokens);
        const after = [px('.card', 'padding'), px('.card', 'row-gap'), px('.b', 'padding'), px('.c', 'padding')];
        const css = changedCss(edits.changes());
        edits.undo();
        return { fixed, skipped: [...new Set(skipped.map((v) => `${v.kind} ${v.variables}`))], after, css, back: sheets() === start };
      });
      assert.deepEqual(r.after, ['16px', '14px', '12px', '12px']);
      assert.equal(r.fixed, 3);
      assert.deepEqual(r.skipped.sort(), ['relative ', 'variable --g']);
      assert.match(r.css, /padding: 0\.75rem;/);
      assert.equal(r.back, true);
    });

    await check('edit: values are read again after a change', async () => {
      const r = await editing(plain, '.card{padding:18px}', '--s: 12px', ({ edits, value, values, readValues }) => {
        edits.preview(value('.card', 'padding-top'), 'var(--s)');
        return readValues(values).map((v) => [v.prop, v.px, v.kind]);
      });
      assert.deepEqual(r, ['top', 'right', 'bottom', 'left'].map((side) => [`padding-${side}`, 12, 'variable']));
    });

    await check('edit: a variable that holds several sizes is refused', async () => {
      const r = await editing(plain, ':root{--p:8px 18px}.card{padding:var(--p)}', SCALE, ({ edits, value, sheets }) => {
        const start = sheets();
        return [edits.canEdit(value('.card', 'padding-top')), edits.preview(value('.card', 'padding-top'), '4px'), sheets() === start];
      });
      assert.deepEqual(r, [false, false, true]);
    });

    await check('edit: a named token works when the pasted CSS lacks it, and loses to a pasted one', async () => {
      const steps = ({ edits, value, px }) => {
        edits.preview(value('.card', 'padding-top'), 'var(--space-3)');
        return px('.card', 'padding');
      };
      assert.equal(await editing(plain, '.card{padding:18px}', '--space-3: 12px', steps), '12px');
      assert.equal(await editing(plain, ':root{--space-3:13px}.card{padding:18px}', '--space-3: 12px', steps), '13px');
    });

    await check('output: keeps what the rule sits in, and !important', async () => {
      const css = '@layer x{@media (min-width: 300px){.w{& > .card{color:red;padding:18px!important;gap:14px}}}}';
      const r = await editing(`<div class="w">${plain}</div>`, css, SCALE, ({ edits, value, changedCss }) => {
        const v = value('.card', 'padding-top');
        edits.preview(v, '16px'); edits.commit();
        const text = changedCss(edits.changes());
        edits.preview(v, '18px'); edits.commit();
        return { text, back: changedCss(edits.changes()) };
      });
      assert.equal(r.text, `/* Replace these declarations where they are now. */
@layer x {
  @media (min-width: 300px) {
    .w {
      & > .card {
        padding: 16px !important;
      }
    }
  }
}
`);
      assert.equal(r.back, '');
    });

    await check('output: inline styles come out as a comment that names the element', async () => {
      const r = await editing('<div class="card big" style="padding: 18px; color: red">x</div>', '', SCALE, ({ edits, value, changedCss }) => {
        edits.preview(value('.card', 'padding-top'), '16px'); edits.commit();
        return changedCss(edits.changes());
      });
      assert.equal(r, '/* Replace these declarations where they are now. */\n/* style attribute of <div class="card big">\n   padding: 16px; */\n');
    });

    await check('output: pasted after the original, it gives the same spacing', async () => {
      const [html, css] = await Promise.all(['html', 'css'].map((type) => readFile(new URL(`fixtures/bootstrap-sample.${type}`, import.meta.url), 'utf8')));
      const steps = async ({ doc, edits, values, tokens, spacing, createFrame, changedCss, html, css }) => {
        const before = spacing(doc).join();
        for (const v of values) if (v.source && v.px % 4) { edits.preview(v, '12px'); edits.commit(); }
        edits.preview(values.find((v) => v.source), '24px'); edits.commit();
        const copy = await createFrame(document.body, html, css + changedCss(edits.changes()));
        copy.setWidth(900);
        const same = spacing(copy.doc).join() === spacing(doc).join();
        copy.destroy();
        return { same, changed: spacing(doc).join() !== before };
      };
      assert.deepEqual(await editing(html, css, SCALE, steps), { same: true, changed: true });
      assert.deepEqual(await editing(plain, '.card{display:flex;padding:18px;gap:14px}', SCALE, steps), { same: true, changed: true });
    });

    const clickAll = `for (const id of ['js', 'link', 'top', 'submit']) doc.getElementById(id).click();`;
    await check('safety: pasted code runs no script and sends no request', async () => {
      requests.length = 0;
      const r = await inPage(new Function('html', 'css', `return (async () => {
        const frame = await window.spacing.createFrame(document.body, html, css);
        const { doc } = frame;
        ${clickAll}
        await new Promise((resolve) => setTimeout(resolve, 1000));
        const kept = !!frame.element.contentDocument?.getElementById('link');
        const sandbox = frame.element.getAttribute('sandbox');
        frame.destroy();
        return { hacked: window.hacked ?? null, kept, sandbox };
      })()`), hostile.html, hostile.css);
      assert.deepEqual(r, { hacked: null, kept: true, sandbox: 'allow-same-origin' });
      assert.deepEqual(requests, []);
    });

    await check('safety: the same link does load without our click blocking, so the check can fail', async () => {
      requests.length = 0;
      await inPage(async (html) => {
        const frame = await window.spacing.createFrame(document.body, html, '');
        const copy = document.createElement('iframe'); // the same document, without our listeners
        copy.sandbox = 'allow-same-origin';
        copy.srcdoc = frame.doc.documentElement.outerHTML;
        await new Promise((resolve) => { copy.onload = resolve; document.body.append(copy); });
        copy.contentDocument.getElementById('link').click();
        await new Promise((resolve) => setTimeout(resolve, 600));
        copy.remove();
        frame.destroy();
      }, `<a id="link" href="${away}/link">x</a>`);
      assert.deepEqual(requests, ['/link']);
    });
  }, { path: '/experiments/spacing#test', ready: '[data-spacing-ready]' });
} catch (error) {
  failed++;
  console.log(`FAIL  ${error.message}`);
}
outside.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
