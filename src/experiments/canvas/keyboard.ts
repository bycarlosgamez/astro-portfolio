export type Command =
  | { type: 'cycle'; step: 1 | -1; add: boolean }
  | { type: 'arrow'; dx: number; dy: number; resize: boolean }
  | {
      type:
        | 'delete'
        | 'selectAll'
        | 'undo'
        | 'redo'
        | 'zoomIn'
        | 'zoomOut'
        | 'zoomReset'
        | 'fit'
        | 'clear';
    };

const ARROWS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const PLAIN: Record<string, Exclude<Command['type'], 'cycle' | 'arrow'>> = {
  Delete: 'delete',
  Backspace: 'delete',
  Escape: 'clear',
  '+': 'zoomIn',
  '=': 'zoomIn',
  '-': 'zoomOut',
  '0': 'zoomReset',
  '1': 'fit',
};

/** The command for a key press, or null when the key belongs to the browser. */
export function commandFor(
  e: Pick<KeyboardEvent, 'key' | 'shiftKey' | 'altKey' | 'ctrlKey' | 'metaKey'>,
): Command | null {
  const letter = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey) {
    if (e.altKey) return null;
    if (letter === 'z') return { type: e.shiftKey ? 'redo' : 'undo' };
    if (letter === 'a' && !e.shiftKey) return { type: 'selectAll' };
    return null;
  }
  const arrow = ARROWS[e.key];
  if (arrow) {
    const by = e.shiftKey ? 10 : 1;
    // `|| 0` avoids -0.
    return { type: 'arrow', dx: arrow[0] * by || 0, dy: arrow[1] * by || 0, resize: e.altKey };
  }
  if (e.altKey) return null;
  if (letter === 'n' || letter === 'p') {
    return { type: 'cycle', step: letter === 'n' ? 1 : -1, add: e.shiftKey };
  }
  const type = PLAIN[e.key];
  return type ? { type } : null;
}

export function attachKeyboard(stage: HTMLElement, run: (command: Command) => void): () => void {
  const onKeyDown = (e: KeyboardEvent) => {
    const command = commandFor(e);
    if (!command) return;
    e.preventDefault();
    run(command);
  };
  stage.addEventListener('keydown', onKeyDown);
  return () => stage.removeEventListener('keydown', onKeyDown);
}
