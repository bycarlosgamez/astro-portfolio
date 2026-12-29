import tokens from '../data/tokens.json';

type Role = (typeof tokens.roles.border)[number];

const values = new Map(
  tokens.ramps.flatMap(({ steps }) => steps.map((s) => [s.key, s.value])),
);
const group = (count: string, title: string, body: string, open = false) =>
  `<details class="ts-group"${open ? ' open' : ''}><summary>${title} <span>${count}</span></summary>${body}</details>`;

const alias = (mode: string, key: string) =>
  `<span class="ts-alias"><span class="ts-mode">${mode}</span><i style="--c:${values.get(key)}"></i>${key}</span>`;

const role = (kind: string, r: Role) => {
  const name = `${kind}.${r.name.replace('/', '.')}`;
  const used = r.usedBy.length
    ? `<strong>Used by</strong> ${r.usedBy.join(', ')}`
    : 'No component in the library uses this one.';
  return `<details class="ts-role" name="token" data-name="${name}" data-light="${r.light}" data-dark="${r.dark}"${name === 'border.control' ? ' open' : ''}><summary><span class="ts-name">${r.name.replace('utility/', '')}</span>${alias('Light', r.light)}${alias('Dark', r.dark)}</summary><p>${used}</p></details>`;
};

const head =
  '<div class="ts-head" aria-hidden="true"><span class="ts-name">Role</span><span>Light</span><span>Dark</span></div>';

const colours = (kind: 'background' | 'border' | 'content', open = false) => {
  const all = tokens.roles[kind];
  const feedback = all.filter((r) => r.name.startsWith('utility/'));
  const main = all.filter((r) => !feedback.includes(r));
  return group(
    String(all.length),
    kind,
    head +
      main.map((r) => role(kind, r)).join('') +
      group(
        String(feedback.length),
        `${kind}.utility`,
        head + feedback.map((r) => role(kind, r)).join(''),
      ),
    open,
  );
};

const ramps = tokens.ramps
  .map(
    ({ label, steps }) =>
      `<div class="ts-ramp"><p>${label} <span>${steps.length}</span></p><div>${steps
        .map((s) => `<i style="--c:${s.value}" data-key="${s.key}" title="${s.key}"></i>`)
        .join('')}</div></div>`,
  )
  .join('');

const scale = (title: string, note: string, body: string) =>
  `<details class="ts-group ts-scale"><summary>${title} <span>${note}</span></summary>${body}</details>`;

const control = tokens.roles.border.find((r) => r.name === 'control')!;

const level = (name: string, count: number, note: string) =>
  `<strong>${name}</strong><b>${count}</b><span class="ts-note">${note}</span>`;

/** One real token, drawn in its own colours: the value, its name, and the parts that use it. */
const plan = `
  <ol class="ts-plan" style="--light:${values.get(control.light)};--dark:${values.get(control.dark)}">
    <li><div class="ts-shape"><i class="ts-value"></i></div><code><span class="is-light">${control.light}</span><span class="is-dark">${control.dark}</span></code>${level('Primitives', 206, 'The raw values')}</li>
    <li><div class="ts-shape"><i class="ts-ring"></i></div><code>border.control</code>${level('Semantic tokens', 302, 'A value with a job, or role')}</li>
    <li>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 50H50M50 12.5V87.5M50 12.5H94M50 37.5H94M50 62.5H94M50 87.5H94"/></svg>
      <ul class="ts-parts">
        <li><span class="ts-part is-field">Text field</span></li>
        <li><span class="ts-part is-field">Select<i></i></span></li>
        <li><span class="ts-part">Outlined button</span></li>
        <li><span class="ts-track"><span class="ts-part">Segmented</span> control</span></li>
      </ul>
      ${level('Components', 71, 'Where people see it')}
    </li>
  </ol>`;

/** The whole token structure as HTML: primitives, the roles that point to them, and who uses each role. */
export const tokenStructure = () => `
<div class="ts">
  ${plan}
  <p class="ts-example"><strong>For example:</strong> a text field asks for <code>border.control</code>. In light mode that’s <code>gray/600</code>, and in dark mode it’s <code>gray/400</code>.</p>
  <p class="ts-hint">Open any colour role to see its light and dark colours, and the components that use it.</p>
  <div class="ts-colour" data-token-structure>
    <div class="ts-primitives">
      <h4>Colour primitives <span>89</span></h4>
      ${ramps}
      <p class="ts-readout" hidden></p>
    </div>
    <div class="ts-roles">
      <h4>Colour roles <span>107</span></h4>
      ${colours('border', true)}${colours('background')}${colours('content')}
    </div>
  </div>
  <div class="ts-scales">
    ${scale(
      'Spacing',
      '16 primitives, in pixels',
      `<ul class="ts-spacing">${tokens.spacing.map((n) => `<li><span>${n}</span><i style="width:${n}px"></i></li>`).join('')}</ul>`,
    )}
    ${scale(
      'Text styles',
      '21 styles, built from 33 primitives',
      `<ul class="ts-text">${tokens.text.map((t) => `<li><span style="font-size:${t.size / 16}rem;font-weight:${t.weight}">Aa</span><span class="ts-name">${t.name}</span><span>${t.size}/${t.line}</span></li>`).join('')}</ul>`,
    )}
    ${scale(
      'Radius and border width',
      '12 roles, built from 12 primitives',
      `<ul class="ts-shapes">${tokens.radius.map((r) => `<li><i style="border-radius:${r.value}"></i><span>${r.name}</span></li>`).join('')}</ul><ul class="ts-shapes">${tokens.width.map((r) => `<li><i class="ts-line" style="height:${r.value}"></i><span>${r.name}</span></li>`).join('')}</ul>`,
    )}
    ${scale(
      'Elevation',
      '7 levels, each made of several shadow values',
      `<ul class="ts-shapes ts-elevation">${tokens.elevation.map((e) => `<li><i style="box-shadow:${e.value}"></i><span>${e.name}</span></li>`).join('')}</ul>`,
    )}
  </div>
</div>`;
