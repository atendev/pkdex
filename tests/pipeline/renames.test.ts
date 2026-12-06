import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { flattenRenames, neverShipped, parseLegacyIds, parseRenames, unknownFroms, type RenameEntry } from '../../scripts/pipeline/renames';

const e = (type: string, from: string, to: string): RenameEntry => ({ type, from, to, reason: 'r', added: '2026-12-05' });
const ids = { moves: ['c', 'z'] };

describe('parseRenames', () => {
  test('accepts a well-formed file', () => {
    expect(parseRenames('f', { entries: [e('moves', 'a', 'c')] })).toEqual({ entries: [e('moves', 'a', 'c')], errors: [] });
  });

  test('rejects missing fields, unknown fields, bad dates and a repeated from', () => {
    const bad = { entries: [{ type: 'moves', from: 'a', to: 'c', added: '2026-12-05' }, { ...e('moves', 'b', 'c'), added: 'today' }, { ...e('moves', 'd', 'c'), x: 1 }, e('moves', 'f', 'c'), e('moves', 'f', 'z')] };
    const { entries, errors } = parseRenames('f', bad);
    expect(entries).toEqual([e('moves', 'f', 'c')]);
    expect(errors).toHaveLength(4);
  });

  test('rejects a file without an entries array', () => {
    expect(parseRenames('f', []).errors).toHaveLength(1);
  });
});

describe('flattenRenames', () => {
  test('flattens chains and sorts keys', () => {
    const r = flattenRenames([e('moves', 'b', 'c'), e('moves', 'a', 'b')], ids);
    expect(r.errors).toEqual([]);
    expect(JSON.stringify(r.table)).toBe('{"moves":{"a":"c","b":"c"}}');
  });

  test('fails a target that is not a current ID of its type', () => {
    expect(flattenRenames([e('items', 'a', 'c')], ids).errors[0]).toContain('not a current items ID');
  });

  test('fails a from that is a current ID', () => {
    expect(flattenRenames([e('moves', 'z', 'c')], ids).errors[0]).toContain('is a current ID');
  });

  test('fails a cycle', () => {
    const errors = flattenRenames([e('moves', 'a', 'b'), e('moves', 'b', 'a')], ids).errors;
    expect(errors).toHaveLength(2);
    expect(errors[0]).toContain('cycle');
  });
});

describe('unknownFroms', () => {
  test('accepts a from in any known list', () => {
    const entries = [e('moves', 'a', 'c'), e('moves', 'b', 'c'), e('moves', 'typo', 'c')];
    expect(unknownFroms(entries, [{ moves: ['a'] }, { moves: ['b'] }]).map(x => x.from)).toEqual(['typo']);
  });
});

describe('neverShipped', () => {
  const entries = [e('moves', 'legacy', 'c'), e('moves', 'shipped', 'c'), e('moves', 'listed', 'c'), e('moves', 'typo', 'c')];
  const legacy = { moves: ['legacy'] };

  test('with a baseline, accepts its IDs, its table and the 0.1.x IDs', () => {
    const errors = neverShipped(entries, legacy, { ids: { moves: ['shipped'] }, renames: { moves: { listed: 'c' } } });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toStartWith('moves:typo');
  });

  test('without a baseline, accepts only 0.1.x IDs', () => {
    expect(neverShipped(entries, legacy, null)).toHaveLength(3);
  });
});

describe('committed curated file', () => {
  const root = resolve(import.meta.dirname, '../..');
  const read = (path: string) => JSON.parse(readFileSync(join(root, path), 'utf8'));
  const { entries, errors } = parseRenames('curated/renames.json', read('curated/renames.json'));
  const legacy = parseLegacyIds(read('curated/legacy-ids.json'));
  const current: Record<string, string[]> = read('manifests/ids.json').ids;

  test('parses, flattens against the committed ID list and names only 0.1.x IDs', () => {
    expect(errors).toEqual([]);
    expect(flattenRenames(entries, current).errors).toEqual([]);
    expect(unknownFroms(entries, [legacy])).toEqual([]);
  });

  test('covers every removed 0.1.x ID except the split DLC games', () => {
    const covered = new Set(entries.map(x => `${x.type}:${x.from}`));
    const missing = Object.entries(legacy).flatMap(([type, list]) => list.filter(id => !current[type]!.includes(id) && !covered.has(`${type}:${id}`)).map(id => `${type}:${id}`));
    expect(missing.sort()).toEqual(['games:the-crown-tundra', 'games:the-indigo-disk', 'games:the-isle-of-armor', 'games:the-teal-mask']);
  });
});
