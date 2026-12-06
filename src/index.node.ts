import { createClient } from './client.js';
import type { Dex } from './dex.js';
import type { DexOptions } from './options.js';
import { fileReader } from './source.node.js';

/** Creates a client. This `node` entry reads the installed package's `data/` directory. */
export function createDex(options?: DexOptions): Dex {
  return createClient(() => fileReader(new URL('../data/', import.meta.url)), options);
}

export * from './exports.js';
