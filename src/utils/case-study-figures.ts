function linkToFullSize(img: string, src: string | undefined, className = ''): string {
  const attrs = className && ` class="${className}"`;
  return src
    ? `<a href="${src}"${attrs}>${img}</a>`
    : `<span${attrs}>${img}</span>`;
}

/**
 * Turns Markdown image paragraphs into figures that link to the wide image,
 * which is served at its natural size:
 *
 *   ![wide](a.webp)
 *   ![phone](b.webp)   <- optional second arrangement for phones
 *   *Caption*
 *
 * Also wraps tables, so that a wide one scrolls on its own instead of the page.
 */
export function buildFigures(html: string): string {
  const scrollable = html.replace(
    /<table[\s\S]*?<\/table>/g,
    (table) => `<div class="cs-table">${table}</div>`,
  );
  return scrollable.replace(
    /<p>\s*(<img[^>]*>)\s*(<img[^>]*>)?\s*<em>([\s\S]*?)<\/em>\s*<\/p>/g,
    (_, wide: string, phone: string | undefined, caption: string) => {
      const src = wide.match(/\ssrc="([^"]+)"/)?.[1];
      const images = phone
        ? linkToFullSize(wide, src, 'cs-wide') +
          linkToFullSize(phone, src, 'cs-phone')
        : linkToFullSize(wide, src);
      return `<figure>${images}<figcaption>${caption}</figcaption></figure>`;
    },
  );
}
