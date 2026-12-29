import type { Change } from './edits.ts';

const NOTE = '/* Replace these declarations where they are now. */\n';

const indent = (text: string) => text.replace(/^(?=.)/gm, '  ');

function describe(element: Element): string {
  const name = element.getAttribute('class');
  return `<${element.localName}${name ? ` class="${name}"` : ''}>`;
}

/**
 * The changed declarations, inside the rules and conditions they came from.
 *
 * They're meant to replace the originals: added at the end of a file, a rule
 * can beat a more specific variant that used to win.
 */
export function changedCss(changes: readonly Change[]): string {
  if (changes.length === 0) return '';
  const rules = Map.groupBy(changes, (change) => change.source.style);
  const blocks = [...rules.values()].map((group) => {
    const { source, element } = group[0]!;
    const lines = group.map(({ prop, after }) => `${prop}: ${after};`);
    if (element) return `/* style attribute of ${describe(element).replaceAll('*/', '')}\n   ${lines.join('\n   ')} */\n`;
    return [...source.context, source.selector!].reduceRight(
      (body, heading) => `${heading} {\n${indent(body)}}\n`,
      `${lines.join('\n')}\n`,
    );
  });
  return NOTE + blocks.join('\n');
}
