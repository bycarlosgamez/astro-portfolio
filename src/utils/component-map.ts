import type { ImageMetadata } from 'astro';
import families from '../data/components.json';

interface Component {
  name: string;
  status: string;
  parts: string[];
  uses: string[];
  pictures?: string[][];
  whole?: string[];
}

const files = import.meta.glob<{ default: ImageMetadata }>(
  '../assets/images/case-study/map/*.webp',
  { eager: true },
);

/**
 * The captures are taken at 2x, so they show at half their pixel size.
 * Without alt text a picture is decorative: its name is written beside it.
 */
const picture = (file: string, alt = '') => {
  const { src, width, height } =
    files[`../assets/images/case-study/map/${file}.webp`].default;
  return `<img src="${src}" width="${width / 2}" height="${height / 2}" alt="${alt}"${alt ? '' : ' aria-hidden="true"'} loading="lazy" decoding="async">`;
};

const pieces = (c: Component) =>
  `<ul class="cm-pieces">${c
    .pictures!.map(
      ([file, label]) =>
        `<li><span class="cm-shot${file.startsWith('navigation') && !file.endsWith('pop-up') ? ' is-white' : ''}">${picture(file)}</span>${label}</li>`,
    )
    .join('')}</ul>`;

const component = (c: Component) => {
  const status = c.status && ` <span>${c.status}</span>`;
  if (!c.parts.length)
    return `<li class="cm-item"><p class="cm-name">${c.name}${status}</p></li>`;
  const parts = c.whole
    ? `<div class="cm-whole">${picture(c.whole[0], c.whole[1])}</div>${pieces(c)}`
    : `${c.pictures ? pieces(c) : ''}<ul class="cm-parts">${c.parts.map((p) => `<li>${p}</li>`).join('')}</ul>`;
  const uses = c.uses.length
    ? `<p class="cm-uses"><strong>Built with</strong> ${c.uses.join(', ')}</p>`
    : '';
  return `<li class="cm-item${c.whole ? ' is-featured' : ''}"><details${c.name === 'Navigation' ? ' open' : ''}><summary class="cm-name">${c.name}${status}</summary><div class="cm-body">${parts}${uses}</div></details></li>`;
};

/** Every family, its components, and the parts each one is made of. */
export const componentMap = () =>
  `<div class="cm">${(families as { name: string; components: Component[] }[])
    .map(
      ({ name, components }) =>
        `<section class="cm-family"><h4>${name} <span>${components.length}</span></h4><ul class="cm-list">${components.map(component).join('')}</ul></section>`,
    )
    .join('')}</div>`;
