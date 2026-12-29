import type { Edits } from './edits.ts';
import type { Value } from './trace.ts';

/** Values that one declaration sets together, such as all four sides of `padding: 18px`. */
export type Row = {
  id: string;
  /** Each value's id. In `em` or with a variable, one declaration can still give different sizes. */
  ids: string[];
  elements: Element[];
  element: string;
  part: string;
  variables: string[];
  /** Why it can't be changed, or null. */
  locked: string | null;
};

export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

export function partName(props: readonly string[]): string {
  const [first = ''] = props;
  if (first.endsWith('gap')) return props.length === 2 ? 'gap' : first.replace('-', ' ');
  if (props.length === 4) return 'padding';
  return `padding ${props.map((prop) => prop.replace('padding-', '')).join(' and ')}`;
}

/** `.product-card` reads as "Product card". Without a class, the tag has to do. */
function elementName(element: Element): string {
  const words = (element.classList[0] ?? element.localName).replace(/[-_]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function lockReason(value: Value, edits: Edits | null): string | null {
  if (!value.source) return 'Can’t find the rule that sets this';
  return edits?.canEdit(value) ? null : 'One variable sets different sizes here';
}

export function rowsFor(values: readonly Value[], edits: Edits): Row[] {
  const groups: Value[][] = [];
  const known = new Map<CSSStyleDeclaration, Map<string, Value[]>>();
  for (const value of values) {
    const sides = value.source && edits.sidesOf(value);
    if (!sides) {
      groups.push([value]);
      continue;
    }
    const parts = known.get(value.source!.style) ?? new Map<string, Value[]>();
    known.set(value.source!.style, parts);
    const key = sides.join();
    const group = parts.get(key);
    if (group) group.push(value);
    else {
      const started = [value];
      parts.set(key, started);
      groups.push(started);
    }
  }
  return groups.map((group) => {
    const first = group[0]!;
    return {
      id: first.id,
      ids: group.map((value) => value.id),
      elements: [...new Set(group.map((value) => value.element))],
      element: elementName(first.element),
      part: partName([...new Set(group.map((value) => value.prop))]),
      variables: first.kind === 'variable' ? first.variables : [],
      locked: lockReason(first, edits),
    };
  });
}

/** What the visitor should know about the code they pasted. */
export function notesFor(html: string, css: string): string[] {
  const notes: string[] = [];
  if (/\bclassName=/.test(html)) notes.push('This looks like JSX. Change className to class.');
  if (/@layer\s+utilities\s*\{/.test(css) || /\.[\w:\\-]*\\\[/.test(css)) {
    notes.push('This looks like Tailwind. The fix belongs in the classes in your HTML, not in this CSS.');
  }
  const remote = /<(?:img|link|source)\b[^>]*\b(?:src|href|srcset)=["']?(?:https?:)?\/\//i.test(html)
    || /@import\s|url\(\s*["']?(?:https?:)?\/\//i.test(css);
  if (remote) notes.push('Images and stylesheets from other sites aren’t loaded here.');
  return notes;
}
