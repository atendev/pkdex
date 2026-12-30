import { describe, expect, test } from 'bun:test';
import { Glob } from 'bun';

const BANNED = ['slugify', 'deSlugify', 'toSlug', 'showdownSlugify', 'SHOWDOWN_SLUG_OVERRIDES', 'DEFAULT_FORM_SUFFIXES', 'POKEAPI_SLUG_MAP', 'normalizeSlug'];
const OWNER = 'scripts/ids/toId.ts';

const stripComments = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

async function sources(): Promise<{ path: string; text: string }[]> {
  const out: { path: string; text: string }[] = [];
  for (const pattern of ['scripts/**/*.ts', 'src/**/*.ts']) {
    for await (const path of new Glob(pattern).scan('.')) {
      if (path === OWNER) continue;
      out.push({ path, text: stripComments(await Bun.file(path).text()) });
    }
  }
  return out;
}

/** The ways code outside `toId` could build an ID by string manipulation (spec 5.1, 12.7 suite 5). */
const DERIVATIONS: { name: string; test: (statement: string) => boolean }[] = [
  { name: 'toLowerCase with a replace that writes a hyphen', test: s => /toLowerCase\(\)/.test(s) && /\.replace(All)?\([^;]*,\s*(['"`])-\2\s*\)/.test(s) },
  { name: 'a replace that writes a hyphen, then toLowerCase', test: s => /\.replace(All)?\([^;]*,\s*(['"`])-\2\s*\)[^;]*toLowerCase\(\)/.test(s) },
  { name: 'diacritic stripping with normalize', test: s => /\.normalize\(\s*['"`]NFK?D['"`]\s*\)/.test(s) },
  { name: 'a regex that replaces non-alphanumerics', test: s => /\.replace(All)?\(\s*\/\[\^a-z0-9[^\]]*\]/i.test(s) },
];

describe('toId lint', () => {
  test('finds source files to scan', async () => {
    const files = await sources();
    expect(files.length).toBeGreaterThan(20);
    expect(files.some(f => f.path === 'scripts/pipeline/build.ts')).toBe(true);
    expect(files.some(f => f.path === 'src/client.ts')).toBe(true);
  });

  test('no legacy slug code remains', async () => {
    const hits: string[] = [];
    for (const { path, text } of await sources()) {
      for (const name of BANNED) if (new RegExp(`\\b${name}\\b`).test(text)) hits.push(`${path}: ${name}`);
    }
    expect(hits).toEqual([]);
  });

  test('the legacy slug module is gone', async () => {
    expect(await Bun.file('scripts/utils/slugify.ts').exists()).toBe(false);
  });

  test('no code outside toId derives an ID by string manipulation', async () => {
    const hits: string[] = [];
    for (const { path, text } of await sources()) {
      for (const statement of text.split(';')) {
        // `comparable` folds sentences to compare two sources. It builds no ID.
        if (path === 'scripts/build/lib/secondSource.ts') continue;
        for (const rule of DERIVATIONS) if (rule.test(statement)) hits.push(`${path}: ${rule.name}: ${statement.trim().slice(0, 80)}`);
      }
    }
    expect(hits).toEqual([]);
  });

  test('the rules catch the patterns they target', () => {
    const bad = [
      "const id = name.toLowerCase().replace(/ /g, '-')",
      "const id = name.replace(/\\s+/g, '-').toLowerCase()",
      "name.normalize('NFD')",
      "name.replace(/[^a-z0-9]/g, '')",
    ];
    for (const line of bad) expect(DERIVATIONS.some(r => r.test(line))).toBe(true);
    expect(DERIVATIONS.some(r => r.test("const k = key.toLowerCase()"))).toBe(false);
  });
});
