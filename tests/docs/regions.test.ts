import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { checkMarkers, fillRegions, markerProblems, REGION_FILES } from '../../scripts/docs/regions.ts';
import { ROOT } from '../../scripts/docs/schema.ts';

test('region markers in README and limitations are well formed', () => {
  expect(checkMarkers()).toEqual([]);
});

test('filling regions is deterministic and idempotent', () => {
  for (const f of REGION_FILES) {
    const text = readFileSync(`${ROOT}/${f.path}`, 'utf8');
    const once = fillRegions(text, f.regions, ROOT);
    expect(fillRegions(once, f.regions, ROOT)).toBe(once);
    expect(once).toBe(text);
  }
});

test('marker checks reject unknown, missing, unclosed, nested and duplicate regions', () => {
  const b = (n: string) => `<!-- generated:begin ${n} -->`;
  const e = (n: string) => `<!-- generated:end ${n} -->`;
  expect(markerProblems(`${b('a')}\n${e('a')}`, ['a'])).toEqual([]);
  expect(markerProblems('', ['a'])).toEqual(['region a is missing']);
  expect(markerProblems(`${b('a')}`, ['a'])).toContain('region a is never closed');
  expect(markerProblems(`${b('x')}${e('x')}${b('a')}${e('a')}`, ['a'])).toContain('unknown region x');
  expect(markerProblems(`${b('a')}${b('c')}${e('c')}${e('a')}`, ['a', 'c']).length).toBeGreaterThan(0);
  expect(markerProblems(`${b('a')}${e('a')}${b('a')}${e('a')}`, ['a'])).toContain('region a appears twice');
  expect(markerProblems(`${e('a')}`, ['a'])).toContain('end of a has no matching begin');
});

test('exception reasons and the generated limitations page cite no internal spec section', () => {
  for (const f of new Bun.Glob('exceptions/*.json').scanSync({ cwd: ROOT })) {
    const { entries } = JSON.parse(readFileSync(`${ROOT}/${f}`, 'utf8')) as { entries: { reason: string }[] };
    for (const e of entries) expect(e.reason, f).not.toMatch(/\bspec \d|licensing asset/);
  }
  expect(readFileSync(`${ROOT}/docs/limitations.md`, 'utf8')).not.toMatch(/\bspec \d/);
});

test('shipped TSDoc cites no internal spec section', () => {
  const files = [...new Bun.Glob('src/**/*.ts').scanSync({ cwd: ROOT })].map(f => `${ROOT}/${f}`);
  files.push(`${ROOT}/api/pkdex.d.ts`);
  for (const f of files) expect(readFileSync(f, 'utf8'), f).not.toMatch(/\(spec \d/);
});
