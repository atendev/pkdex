import { PkdexError } from './errors.js';

/** The seam for mirrors, the release zip and test fixtures. `undefined` means only "file missing". */
export interface DataReader {
  read(path: string): Promise<string | undefined>;
}

export type DataSource = string | DataReader;

const withSlash = (base: string): string => (base.endsWith('/') ? base : `${base}/`);

/** Reads `path` under a base URL with `fetch`. A 404 is a missing file, any other failure is `load-failed`. */
export function urlReader(base: string, fetchImpl: (url: string) => Promise<Response> = url => fetch(url)): DataReader {
  const root = withSlash(base);
  return {
    async read(path) {
      const url = root + path;
      let response: Response;
      try {
        response = await fetchImpl(url);
      } catch (cause) {
        throw new PkdexError('load-failed', `could not fetch ${url}`, { path, cause });
      }
      if (response.status === 404) return undefined;
      if (!response.ok) throw new PkdexError('load-failed', `${url} answered ${response.status}`, { path });
      try {
        return await response.text();
      } catch (cause) {
        throw new PkdexError('load-failed', `could not read the body of ${url}`, { path, cause });
      }
    },
  };
}

/** The `default` condition's source: jsDelivr, pinned to the exact package version baked in at build. */
export const jsdelivrBase = (version: string): string => `https://cdn.jsdelivr.net/npm/pkdex@${version}/data/`;

export const isReader = (v: unknown): v is DataReader => typeof v === 'object' && v !== null && typeof (v as DataReader).read === 'function';
