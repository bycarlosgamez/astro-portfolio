import { END, FINISHED, textOf, viewOf } from './state.ts';
import { LOGO } from './texts.ts';
import type { Entry } from './zip.ts';

/** The folder to take away. The output folders are empty, so an old review isn't taken for a new one. */
export function folderToTake(): Entry[] {
  // A folder with something in it needs no entry of its own.
  const { paths } = viewOf(FINISHED);
  const needed = paths.filter((path) => !path.endsWith('/') || !paths.some((one) => one !== path && one.startsWith(path)));
  const files = needed.map((path): Entry => {
    if (path.includes('/output/')) return { path: `${path.split('/output/')[0]}/output/`, text: '' };
    if (path.endsWith('logo.svg')) return { path, text: LOGO };
    return { path, text: `${textOf({ ...FINISHED, at: END }, path)!.map(({ text }) => text).join('\n')}\n` };
  });
  // For versions of Claude Code that don't read AGENTS.md by themselves.
  return [...files, { path: 'CLAUDE.md', text: '@AGENTS.md\n' }].map(({ path, text }) => ({ path: `design-system/${path}`, text }));
}
