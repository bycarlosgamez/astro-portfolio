import { FILES, type FileId, type Request } from './files.ts';

const fileOf = (id: FileId) => FILES.find((file) => file.id === id)!;

/** What gets read, in order: files the tool looks for by itself, and files that something it read points to. */
export function readFiles({ path }: Request, away: FileId | null): FileId[] {
  const read: FileId[] = [];
  for (const { file } of path) {
    if (file === away) continue;
    if (fileOf(file).byItself || read.some((id) => fileOf(id).pointsTo.includes(file))) read.push(file);
  }
  return read;
}

/** The last file read before this one that points to it. Null when the tool finds it by itself. */
export function foundThrough({ path }: Request, file: FileId): FileId | null {
  if (fileOf(file).byItself) return null;
  const at = path.findIndex((step) => step.file === file);
  // A file this request doesn't need is still listed in the entry file.
  if (at < 0) return 'agents';
  return path.slice(0, at).map((step) => step.file).filter((id) => fileOf(id).pointsTo.includes(file)).at(-1)!;
}

/** Taking away a file this request doesn't need changes nothing. */
export const resultKey = ({ path }: Request, away: FileId | null): FileId | 'all' =>
  path.some(({ file }) => file === away) ? away! : 'all';
