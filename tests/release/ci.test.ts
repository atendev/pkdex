import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const workflow = readFileSync('.github/workflows/ci.yml', 'utf8');
const job = (name: string) => workflow.split(/\n(?= {2}\S)/).find(s => s.startsWith(`  ${name}:`)) ?? '';

describe('ci.yml runs the history fixture and the API freshness check (spec 12.5)', () => {
  test('the test job runs every test, the history fixture build included, and no job runs a live build', () => {
    expect(job('test')).toContain('run: bun test tests');
    expect(workflow).not.toMatch(/bun run build(?!:fixtures\s)(?![\w-])|build:data|--online/);
  });

  test('the docs job regenerates the API report and fails on a diff of api/', () => {
    const docs = job('docs');
    const run = docs.indexOf('bun run api-report');
    const diff = docs.indexOf('git diff --exit-code api/');
    expect(run).toBeGreaterThan(-1);
    expect(diff).toBeGreaterThan(run);
  });

  test('the API report step comes after the declarations it reads are built', () => {
    const docs = job('docs');
    expect(docs.indexOf('tsc -p tsconfig.build.json')).toBeGreaterThan(-1);
    expect(docs.indexOf('tsc -p tsconfig.build.json')).toBeLessThan(docs.indexOf('bun run api-report'));
  });

  test('the preview job builds the data from the fixtures', () => {
    expect(job('preview')).toContain('bun run build:fixtures');
  });
});
