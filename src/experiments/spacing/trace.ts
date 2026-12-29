import { shorthandOf } from './shorthand.ts';

export const SPACING_PROPS = [
  'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'row-gap', 'column-gap',
] as const;
export type SpacingProp = (typeof SPACING_PROPS)[number];

/** The declaration behind a value. */
export type Source = {
  style: CSSStyleDeclaration;
  /** As declared, for example `padding-inline-start`. */
  prop: string;
  /** What the rule sits in, outermost first: `@media (…)`, or a parent selector. */
  context: string[];
  /** Null for an inline style. */
  selector: string | null;
};

/** `plain` is a px or rem length. `relative` is anything else that isn't a variable. */
export type Kind = 'plain' | 'variable' | 'relative' | 'untraced';

export type Value = {
  id: string;
  element: Element;
  prop: SpacingProp;
  px: number;
  kind: Kind;
  source: Source | null;
  /** Other elements that the same declaration sets. */
  shared: Element[];
  /** Custom properties that feed the value. */
  variables: string[];
};

type Holder = Omit<Source, 'prop'> & { restore(): void };
type Options = { signal?: AbortSignal; onProgress?: (done: number, total: number) => void };

const SIDES = ['start', 'end'];
const DECLARED_PROPS: readonly string[] = [
  ...SPACING_PROPS,
  ...SIDES.flatMap((side) => [`padding-inline-${side}`, `padding-block-${side}`]),
];
const PROBES = [7.25, 9.75, 11.25, 13.75];
const PAUSE_AFTER_MS = 50;

/** Every style rule in the pasted CSS, and every inline style. */
function holdersIn(doc: Document): Holder[] {
  const win = doc.defaultView as Window & typeof globalThis;
  const holders: Holder[] = [];

  const add = (style: CSSStyleDeclaration, context: string[], selector: string) => {
    const saved = style.cssText;
    holders.push({ style, context, selector, restore: () => (style.cssText = saved) });
  };
  const matches = (selector: string, nested: boolean) => {
    if (nested) return true; // "&" means nothing to querySelector
    try {
      return doc.querySelector(selector) !== null;
    } catch {
      return true;
    }
  };
  const walk = (rules: CSSRuleList, context: string[], nested: boolean) => {
    for (const rule of rules) {
      if (rule instanceof win.CSSStyleRule) {
        if (!matches(rule.selectorText, nested)) continue;
        add(rule.style, context, rule.selectorText);
        walk(rule.cssRules, [...context, rule.selectorText], true);
      } else if (rule.constructor.name === 'CSSNestedDeclarations') {
        // Declarations written after a nested rule belong to the parent rule.
        const parent = context.at(-1) ?? '';
        const own = !parent.startsWith('@');
        add((rule as CSSStyleRule).style, own ? context.slice(0, -1) : context, own ? parent : '&');
      } else if ('cssRules' in rule && !(rule instanceof win.CSSKeyframesRule)) {
        const heading = rule.cssText.slice(0, rule.cssText.indexOf('{')).trim();
        walk(rule.cssRules as CSSRuleList, [...context, heading], nested);
      }
    }
  };
  for (const sheet of doc.styleSheets) {
    if (!('tool' in (sheet.ownerNode as HTMLElement).dataset)) walk(sheet.cssRules, [], false);
  }

  for (const element of doc.querySelectorAll<HTMLElement>('[style]')) {
    const saved = element.getAttribute('style')!;
    holders.push({ style: element.style, context: [], selector: null, restore: () => element.setAttribute('style', saved) });
  }
  return holders;
}

function kindOf({ style, prop }: Source): Kind {
  // The browser reports an empty longhand when its shorthand uses a variable.
  const text = style.getPropertyValue(prop) || style.getPropertyValue(shorthandOf(prop));
  if (text.includes('var(')) return 'variable';
  return /^[\d.]+(px|rem)$/.test(text) ? 'plain' : 'relative';
}

/**
 * Finds the declaration behind every padding and gap above zero, by asking the browser:
 * change one declaration to an unusual value, see which elements change, put it back.
 */
export async function traceSpacing(doc: Document, { signal, onProgress }: Options = {}): Promise<Value[]> {
  const win = doc.defaultView!;
  const elements = [doc.body, ...doc.body.querySelectorAll('*')];
  const read = () => elements.flatMap((element) => {
    const computed = win.getComputedStyle(element);
    return SPACING_PROPS.map((prop) => computed.getPropertyValue(prop));
  });
  const before = read();
  const probe = `${PROBES.find((px) => !before.includes(`${px}px`)) ?? 0.123}px`;

  const holders = holdersIn(doc);
  const jobs = holders.flatMap((holder) => {
    const names = [...holder.style];
    return [
      ...names.filter((name) => DECLARED_PROPS.includes(name)).map((name) => ({ holder, name, value: probe })),
      ...names
        .filter((name) => name.startsWith('--') && /^-?[\d.]+(px|rem|em)$/.test(holder.style.getPropertyValue(name).trim()))
        .map((name) => ({ holder, name, value: `calc(${holder.style.getPropertyValue(name).trim()} + 0.25px)` })),
    ];
  });

  const sources = new Map<number, Source>();
  const variables = new Map<number, Set<string>>();
  let pausedAt = performance.now();
  for (const [done, { holder, name, value }] of jobs.entries()) {
    // Only between probes, when the page is as we found it.
    if (performance.now() - pausedAt > PAUSE_AFTER_MS) {
      onProgress?.(done, jobs.length);
      await new Promise((resolve) => setTimeout(resolve));
      pausedAt = performance.now();
    }
    signal?.throwIfAborted();

    const untouched = holder.style.cssText;
    holder.style.setProperty(name, value, holder.style.getPropertyPriority(name));
    // Firefox ignores edits to declarations written after a nested rule, and "restoring" one would blank it.
    if (holder.style.cssText === untouched) continue;
    const after = read();
    holder.restore();
    after.forEach((now, i) => {
      if (now === before[i]) return;
      if (name.startsWith('--')) variables.set(i, (variables.get(i) ?? new Set()).add(name));
      else if (now === probe) {
        const { style, context, selector } = holder;
        sources.set(i, { style, prop: name, context, selector });
      }
    });
  }

  const values: Value[] = [];
  before.forEach((text, i) => {
    const px = parseFloat(text);
    if (!(px > 0)) return; // zero, or "normal" for a gap
    const source = sources.get(i) ?? null;
    const at = Math.floor(i / SPACING_PROPS.length);
    const shared = new Set<Element>();
    if (source) {
      for (const [j, other] of sources) {
        if (other.style === source.style && other.prop === source.prop) shared.add(elements[Math.floor(j / SPACING_PROPS.length)]!);
      }
      shared.delete(elements[at]!);
    }
    const prop = SPACING_PROPS[i % SPACING_PROPS.length]!;
    values.push({
      id: `${at}-${prop}`,
      element: elements[at]!,
      prop,
      px,
      kind: source ? kindOf(source) : 'untraced',
      source,
      shared: [...shared],
      variables: [...(variables.get(i) ?? [])],
    });
  });
  return values;
}

/** The same values, read again after an edit. */
export function readValues(values: readonly Value[]): Value[] {
  return values.map((value) => {
    const computed = value.element.ownerDocument.defaultView!.getComputedStyle(value.element);
    const px = parseFloat(computed.getPropertyValue(value.prop)) || 0;
    const kind = value.source ? kindOf(value.source) : value.kind;
    return px === value.px && kind === value.kind ? value : { ...value, px, kind };
  });
}
