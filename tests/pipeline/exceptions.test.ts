import { describe, expect, test } from 'bun:test';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ExceptionSet, loadAllExceptions, loadExceptions, parseExceptions } from '../../scripts/pipeline/exceptions';
import { cleanupTempDirs, tempDir } from './helpers';

cleanupTempDirs();

const entry = { key: 'pikachu', reason: 'known gap', added: '2026-01-31' };

describe('parseExceptions', () => {
  test('accepts valid entries in file order', () => {
    const { entries, errors } = parseExceptions('f.json', { entries: [entry, { ...entry, key: 'eevee' }] });
    expect(errors).toEqual([]);
    expect(entries.map(e => e.key)).toEqual(['pikachu', 'eevee']);
  });

  test('reports missing fields, bad dates, unknown fields and duplicates', () => {
    const { entries, errors } = parseExceptions('f.json', {
      extra: 1,
      entries: [
        { key: 'a', added: '2026-01-31' },
        { key: 'b', reason: 'r', added: '31/01/2026' },
        { key: 'c', reason: 'r', added: '2026-01-31', note: 'x' },
        entry,
        entry,
        'nope',
      ],
    });
    expect(entries.map(e => e.key)).toEqual(['pikachu']);
    expect(errors.join('\n')).toContain('unknown top-level field "extra"');
    expect(errors.join('\n')).toContain('missing "reason"');
    expect(errors.join('\n')).toContain('"added" must be a date');
    expect(errors.join('\n')).toContain('unknown field "note"');
    expect(errors.join('\n')).toContain('duplicate key "pikachu"');
    expect(errors.join('\n')).toContain('not an object');
  });

  test('rejects a file without an entries array', () => {
    expect(parseExceptions('f.json', []).errors).toHaveLength(1);
    expect(parseExceptions('f.json', { entries: 3 }).errors).toHaveLength(1);
  });
});

describe('ExceptionSet', () => {
  test('allows known keys and reports unmatched entries as stale', () => {
    const set = new ExceptionSet('c', [entry, { ...entry, key: 'eevee' }]);
    expect(set.allows('pikachu')).toBe(true);
    expect(set.allows('mew')).toBe(false);
    expect(set.stale().map(e => e.key)).toEqual(['eevee']);
    expect(set.size).toBe(2);
  });
});

describe('loading', () => {
  test('a missing file or directory means no exceptions', async () => {
    const dir = join(await tempDir(), 'none');
    expect((await loadExceptions('x', dir)).size).toBe(0);
    expect(await loadAllExceptions(dir)).toEqual([]);
  });

  test('loads one set per file, named after the check, and reports invalid JSON', async () => {
    const dir = await tempDir();
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, 'abilities.json'), JSON.stringify({ entries: [entry] }));
    await writeFile(join(dir, 'broken.json'), '{nope');
    await writeFile(join(dir, 'readme.txt'), 'ignored');
    const sets = await loadAllExceptions(dir);
    expect(sets.map(s => s.check)).toEqual(['abilities', 'broken']);
    expect(sets[0]!.size).toBe(1);
    expect(sets[1]!.errors[0]).toContain('invalid JSON');
  });
});
