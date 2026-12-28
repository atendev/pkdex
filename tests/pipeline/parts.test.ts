import { describe, expect, test } from 'bun:test';
import { MAX_FILE_BYTES } from '../../scripts/pipeline/layout';
import { PART_BYTES, splitParts } from '../../scripts/pipeline/parts';
import { createCore } from '../../src/core.ts';
import { SCHEMA_VERSION } from '../../src/generated/version.ts';
import { Loader } from '../../src/loader.ts';
import { splitFolder } from '../../src/parts.ts';

type Rec = { id: string; text: string };
const records: Rec[] = Array.from({ length: 300 }, (_, i) => ({ id: `r-${i}`, text: 'é'.repeat(2000 + i) }));
const rows = (parts: readonly (readonly Rec[])[]) => parts.flatMap((part, i) => part.map(r => ({ id: r.id, part: i + 1 })));
const split = (of = records, limits = {}) => new Map(splitParts('trainers/x', of, rows, limits));
const partsOf = (files: Map<string, unknown>) => [...files].filter(([p]) => !p.endsWith('index.json')).map(([, v]) => v as Rec[]);

describe('splitParts', () => {
  test('a folder over 1 MB splits into numbered parts and no record is cut in two', () => {
    expect(Buffer.byteLength(JSON.stringify(records))).toBeGreaterThan(MAX_FILE_BYTES);
    const files = split();
    expect([...files.keys()]).toEqual(['trainers/x/index.json', 'trainers/x/1.json', 'trainers/x/2.json']);
    expect(partsOf(files).flat()).toEqual(records);
    for (const part of partsOf(files)) expect(Buffer.byteLength(JSON.stringify(part))).toBeLessThanOrEqual(PART_BYTES);
  });

  test('a part fills to the byte limit exactly', () => {
    const two = records.slice(0, 2);
    const maxBytes = Buffer.byteLength(JSON.stringify(two));
    expect(partsOf(split(two, { maxBytes }))).toHaveLength(1);
    expect(partsOf(split(two, { maxBytes: maxBytes - 1 }))).toHaveLength(2);
  });

  test('a record count limit also closes a part', () => {
    expect(partsOf(split(records.slice(0, 5), { maxRecords: 2 })).map(p => p.length)).toEqual([2, 2, 1]);
  });

  test('a record over the limit gets its own part', () => {
    expect(partsOf(split(records.slice(0, 3), { maxBytes: 10 })).map(p => p.length)).toEqual([1, 1, 1]);
  });

  test('a part limit over the file limit is refused', () => {
    expect(() => split(records, { maxBytes: MAX_FILE_BYTES + 1 })).toThrow('file limit');
  });
});

describe('splitFolder', () => {
  const open = () => {
    const files = split();
    const reads: string[] = [];
    const loader = new Loader({
      async read(path) {
        reads.push(path);
        if (path === 'meta.json') return JSON.stringify({ schemaVersion: SCHEMA_VERSION });
        return files.has(path) ? JSON.stringify(files.get(path)) : undefined;
      },
    }, true);
    const core = createCore(loader, true, undefined);
    return { reads, folder: (dir: string) => splitFolder<{ id: string; part: number }, Rec>(core, dir) };
  };

  test('reads nothing until asked, then only the index and the part that holds the record', async () => {
    const { reads, folder } = open();
    const trainers = folder('trainers/x');
    expect(reads).toEqual([]);
    expect(await trainers.get('r-299')).toEqual(records[299]!);
    expect(await trainers.get('r-298')).toEqual(records[298]!);
    expect(reads).toEqual(['meta.json', 'trainers/x/index.json', 'trainers/x/2.json']);
  });

  test('an unknown ID or folder is empty', async () => {
    const { folder } = open();
    expect(await folder('trainers/x').get('nobody')).toBeUndefined();
    expect((await folder('trainers/none').index()).rows).toEqual([]);
    expect(await folder('trainers/none').get('r-0')).toBeUndefined();
  });
});
