import { MAX_FILE_BYTES } from './layout';

/** Leaves room under `MAX_FILE_BYTES` for a part to grow between releases. */
export const PART_BYTES = 800_000;

export interface PartLimits {
  maxBytes?: number;
  maxRecords?: number;
}

/**
 * Splits a folder too big for one file into `{dir}/1.json`, `2.json` and so on, plus the `{dir}/index.json` that
 * `index` makes from the parts. Records keep their order and are never cut: one over `maxBytes` gets its own part,
 * and the file budget fails it if it also passes `MAX_FILE_BYTES`.
 */
export function splitParts<T>(dir: string, records: readonly T[], index: (parts: readonly (readonly T[])[]) => unknown, limits: PartLimits = {}): [path: string, value: unknown][] {
  const { maxBytes = PART_BYTES, maxRecords = Infinity } = limits;
  if (maxBytes > MAX_FILE_BYTES) throw new Error(`${dir}: a part limit of ${maxBytes} bytes is over the ${MAX_FILE_BYTES} byte file limit`);
  const parts: T[][] = [];
  let size = 0;
  for (const record of records) {
    const added = Buffer.byteLength(JSON.stringify(record)) + 1;
    const last = parts.at(-1);
    if (last && last.length < maxRecords && size + added <= maxBytes) {
      last.push(record);
      size += added;
    } else {
      parts.push([record]);
      size = added + 1;
    }
  }
  return [[`${dir}/index.json`, index(parts)], ...parts.map((part, i): [string, unknown] => [`${dir}/${i + 1}.json`, part])];
}
