import { createClient } from './client.js';
import type { Dex } from './dex.js';
import { PACKAGE_VERSION } from './generated/version.js';
import type { DexOptions } from './options.js';
import { jsdelivrBase, urlReader } from './source.js';

/** Creates a client. This `default` entry reads from jsDelivr, pinned to this package's exact version. */
export function createDex(options?: DexOptions): Dex {
  return createClient(() => urlReader(jsdelivrBase(PACKAGE_VERSION)), options);
}

export * from './exports.js';
