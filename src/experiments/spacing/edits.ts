import { format, isOnScale, nearest, type Token } from './scale.ts';
import { editFor, FAMILY_ENTRIES, shorthandOf, type Edit } from './shorthand.ts';
import type { Source, Value } from './trace.ts';

/** One declaration that differs from the pasted code. `element` is set for inline styles. */
export type Change = { source: Source; element: Element | null; prop: string; before: string; after: string };

type Style = CSSStyleDeclaration;
type Step = { style: Style; before: string; after: string }[];

export type Edits = ReturnType<typeof createEdits>;

const HISTORY_LIMIT = 100;

/** Changes the pasted CSS in place. Each commit is one undo step. */
export function createEdits(doc: Document) {
  const win = doc.defaultView!;
  const rootPx = () => parseFloat(win.getComputedStyle(doc.documentElement).fontSize);
  let past: Step[] = [];
  let future: Step[] = [];
  let current: { style: Style; before: string } | null = null;
  const originals = new Map<Style, { text: string; source: Source; element: Element | null }>();
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());

  const editOf = (value: Value, next: string): Edit | null => {
    const { source, element } = value;
    if (!source) return null;
    const style = win.getComputedStyle(element);
    const { sides } = editFor(source.prop, (prop) => source.style.getPropertyValue(prop), {}, next)!;
    const computed = Object.fromEntries(sides.map((side) => [side, parseFloat(style.getPropertyValue(side))]));
    return editFor(source.prop, (prop) => source.style.getPropertyValue(prop), computed, next);
  };

  const write = (value: Value, next: string): boolean => {
    const edit = editOf(value, next);
    if (!edit) return false;
    const { style, prop } = value.source!;
    if (!originals.has(style)) {
      originals.set(style, {
        text: style.cssText,
        source: value.source!,
        element: value.source!.selector === null ? value.element : null,
      });
    }
    const order = familyOrder(style, edit.prop);
    // A shorthand's priority is empty unless every side has it, which is what we want.
    style.setProperty(edit.prop, edit.value, style.getPropertyPriority(edit.prop) || style.getPropertyPriority(prop));
    restoreOrder(style, edit.prop, order);
    return true;
  };

  const record = (step: Step) => {
    const real = step.filter(({ before, after }) => before !== after);
    if (real.length === 0) return;
    past = [...past, real].slice(-HISTORY_LIMIT);
    future = [];
  };

  const cancel = () => {
    if (!current) return;
    current.style.cssText = current.before;
    current = null;
    notify();
  };

  /** Shows a change without recording it. Each call starts again from the last commit. */
  const preview = (value: Value, next: string): boolean => {
    const style = value.source?.style;
    if (current && current.style !== style) cancel();
    if (current) current.style.cssText = current.before;
    const before = style?.cssText;
    if (!style || !write(value, next)) {
      current = null;
      return false;
    }
    current = { style, before: before! };
    notify();
    return true;
  };

  return {
    canEdit: (value: Value) => editOf(value, '0px') !== null,
    /** Every side that changes along with this one, or null if it can't be changed. */
    sidesOf: (value: Value) => editOf(value, '0px')?.sides ?? null,

    preview,
    /** Previews a size, written as its token if there is one, and otherwise in the author's unit. */
    setPx(value: Value, px: number, tokens: readonly Token[]): boolean {
      if (!value.source) return false;
      const token = isOnScale(px, tokens) ? nearest(px, tokens) : null;
      return preview(value, format(px, token, unitOf(value.source), rootPx()));
    },

    commit() {
      if (!current) return;
      const { style, before } = current;
      current = null;
      record([{ style, before, after: style.cssText }]);
      notify();
    },

    cancel,

    /** Moves every plain value to the nearest token, as one step. */
    fixAll(values: readonly Value[], tokens: readonly Token[]) {
      cancel();
      const before = new Map<Style, string>();
      const skipped: Value[] = [];
      let fixed = 0;
      for (const value of values) {
        // Read now: an earlier fix may have moved this side already.
        const px = parseFloat(win.getComputedStyle(value.element).getPropertyValue(value.prop));
        if (!Number.isFinite(px) || isOnScale(px, tokens)) continue;
        if (value.kind !== 'plain' || !value.source) {
          skipped.push(value);
          continue;
        }
        const { style } = value.source;
        if (!before.has(style)) before.set(style, style.cssText);
        const token = nearest(px, tokens);
        if (write(value, format(token.px, token, unitOf(value.source), rootPx()))) fixed++;
        else skipped.push(value);
      }
      record([...before].map(([style, text]) => ({ style, before: text, after: style.cssText })));
      notify();
      return { fixed, skipped };
    },

    /** In the middle of a change, this only cancels it. */
    undo(): boolean {
      if (current) {
        cancel();
        return true;
      }
      const step = past.at(-1);
      if (!step) return false;
      past = past.slice(0, -1);
      future = [...future, step];
      for (const { style, before } of step) style.cssText = before;
      notify();
      return true;
    },

    redo(): boolean {
      cancel();
      const step = future.at(-1);
      if (!step) return false;
      future = future.slice(0, -1);
      past = [...past, step];
      for (const { style, after } of step) style.cssText = after;
      notify();
      return true;
    },

    /** Whether a change is showing that hasn't been committed or cancelled. */
    isChanging: () => current !== null,
    canUndo: () => current !== null || past.length > 0,
    canRedo: () => future.length > 0,

    /** What differs from the pasted code now, however it got there. */
    changes(): Change[] {
      return [...originals].flatMap(([style, { text, source, element }]) => {
        const original = doc.createElement('i').style;
        original.cssText = text;
        return FAMILY_ENTRIES.flatMap(([shorthand, sides]) => {
          const both = original.getPropertyValue(shorthand) && style.getPropertyValue(shorthand);
          return (both ? [shorthand] : sides).flatMap((prop) => {
            const before = declaration(original, prop);
            const after = declaration(style, prop);
            return after && before !== after ? [{ source, element, prop, before, after }] : [];
          });
        });
      });
    },

    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

const isFamily = (prop: string) => (name: string) => name.endsWith('gap') === prop.endsWith('gap') && /^padding|gap$/.test(name);

/** The padding or gap declarations in a rule, in the order that decides which one wins. */
const familyOrder = (style: Style, prop: string) => [...style].filter(isFamily(prop));

/**
 * Browsers move a rewritten `padding` after a `padding-inline` that used to follow it, and it would then win.
 * This writes them all again in the order the author had.
 */
function restoreOrder(style: Style, prop: string, order: readonly string[]) {
  const now = familyOrder(style, prop);
  if (now.length === order.length && now.every((name, i) => name === order[i])) return;
  // A side is empty while its shorthand holds a variable, so then the shorthand is written.
  const names = new Set(order.map((name) => (style.getPropertyValue(name) ? name : shorthandOf(name))));
  const saved = [...names].map((name) => [name, style.getPropertyValue(name), style.getPropertyPriority(name)] as const);
  for (const [name] of saved) style.removeProperty(name);
  for (const [name, value, priority] of saved) style.setProperty(name, value, priority);
}

const declaration = (style: Style, prop: string) =>
  `${style.getPropertyValue(prop)}${style.getPropertyPriority(prop) ? ' !important' : ''}`;

/** The unit the author used, so that a fix keeps it. */
export function unitOf({ style, prop }: Source): 'px' | 'rem' {
  return style.getPropertyValue(prop).endsWith('rem') ? 'rem' : 'px';
}
