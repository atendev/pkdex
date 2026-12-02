import { expect, test } from 'bun:test';
import { cpSync, existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { anchors, checkLinks, checkRemovedSprites, checkSnippets, slug, tsBlocks } from '../../scripts/docs/check.ts';
import { ROOT } from '../../scripts/docs/schema.ts';

function repo(files: Record<string, string>): string {
  const root = mkdtempSync(`${tmpdir()}/pkdex-docs-`);
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(`${root}/${path}`.replace(/\/[^/]*$/, ''), { recursive: true });
    writeFileSync(`${root}/${path}`, text);
  }
  return root;
}

test('slugs follow GitHub heading rules', () => {
  expect(slug('`get`, `list` and filters')).toBe('get-list-and-filters');
  expect(slug('Errors, immutability and cancellation')).toBe('errors-immutability-and-cancellation');
  expect(slug('Pokédex coverage')).toBe('pokédex-coverage');
  expect([...anchors('# A\n## A\n```\n# no\n```\n## A')]).toEqual(['a', 'a-1', 'a-2']);
});

test('links: broken paths and missing anchors fail, externals and code do not', () => {
  const root = repo({
    'README.md': '# Top\n\n[ok](./docs/a.md#intro) [self](#top) [bad](./nope.md) [badanchor](./docs/a.md#gone) [ext](https://x.test/y#z)\n`[code](./nothing.md)`\n\n```\n[fenced](./nothing.md)\n```\n[ref]: ./docs/a.md\n',
    'docs/a.md': '## Intro\n',
  });
  expect(checkLinks(root, ['README.md', 'docs/a.md']).sort()).toEqual([
    'README.md:3: broken link ./nope.md',
    'README.md:3: no anchor #gone in docs/a.md',
  ]);
});

test('removed sprite methods are caught in README and docs only', () => {
  const root = repo({ 'README.md': 'call getSprites()\n', 'docs/x.md': 'getAllSprites\n', 'CHANGELOG.md': 'getSprites removed\n' });
  expect(checkRemovedSprites(root, ['README.md', 'docs/x.md', 'CHANGELOG.md']).length).toBe(2);
});

test.skipIf(!existsSync(`${ROOT}/dist/index.d.ts`))('ts blocks are extracted and typechecked against the built declarations', () => {
  expect(tsBlocks('x\n```ts\nconst a = 1;\n```\n```sh\nls\n```\n').map(b => b.code)).toEqual(['const a = 1;']);
  const root = repo({ 'README.md': '```ts\nimport { createDex } from \'pkdex\';\nconst n: number = await createDex();\n```\n' });
  mkdirSync(`${root}/dist`);
  cpSync(`${ROOT}/dist`, `${root}/dist`, { recursive: true });
  mkdirSync(`${root}/node_modules`);
  require('node:fs').symlinkSync(`${ROOT}/node_modules/.bin`, `${root}/node_modules/.bin`);
  require('node:fs').symlinkSync(`${ROOT}/node_modules/@types`, `${root}/node_modules/@types`);
  const problems = checkSnippets(root, ['README.md']);
  expect(problems.length).toBeGreaterThan(0);
  expect(problems[0]).toContain('README.md:1');
});
