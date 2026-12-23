import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { expectedPages, lintRecords, PAGES, ROOT } from '../../scripts/docs/schema.ts';
import { historyFields } from '../../scripts/docs/historyPages.ts';
import { sideGameFields } from '../../scripts/docs/sideGameFields.ts';
import { SIDE_GAMES } from '../../scripts/history/groups.ts';
import { inferredFields } from '../../scripts/docs/regions.ts';
import { lintFields, pageInterfaces, parseRecords } from '../../scripts/docs/records.ts';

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

const withRecords = (body: string): ReturnType<typeof parseRecords> => {
  const dir = `${ROOT}/.cache`;
  require('node:fs').mkdirSync(dir, { recursive: true });
  const file = `${dir}/history-lint-fixture.ts`;
  require('node:fs').writeFileSync(file, body);
  try { return parseRecords(file); } finally { require('node:fs').rmSync(file); }
};

test('the lint needs @mechanic on every @history field and @source derived on the history map', () => {
  const all = withRecords([
    'interface A {',
    '  /** Tagged. @source pkmn @history @mechanic none */',
    '  tagged: number;',
    '  /** No governor. @source pkmn @history */',
    '  bare: number;',
    '  /** Wrong source. @source pkmn */',
    '  history?: History;',
    '}',
    'interface B {',
    '  /** Right source. @source derived */',
    '  history?: History;',
    '}',
  ].join('\n'));
  const problems = lintFields(all, ['A', 'B'], ROOT);
  expect(problems.filter(p => p.startsWith('A.tagged'))).toEqual([]);
  expect(problems.some(p => p.startsWith('A.bare: an @history field needs an @mechanic'))).toBe(true);
  expect(problems.some(p => p.startsWith('A.history: the history map must be @source derived'))).toBe(true);
  expect(problems.some(p => p.startsWith('B.'))).toBe(false);
});

test('every page whose record has @history fields has a generated History section', () => {
  const all = parseRecords(`${ROOT}/src/records.ts`);
  const pages = expectedPages();
  for (const page of PAGES) {
    if (!page.root) continue;
    const text = pages.get(`docs/schema/${page.file}.md`)!;
    const fields = historyFields(all, page.root);
    if (fields.length === 0) { expect(text, page.file).not.toContain('## History'); continue; }
    expect(text, page.file).toContain('## History');
    for (const { field } of fields) expect(text, `${page.file}.${field.name}`).toContain(`\`${page.kind}.${field.name}\``);
  }
});

test('the presence and overlay pages exist, are linked from the schema index and are not empty', () => {
  const index = readFileSync(`${ROOT}/docs/schema/README.md`, 'utf8');
  for (const file of ['presence', 'overlay']) {
    expect(PAGES.some(p => p.file === file), file).toBe(true);
    expect(index, file).toContain(`./${file}.md`);
    expect(readFileSync(`${ROOT}/docs/schema/${file}.md`, 'utf8').length, file).toBeGreaterThan(500);
  }
});

test('the overlay page links the side-game table, and the table names every side game', () => {
  expect(readFileSync(`${ROOT}/docs/schema/overlay.md`, 'utf8')).toContain('../limitations.md#side-game-inferred-fields');
  const limits = readFileSync(`${ROOT}/docs/limitations.md`, 'utf8');
  expect(limits).toContain('## Side-game inferred fields');
  for (const group of SIDE_GAMES) expect(limits, group).toContain(`| \`${group}\` |`);
});

test('sideGameFields lists own fields, the inferred rest and the marked-missing subset', () => {
  const groups = Object.fromEntries(SIDE_GAMES.map(g => [g, { granularity: {} as Record<string, string>, presenceCoverage: {} as Record<string, string> }]));
  groups['legends-arceus']!.granularity = { 'item.price': 'version-group' };
  groups['legends-arceus']!.presenceCoverage = { abilities: 'not-in-sources', moves: 'sourced' };
  const table = sideGameFields(groups, [{ field: 'move.power', group: 'legends-arceus', count: 3 }, { field: 'move.pp', group: 'xd', count: 1 }, { field: 'move.type', group: 'legends-arceus', count: 0 }], ['item.price', 'move.power', 'move.type']);
  const arceus = table.games.find(g => g.group === 'legends-arceus')!;
  expect(arceus.own).toEqual(['item.price']);
  expect(arceus.missing).toEqual(['move.power', 'presence.abilities']);
  expect(inferredFields(table, 'legends-arceus')).toEqual(['move.power', 'move.pp', 'move.type', 'presence.abilities']);
});

test('pageInterfaces follows the value type of a Record map and drops Keyed', () => {
  const all = withRecords([
    'interface Root {',
    '  /** Map. @source pkmn */',
    '  byId: Record<string, Inner>;',
    '  /** Keyed. @source pkmn */',
    '  keyed: Keyed<Other>;',
    '}',
    'interface Inner {',
    '  /** Leaf. @source pkmn */',
    '  leaf: Deep[];',
    '}',
    'interface Deep { /** x @source pkmn */ x: string }',
    'interface Other { /** y @source pkmn */ y: string }',
  ].join('\n'));
  expect(pageInterfaces(all, 'Root')).toEqual(['Root', 'Inner', 'Other', 'Deep']);
});
