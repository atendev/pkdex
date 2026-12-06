import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { PkdexError } from './errors.js';
import type { DataReader } from './source.js';

/** Reads files below a directory URL. A missing file is `undefined`, any other failure is `load-failed`. */
export function fileReader(root: URL): DataReader {
  const base = root.href.endsWith('/') ? root : new URL(`${root.href}/`);
  return {
    async read(path) {
      let file: string;
      try {
        file = fileURLToPath(new URL(path, base));
        return await readFile(file, 'utf8');
      } catch (cause) {
        if ((cause as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
        throw new PkdexError('load-failed', `could not read ${path}`, { path, cause });
      }
    },
  };
}
