/** `text` is a complete CSS length. `name` is a custom property, or null for a plain number. */
export type Token = { name: string | null; px: number; text: string };

const LENGTH = /^(\d+\.?\d*|\.\d+)(px|rem)?$/;
const MATCH_PX = 0.05;
const ZERO: Token = { name: null, px: 0, text: '0px' };

function readToken(name: string | null, text: string, rootPx: number): Token | null {
  const [, number, unit = 'px'] = LENGTH.exec(text) ?? [];
  if (number === undefined) return null;
  const px = Number(number) * (unit === 'rem' ? rootPx : 1);
  return { name, px, text: `${number}${unit}` };
}

/** Reads `4 8 12`, `0.5rem`, or `--space-3: 12px;`. Zero is always included. */
export function parseScale(text: string, rootPx: number): { tokens: Token[]; errors: string[] } {
  const found: Token[] = [];
  const errors: string[] = [];
  const add = (name: string | null, value: string) => {
    const token = readToken(name, value, rootPx);
    if (token) found.push(token);
    else errors.push(name ? `${name}: ${value}` : value);
  };
  const plain = text.replace(/(--[\w-]+)\s*:\s*([^;\s]+)/g, (_, name: string, value: string) => {
    add(name, value);
    return ' ';
  });
  for (const value of plain.split(/[\s,;]+/)) if (value) add(null, value);

  const bySize = new Map<number, Token>([[0, ZERO]]);
  for (const token of found) {
    const known = bySize.get(token.px);
    if (!known || (token.name && !known.name)) bySize.set(token.px, token);
  }
  return { tokens: [...bySize.values()].sort((a, b) => a.px - b.px), errors };
}

export function nearest(px: number, tokens: readonly Token[]): Token {
  // The tokens are sorted, so on a tie the smaller one is already in place.
  return tokens.reduce((best, token) => (Math.abs(token.px - px) < Math.abs(best.px - px) ? token : best));
}

export function isOnScale(px: number, tokens: readonly Token[]): boolean {
  return Math.abs(nearest(px, tokens).px - px) <= MATCH_PX;
}

/** The next token up or down, stopping at the ends. */
export function step(px: number, tokens: readonly Token[], direction: 1 | -1): Token {
  return direction === 1
    ? tokens.find((token) => token.px > px + MATCH_PX) ?? tokens.at(-1)!
    : tokens.findLast((token) => token.px < px - MATCH_PX) ?? tokens[0]!;
}

export function format(px: number, token: Token | null, unit: 'px' | 'rem', rootPx: number): string {
  if (token?.name) return `var(${token.name})`;
  return unit === 'rem' ? `${Number((px / rootPx).toFixed(4))}rem` : `${px}px`;
}
