import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { expectedPages, lintRecords, ROOT } from '../../scripts/docs/schema.ts';
import { lintFields, parseRecords } from '../../scripts/docs/records.ts';

test('every public record field has a summary and one valid @source', () => {
  expect(lintRecords()).toEqual([]);
});

test('docs/schema pages match what the generator derives', () => {
  for (const [path, text] of expectedPages()) expect(readFileSync(`${ROOT}/${path}`, 'utf8')).toBe(text);
});

test('the lint rejects missing, unknown and dangling sources', () => {
  const dir = `${ROOT}/.cache`;
  const file = `${dir}/lint-fixture.ts`;
  require('node:fs').mkdirSync(dir, { recursive: true });
  require('node:fs').writeFileSync(file, `interface A {\n  /** Ok. @source pkmn */\n  ok: string;\n  bare: string;\n  /** Bad. @source wiki */\n  bad: string;\n  /** Gone. @source curated:tables/nope.json */\n  gone: string;\n}\n`);
  const all = parseRecords(file);
  const problems = lintFields(all, ['A'], ROOT);
  expect(problems.some(p => p.startsWith('A.bare: missing TSDoc summary'))).toBe(true);
  expect(problems.some(p => p.includes('A.bad: invalid @source'))).toBe(true);
  expect(problems.some(p => p.includes('A.gone: curated path'))).toBe(true);
  expect(problems.some(p => p.startsWith('A.ok'))).toBe(false);
});
