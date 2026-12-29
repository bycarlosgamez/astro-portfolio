import type { FileId, Request } from './files.ts';

/** What gets read, in order. Without the entry file, nothing says where the others are. */
export const readFiles = ({ path }: Request, away: FileId | null): FileId[] =>
  away === 'agents' ? [] : path.map(({ file }) => file).filter((file) => file !== away);

/** Taking away a file this request doesn't need changes nothing. */
export const resultKey = ({ path }: Request, away: FileId | null): FileId | 'all' =>
  path.some(({ file }) => file === away) ? away! : 'all';
