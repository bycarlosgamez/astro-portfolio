import type { Token } from './scale.ts';

export type Frame = {
  element: HTMLIFrameElement;
  doc: Document;
  setWidth(px: number): void;
  /** Defines named tokens, so `var(--space-3)` works even if the pasted CSS lacks it. */
  setTokens(tokens: readonly Token[]): void;
  /** Lets spacing move to its new size over this many milliseconds. Zero makes it jump again. */
  setGlide(ms: number): void;
  destroy(): void;
};

const POLICY = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:";

/** In a layer, because `!important` in a layer beats `!important` outside one. */
const TOOL_CSS = `@layer tool {
  body { margin: 0; }
  *, *::before, *::after { transition: none !important; animation: none !important; }
}`;

const MAX_HEIGHT = 4000;
/** The screen height that `100vh` stands for, whatever the component's own height is. */
const SCREEN_HEIGHT = 640;

/**
 * Shows pasted code as a live page that can't run scripts, load anything or navigate.
 *
 * `allow-same-origin` lets us read its styles. Never add `allow-scripts` beside it:
 * together they would let pasted code reach this page.
 */
export async function createFrame(host: HTMLElement, html: string, css: string): Promise<Frame> {
  const element = document.createElement('iframe');
  element.setAttribute('sandbox', 'allow-same-origin');
  element.title = 'Pasted component';
  // Its links and buttons do nothing here, so the keyboard shouldn't get stuck in them.
  element.inert = true;
  // It's as tall as its content. A scrollbar for one frame would change the layout.
  element.setAttribute('scrolling', 'no');
  element.srcdoc = `<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="${POLICY}"><style data-tool>${TOOL_CSS}</style></head><body>${html}</body></html>`;
  await new Promise((resolve) => {
    element.addEventListener('load', resolve, { once: true });
    host.append(element);
  });
  const doc = element.contentDocument!;

  // As text, so that "</style>" in the pasted CSS can't turn into markup.
  const style = doc.createElement('style');
  style.textContent = css;
  doc.head.append(style);

  // The sandbox still lets an ordinary link load another page in the frame.
  const block = (e: Event) => e.preventDefault();
  for (const type of ['click', 'auxclick', 'submit']) doc.addEventListener(type, block, true);

  // In our layer, so that a definition in the pasted CSS still wins.
  const tokenStyle = doc.createElement('style');
  tokenStyle.dataset.tool = '';
  doc.head.append(tokenStyle);

  // In the same layer as the rule that turns transitions off, and after it, so this one wins.
  const glideStyle = doc.createElement('style');
  glideStyle.dataset.tool = '';
  doc.head.append(glideStyle);

  const setHeight = (px: number) => {
    element.style.height = `${Math.min(MAX_HEIGHT, Math.max(1, Math.ceil(px)))}px`;
  };
  const flowHeight = () => doc.documentElement.getBoundingClientRect().height;
  /** How tall the page is on a screen of a given height, with anything that sits outside the flow. */
  const heightOn = (screen: number) => {
    element.style.height = `${screen}px`;
    const scroll = doc.documentElement.scrollHeight;
    if (scroll > screen) return scroll;
    let bottom = Math.max(flowHeight(), doc.body.scrollHeight === screen ? 0 : doc.body.scrollHeight);
    for (const child of doc.body.querySelectorAll('*')) {
      const { position } = doc.defaultView!.getComputedStyle(child);
      if (position === 'fixed' || position === 'absolute') bottom = Math.max(bottom, child.getBoundingClientRect().bottom);
    }
    return Math.min(screen, bottom);
  };

  // Most components are as tall as their content, whatever the screen. Others use `100vh`, `height: 100%`
  // or `position: fixed`. Those are always measured on the same screen, or they'd grow with the frame.
  let simple = true;
  const fitHeight = () => setHeight(simple ? flowHeight() : heightOn(SCREEN_HEIGHT));
  const fitScreen = () => {
    const height = heightOn(SCREEN_HEIGHT);
    const flow = flowHeight();
    simple = Math.abs(flow - height) < 1 && Math.abs(heightOn(SCREEN_HEIGHT + 200) - height) < 1;
    setHeight(height);
  };
  const observer = new ResizeObserver(fitHeight);
  observer.observe(doc.documentElement);
  observer.observe(doc.body);
  fitScreen();

  // An edit can still say `var(--space-3)` after the scale has moved on, so old names stay defined.
  const defined = new Map<string, string>();

  return {
    element,
    doc,
    setWidth(px) {
      element.style.width = `${px}px`;
      fitScreen();
    },
    setTokens(tokens) {
      for (const { name, text } of tokens) if (name) defined.set(name, text);
      const named = [...defined].map(([name, text]) => `${name}: ${text};`);
      tokenStyle.textContent = `@layer tool { :root { ${named.join(' ')} } }`;
    },
    setGlide(ms) {
      const css = ms
        ? `@layer tool { * { transition: ${['padding', 'row-gap', 'column-gap'].map((prop) => `${prop} ${ms}ms ease-out`).join(', ')} !important; } }`
        : '';
      if (glideStyle.textContent !== css) glideStyle.textContent = css;
    },
    destroy() {
      observer.disconnect();
      element.remove();
    },
  };
}
