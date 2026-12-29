export type Edit = {
  /** The declaration to write, and its whole new value. */
  prop: string;
  value: string;
  /** Every side that this changes. */
  sides: string[];
};

const FAMILIES: Record<string, string[]> = {
  'padding-inline': ['padding-inline-start', 'padding-inline-end'],
  'padding-block': ['padding-block-start', 'padding-block-end'],
  padding: ['padding-top', 'padding-right', 'padding-bottom', 'padding-left'],
  gap: ['row-gap', 'column-gap'],
};

export const shorthandOf = (prop: string) =>
  Object.keys(FAMILIES).find((shorthand) => FAMILIES[shorthand]!.includes(prop))!;

export const FAMILY_ENTRIES = Object.entries(FAMILIES);

/** Which part of the shorthand sets a side: `1px 2px 3px` is top, left and right, bottom. */
function partFor(side: number, parts: number): number {
  if (side < parts) return side;
  return side === 3 && parts > 1 ? 1 : 0;
}

/** Splits on spaces, but not inside brackets. */
export function splitParts(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let part = '';
  for (const character of text) {
    if (character === '(') depth++;
    if (character === ')') depth--;
    if (character === ' ' && depth === 0) {
      if (part) parts.push(part);
      part = '';
    } else part += character;
  }
  return part ? [...parts, part] : parts;
}

/**
 * How to make `prop` become `next`, or null if that can't be done safely.
 *
 * When the source uses a shorthand, the shorthand is rewritten. Writing one side over
 * `padding: var(--p)` would leave the other three sides empty in the CSS.
 */
export function editFor(
  prop: string,
  read: (prop: string) => string,
  computed: Readonly<Record<string, number>>,
  next: string,
): Edit | null {
  const shorthand = shorthandOf(prop);
  const text = read(shorthand);
  if (!text) return { prop, value: next, sides: [prop] };

  const family = FAMILIES[shorthand]!;
  const parts = splitParts(text);
  const target = partFor(family.indexOf(prop), parts.length);
  const sides = family.filter((_, side) => partFor(side, parts.length) === target);

  // One variable can hold several sizes, such as `--p: 8px 16px`.
  if (parts[target]!.includes('var(')) {
    const sizes = sides.map((side) => computed[side]).filter((size) => size !== undefined);
    if (sizes.some((size) => Math.abs(size - sizes[0]!) > 0.05)) return null;
  }
  return { prop: shorthand, value: parts.map((part, i) => (i === target ? next : part)).join(' '), sides };
}
