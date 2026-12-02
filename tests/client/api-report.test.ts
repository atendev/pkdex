import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderApiReport, reportPath } from '../../scripts/api-report.ts';

test('api/pkdex.d.ts matches the declarations tsc emits, so a public change shows in review (run `bun run api-report`)', () => {
  const committed = readFileSync(reportPath, 'utf8');
  expect(renderApiReport()).toBe(committed);
  expect(committed).toContain('export declare function createDex');
  expect(committed).toContain('interface Dex');
}, 180_000);
