// Pasted CSS with a known answer. `selector`, `prop` and `context` are the declaration that must be found.
const card = '<div class="card" id="c"><p>a</p><p>b</p></div>';
const wrapped = `<div class="w">${card}</div>`;

export const cases = [
  { name: 'plain', css: '.card{padding:18px}', selector: '.card' },
  { name: 'specificity beats order', css: '#c{padding:18px}.card{padding:10px}', selector: '#c' },
  { name: 'later rule wins', css: '.card{padding:10px}div{padding:4px}.card:not(.x){padding:18px}', selector: '.card:not(.x)' },
  { name: '!important', css: '.card{padding:18px!important}#c{padding:10px}', selector: '.card' },
  { name: 'inline style', html: '<div class="card" style="padding:18px">x</div>', css: '.card{padding:10px}', selector: null },
  { name: 'longhand over shorthand', css: 'div{padding:10px}.card{padding-top:18px}', selector: '.card' },
  { name: 'shorthand with a variable', css: ':root{--p:18px}.card{padding:var(--p)}', selector: '.card', kind: 'variable', variables: ['--p'] },
  { name: 'a variable inside another', css: ':root{--base:9px;--p:calc(var(--base)*2)}.card{padding:var(--p)}', selector: '.card', kind: 'variable', variables: ['--base'] },
  { name: 'layers', css: '@layer a,b;@layer b{.card{padding:18px}}@layer a{#c{padding:10px}}', selector: '.card', context: ['@layer b'] },
  { name: 'media query', css: '.card{padding:10px}@media (min-width: 300px){.card{padding:18px}}', selector: '.card', context: ['@media (min-width: 300px)'] },
  { name: 'container query', html: wrapped, css: '.w{container-type:inline-size}.card{padding:10px}@container (min-width: 300px){.card{padding:18px}}', selector: '.card', context: ['@container (min-width: 300px)'] },
  { name: 'native nesting', html: wrapped, css: '.w{.card{padding:10px}& > .card{padding:18px}}', selector: '& > .card', context: ['.w'] },
  { name: 'declaration after a nested rule', css: '.card{color:red;p{color:blue}padding:18px}', selector: '.card', firefox: 'untraced' },
  { name: 'logical properties', css: '.card{padding-inline:18px}', prop: 'padding-left', declared: 'padding-inline-start', selector: '.card' },
  { name: 'em', css: '.card{font-size:20px;padding:.9em}', selector: '.card', kind: 'relative' },
  { name: ':where and :is', css: ':where(#c){padding:10px}:is(.card){padding:18px}', selector: ':is(.card)' },
  { name: 'gap shorthand', css: '.card{display:flex;gap:18px 10px}', prop: 'row-gap', selector: '.card' },
  { name: 'transition with !important', css: '.card{transition:padding 1s!important;padding:18px}', selector: '.card' },
  { name: 'same value set twice', css: 'div{padding:18px}.card{padding:18px}', selector: '.card' },
  { name: 'a style block inside the pasted HTML', html: `<html><head><style>.card{padding:18px}</style></head><body>${card}</body></html>`, css: '', selector: '.card' },
  { name: 'a value equal to the first probe', css: '.card{padding:7.25px}', px: 7.25, selector: '.card' },
  { name: 'one declaration, three elements', html: '<div class="card">1</div><div class="card">2</div><div class="card">3</div>', css: '.card{padding:18px}', selector: '.card', shared: 2 },
].map((c) => ({ html: card, prop: 'padding-top', px: 18, kind: 'plain', context: [], variables: [], shared: 0, declared: c.prop ?? 'padding-top', ...c }));

/** Runs in the page. Traces one case, then changes only the declaration it found and reads the element. */
export async function traceCase(c) {
  const host = document.createElement('div');
  document.body.append(host);
  const frame = await window.spacing.createFrame(host, c.html, c.css);
  frame.setWidth(900);
  const { doc } = frame;
  const everything = () => JSON.stringify([
    [...doc.styleSheets].map((s) => [...s.cssRules].map((r) => r.cssText)),
    [...doc.body.querySelectorAll('*')].map((e) => [e.getAttribute('style'), ...['padding', 'gap', 'margin'].map((p) => doc.defaultView.getComputedStyle(e).getPropertyValue(p))]),
  ]);
  const before = everything();
  const values = await window.spacing.traceSpacing(doc);
  const untouched = everything() === before;
  const element = doc.querySelector('.card');
  const value = values.find((v) => v.element === element && v.prop === c.prop);
  const { source } = value ?? {};
  source?.style.setProperty(source.prop, '16px', source.style.getPropertyPriority(source.prop));
  const after = doc.defaultView.getComputedStyle(element).getPropertyValue(c.prop);
  frame.destroy();
  host.remove();
  return {
    untouched, after,
    found: value && {
      px: value.px, kind: value.kind, variables: value.variables, shared: value.shared.length,
      selector: source ? source.selector : 'none', declared: source?.prop, context: source?.context,
    },
  };
}

export const expected = (c, untraced = false) => ({
  untouched: true,
  after: untraced ? `${c.px}px` : '16px',
  found: {
    px: c.px, kind: untraced ? 'untraced' : c.kind, variables: c.variables, shared: c.shared,
    ...(untraced ? { selector: 'none' } : { selector: c.selector, declared: c.declared, context: c.context }),
  },
});
