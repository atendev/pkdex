import { describe, expect, test } from 'bun:test';
import { buildFormesIndex } from '../../scripts/build/indexes.ts';
import { buildTags, TagTableSchema, type TagInputs } from '../../scripts/build/tags.ts';
import { checkTags } from '../../scripts/checks/tags.ts';
import { ExceptionSet, parseExceptions } from '../../scripts/pipeline/exceptions.ts';
import type { Forme, Species } from '../../scripts/schema/species.ts';
import paradoxJson from '../../tables/paradox-additions.json';
import startersJson from '../../tables/starter-roots.json';
import tagExceptionsJson from '../../exceptions/tags.json';
import formesGolden from '../golden/formes-index.json';
import speciesGolden from '../golden/species.json';

const sp = (id: string): Species => ({ id, name: id, sourceIds: { showdown: id, pokeapi: id }, introducedIn: 1, num: 1, formes: [id] }) as unknown as Species;
const fm = (id: string, extra: Partial<Forme> = {}): Forme => ({ id, name: id, sourceIds: { showdown: id, pokeapi: id }, species: id, kind: 'default', types: ['normal'], abilities: { '0': 'a' }, availability: 'standard', ...extra }) as unknown as Forme;
const row = (name: string, flags: { is_legendary?: boolean; is_mythical?: boolean; is_baby?: boolean; genus?: string } = {}) => ({
  name, pokemonspecy: { is_legendary: false, is_mythical: false, is_baby: false, ...flags, pokemonspeciesnames: [{ genus: flags.genus ?? 'X Pokémon' }] },
}) as never;
const table = (...ids: string[]) => TagTableSchema.parse({ entries: ids.map(id => ({ id, reason: 'r', checked: '2026-12-02', evidence: 'e' })) });

const ids = ['seed', 'seedling', 'tree', 'sage', 'iron-one', 'bolt', 'legend', 'wisp'];
const inputs = (over: Partial<TagInputs> = {}): TagInputs => ({
  species: Object.fromEntries(ids.map(i => [i, sp(i)])),
  formes: Object.fromEntries(ids.map(i => [i, fm(i)])),
  chains: { seed: { id: 'seed', species: ['seed', 'seedling', 'tree'], evolutions: [] } } as never,
  rows: [row('seed'), row('seedling'), row('tree'), row('sage', { is_legendary: true }), row('iron-one'), row('bolt', { genus: 'Paradox Pokémon' }), row('legend', { is_legendary: true }), row('wisp', { is_baby: true })],
  paradoxAdditions: table('bolt'),
  starterRoots: table('seed'),
  pkmnTags: id => (id === 'iron-one' ? ['Paradox'] : id === 'sage' || id === 'legend' ? ['Restricted Legendary'] : []),
  ...over,
});

describe('buildTags', () => {
  test('expands a starter root along its chain and takes paradox from @pkmn plus the additions table', () => {
    const { species, findings } = buildTags(inputs());
    expect(species.seed!.tags).toEqual(['starter']);
    expect(species.tree!.tags).toEqual(['starter']);
    expect(species.sage!.tags).toEqual(['legendary', 'restricted-legendary']);
    expect(species['iron-one']!.tags).toEqual(['paradox']);
    expect(species.bolt!.tags).toEqual(['paradox']);
    expect(species.wisp!.tags).toEqual(['baby']);
    expect(findings.filter(f => f.severity === 'error')).toEqual([]);
  });

  test('a species with no tag has no tags field', () => {
    expect('tags' in buildTags(inputs()).species.legend!).toBe(true);
    expect('tags' in buildTags(inputs({ rows: [], pkmnTags: () => [] })).species.legend!).toBe(false);
  });

  test('an unknown table ID and a root that is not a chain root are errors', () => {
    const errors = buildTags(inputs({ paradoxAdditions: table('nope'), starterRoots: table('sage') })).findings.filter(f => f.severity === 'error').map(f => f.message);
    expect(errors).toContain('paradox-additions: "nope" is not a species');
    expect(errors).toContain('starter-roots: "sage" is not the root of an evolution chain');
  });

  test('an additions entry the source now covers is reported stale, and a flag disagreement is reported', () => {
    const { findings } = buildTags(inputs({ pkmnTags: id => (id === 'bolt' || id === 'iron-one' ? ['Paradox'] : id === 'sage' ? [] : ['Restricted Legendary']) }));
    const reports = findings.filter(f => f.severity === 'report').map(f => f.message);
    expect(reports).toContain('paradox-additions: "bolt" now carries the @pkmn Paradox tag, so its entry is stale');
    expect(reports.some(m => m.includes('is_legendary') && m.includes('sage'))).toBe(true);
  });
});

test('a species tagged both restricted-legendary and sub-legendary fails the build', () => {
  const { findings } = buildTags(inputs({ pkmnTags: () => ['Restricted Legendary', 'Sub-Legendary'] }));
  expect(findings.some(f => f.severity === 'error' && f.message.includes('both Restricted Legendary and Sub-Legendary'))).toBe(true);
});

describe('checkTags', () => {
  const tagged = (id: string, tags: Species['tags']): Species => ({ ...sp(id), tags });
  const all = { a: tagged('a', ['legendary']), b: tagged('b', ['mythical']), c: tagged('c', ['baby']), d: tagged('d', ['ultra-beast']), e: tagged('e', ['paradox']), f: tagged('f', ['starter']), r: tagged('r', ['restricted-legendary']), s: tagged('s', ['sub-legendary']) };

  test('passes when every declared tag is carried and flags exclusive pairs', () => {
    expect(checkTags(all).filter(f => f.severity === 'error')).toEqual([]);
    const errors = checkTags({ ...all, g: tagged('g', ['legendary', 'mythical']), h: tagged('h', ['baby', 'legendary']), i: tagged('i', ['ultra-beast', 'paradox']) }).filter(f => f.severity === 'error');
    expect(errors).toHaveLength(3);
  });

  test('a declared tag no species carries is an error unless the tags exceptions file names it', () => {
    const { f: _f, ...rest } = all;
    expect(checkTags(rest).some(f => f.severity === 'error' && f.message.includes('"starter"'))).toBe(true);
    const parsed = parseExceptions('tags.json', { entries: [{ key: 'starter', reason: 'No starter in this snapshot', added: '2026-12-02' }] });
    expect(parsed.errors).toEqual([]);
    expect(checkTags(rest, new ExceptionSet('tags', parsed.entries)).filter(f => f.severity === 'error')).toEqual([]);
  });

  test('the checked-in tags exceptions file loads and the tables parse', () => {
    expect(parseExceptions('exceptions/tags.json', tagExceptionsJson).errors).toEqual([]);
    expect(TagTableSchema.parse(paradoxJson).entries).toHaveLength(4);
    expect(TagTableSchema.parse(startersJson).entries).toHaveLength(27);
  });
});

describe('golden records', () => {
  test('golden species cover a starter chain and a paradox species', () => {
    const g = speciesGolden as unknown as Record<string, Species>;
    expect(g.bulbasaur!.tags).toEqual(['starter']);
    expect(g.ivysaur!.tags).toEqual(['starter']);
    expect(g['gouging-fire']!.tags).toEqual(['paradox']);
    expect(g.koraidon!.tags).toEqual(['legendary', 'restricted-legendary']);
  });

  test('the formes index carries region and battleOnly, and Darmanitan-Galar-Zen is a galar transformation', () => {
    const zen = (formesGolden as Record<string, { kind: string; region?: string; battleOnly: boolean }>)['darmanitan-galar-zen']!;
    expect(zen).toMatchObject({ kind: 'transformation', region: 'galar', battleOnly: true });
    const index = buildFormesIndex({ a: fm('a'), b: fm('b', { region: 'galar', revertsTo: ['a'] }) });
    expect(index.map(r => r.region)).toEqual([undefined, 'galar']);
    expect('region' in index[0]!).toBe(false);
  });

  test("the formes index carries each forme's own introducedIn", () => {
    const index = buildFormesIndex({ a: fm('a', { introducedIn: 1 }), b: fm('b', { introducedIn: 8 }) });
    expect(index.map(r => r.introducedIn)).toEqual([1, 8]);
  });

  test('the formes index lists appearance source IDs only for a forme that has appearances', () => {
    const appearances = [{ id: 'meadow', name: 'Meadow', sourceIds: { showdown: 'vivillon', pokeapi: 'vivillon-meadow' } }, { id: 'icy-snow', name: 'Icy Snow', sourceIds: { showdown: 'vivillonicysnow', pokeapi: 'vivillon-icy-snow' } }];
    const index = buildFormesIndex({ a: fm('a'), b: fm('b', { appearances, defaultAppearance: 'meadow' } as Partial<Forme>) });
    expect('appearances' in index[0]!).toBe(false);
    expect(index[1]!.appearances).toEqual(appearances.map(({ id, sourceIds }) => ({ id, sourceIds })));
  });
});
