import { expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { smokePack } from '../../scripts/smoke-pack.ts';

const hasData = existsSync(new URL('../../data/meta.json', import.meta.url));
if (!hasData && process.env.PKDEX_REQUIRE_DATA === '1') throw new Error('PKDEX_REQUIRE_DATA=1 but data/ is not built, so run `bun run build`');

test.skipIf(!hasData)('the packed tarball installs and the node entry reads its own data', () => {
  const { files, output } = smokePack();
  expect(output).toMatch(/^ok /);
  expect(files).toContain('dist/index.js');
  expect(files).toContain('dist/index.node.js');
  expect(files).toContain('dist/index.d.ts');
  expect(files).toContain('data/meta.json');
  expect(files).toContain('LICENSE-DATA');
  expect(files.some(f => f.startsWith('src/') || f.startsWith('tests/') || f.startsWith('.plan/') || f.startsWith('scripts/'))).toBe(false);
}, 600_000);
