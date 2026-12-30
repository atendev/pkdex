import { describe, expect, test } from 'bun:test';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { buildLayout, buildMoveLearners, checkBudgets, MAX_FILE_BYTES, type LayoutInput } from '../../scripts/pipeline/layout';
import { checkNotices } from '../../scripts/checks/output';
import { SpeciesFileSchema } from '../../scripts/schema/species';
import type { Finding } from '../../scripts/pipeline/report';
import { marker } from '../../scripts/history/markers';
import { cleanupTempDirs, tempDir } from './helpers';

cleanupTempDirs();

const ids = (id: string) => ({ showdown: id, pokeapi: id });
const forme = (id: string, species: string, extra: Record<string, unknown> = {}) => ({
  id, name: id, sourceIds: ids(id), introducedIn: 1, species, formeName: '', kind: 'default', types: ['grass'],
  baseStats: { hp: 1, atk: 1, def: 1, spa: 1, spd: 1, spe: 1 }, abilities: { '0': 'overgrow' }, weight: 1, height: 1, evYield: { hp: 1 }, baseExperience: 64, availability: 'standard', ...extra,
});
const speciesRec = (id: string, formesOf: string[]) => ({
  id, name: id, sourceIds: ids(id), introducedIn: 1, num: 1, category: 'Seed', catchRate: 1, baseFriendship: 1, growthRate: 'medium',
  eggGroups: ['monster'], hatchCycles: 1, genderRatio: { female: 1 }, color: 'green', shape: 'quadruped', formes: formesOf,
});

function bag(): Record<string, unknown> {
  return {
    species: { bulbasaur: speciesRec('bulbasaur', ['bulbasaur', 'bulbasaur-x']), ivysaur: speciesRec('ivysaur', ['ivysaur']) },
    formes: {
      bulbasaur: forme('bulbasaur', 'bulbasaur', { events: [{ generation: 3, level: 5, moves: ['tackle', 'growl'] }] }),
      'bulbasaur-x': forme('bulbasaur-x', 'bulbasaur', { kind: 'alternate' }),
      ivysaur: forme('ivysaur', 'ivysaur'),
    },
    formesIndex: [{ id: 'bulbasaur' }],
    evolutions: { bulbasaur: { id: 'bulbasaur', species: ['bulbasaur', 'ivysaur'], evolutions: [] } },
    moves: { tackle: { id: 'tackle', name: 'Tackle', sourceIds: ids('tackle'), introducedIn: 1, type: 'normal', category: 'physical', power: 40, accuracy: 100, pp: 35, flags: ['contact'], priority: 0 } },
    items: { potion: { id: 'potion', name: 'Potion', sourceIds: { pokeapi: 'potion' }, introducedIn: 1, category: 'healing', pocket: 'medicine', effect: 'x' } },
    abilities: {}, pokedexes: {}, locations: { route: { id: 'route', name: 'Route', sourceIds: {}, areas: ['route-area'] } },
    locationAreas: { 'route-area': { id: 'route-area', encounters: [] } },
    learnsets: { bulbasaur: { versionGroups: { 'red-blue': { 'level-up': [['tackle', 1, null], ['tackle', 5, null]], machine: ['growl'] } } }, ivysaur: { versionGroups: { 'red-blue': { machine: ['growl'] } } } },
    sprites: { bulbasaur: { species: 'bulbasaur', formes: {}, appearances: [] } },
    types: {}, natures: {}, games: {}, versionGroups: {}, generations: {}, learnMethods: {}, statusConditions: {}, effortLevels: {}, machines: {}, speciesPokedexes: {},
    formeEncounters: { bulbasaur: [{ version: 'red' }] },
    formeWildLevels: { bulbasaur: [{ version: 'violet', forme: 'bulbasaur', minLevel: 5, maxLevel: 9 }] },
    formeWildZones: { bulbasaur: [{ version: 'legends-za', forme: 'bulbasaur', kind: 'wild-zone', zone: 'wild-zone-1' }] },
    formeDrops: { 'growlithe-hisui': [{ version: 'legends-arceus', forme: 'growlithe-hisui', item: 'oran-berry', chance: 30, alpha: false }] },
    dropTiers: [{ version: 'legends-arceus', minLevel: 15, item: 'grit-dust', chance: 20 }],
    formeSpecialEncounters: { bulbasaur: [{ game: 'red', forme: 'bulbasaur', kind: 'gift', level: 5 }] },
    formeWildPlaces: { bulbasaur: [{ version: 'scarlet', forme: 'bulbasaur', location: 'los-platos', kind: 'wild' }] },
  };
}

const input = (b: Record<string, unknown>): LayoutInput => ({
  get: name => b[name],
  meta: { schemaVersion: 1, dataVersion: '0.2.0', generatedAt: '2026-01-01T00:00:00.000Z', sources: { pkmn: {}, pokeapi: '2026-01-01' }, trust: {} },
  notices: { notice: 'notice', licenseData: 'license' },
});

const paths = (r: { files: { path: string }[] }) => r.files.map(f => f.path);
const read = (r: { files: { path: string; content: string }[] }, path: string) => JSON.parse(r.files.find(f => f.path === path)!.content);

describe('buildLayout', () => {
  test('writes the spec 13.2 paths', () => {
    const r = buildLayout(input(bag()));
    expect(r.findings.filter(f => f.severity === 'error')).toEqual([]);
    for (const p of [
      'meta.json', 'manifest.json', 'NOTICE', 'LICENSE-DATA', 'renames.json', 'aliases.json', 'types.json', 'natures.json', 'games.json', 'version-groups.json',
      'generations.json', 'learn-methods.json', 'status-conditions.json', 'effort-levels.json', 'machines.json', 'species/index.json', 'species/bulbasaur.json', 'formes/index.json',
      'moves/index.json', 'moves/tackle.json', 'items/index.json', 'abilities/index.json', 'pokedexes/index.json', 'evolution-chains/index.json',
      'evolution-chains/bulbasaur.json', 'locations/index.json', 'locations/route.json', 'location-areas/route-area.json', 'learnsets/bulbasaur.json',
      'sprites/bulbasaur.json', 'indexes/forme-species.json', 'indexes/species-chain.json', 'indexes/species-pokedexes.json',
      'indexes/move-learners/tackle.json', 'indexes/forme-encounters/bulbasaur.json', 'indexes/forme-wild-levels/bulbasaur.json', 'indexes/forme-wild-zones/bulbasaur.json', 'indexes/forme-wild-places/bulbasaur.json', 'indexes/forme-special-encounters/bulbasaur.json',
      'indexes/forme-drops/growlithe-hisui.json', 'drop-tiers.json',
    ]) expect(paths(r)).toContain(p);
    expect(read(r, 'renames.json')).toEqual({});
  });

  test('output is minified and deterministic', () => {
    const a = buildLayout(input(bag()));
    const b = buildLayout(input(bag()));
    expect(a.files).toEqual(b.files);
    for (const f of a.files.filter(f => f.path.endsWith('.json'))) expect(f.content).toBe(JSON.stringify(JSON.parse(f.content)));
  });

  test('a species file embeds all its formes and matches the species file schema', () => {
    const r = buildLayout(input(bag()));
    const file = read(r, 'species/bulbasaur.json');
    expect(file.formes.map((f: { id: string }) => f.id)).toEqual(['bulbasaur', 'bulbasaur-x']);
    expect(SpeciesFileSchema.safeParse(file).success).toBe(true);
  });

  test('index rows carry the id, name, sourceIds and filter fields only', () => {
    const r = buildLayout(input(bag()));
    expect(read(r, 'species/index.json')[0]).toEqual({ id: 'bulbasaur', name: 'bulbasaur', sourceIds: ids('bulbasaur'), num: 1, introducedIn: 1, formes: ['bulbasaur', 'bulbasaur-x'] });
    expect(Object.keys(read(r, 'moves/index.json')[0]).sort()).toEqual(['accuracy', 'category', 'flags', 'id', 'introducedIn', 'name', 'power', 'pp', 'sourceIds', 'type']);
    const item = read(r, 'items/index.json')[0];
    expect(item).toEqual({ id: 'potion', name: 'Potion', sourceIds: { pokeapi: 'potion' }, category: 'healing', pocket: 'medicine', introducedIn: 1 });
    expect('availability' in item).toBe(false);
  });

  test('an item index row copies the name and introducedIn markers', () => {
    const b = bag();
    b.items = { hopo: { id: 'hopo', name: marker('no-source'), sourceIds: { pokeapi: 'hopo' }, introducedIn: marker('no-source'), category: 'healing', pocket: 'berries', effect: 'x' } };
    const [row] = read(buildLayout(input(b)), 'items/index.json');
    expect(row.name).toEqual(marker('no-source'));
    expect(row.introducedIn).toEqual(marker('no-source'));
  });

  test('forme-species, species-chain and meta', () => {
    const r = buildLayout(input(bag()));
    expect(read(r, 'indexes/forme-species.json')).toEqual({ bulbasaur: 'bulbasaur', 'bulbasaur-x': 'bulbasaur', ivysaur: 'ivysaur' });
    expect(read(r, 'indexes/species-chain.json')).toEqual({ bulbasaur: 'bulbasaur', ivysaur: 'bulbasaur' });
    expect(read(r, 'meta.json')).toMatchObject({ schemaVersion: 1, dataVersion: '0.2.0', generatedAt: '2026-01-01T00:00:00.000Z', counts: { species: 2, formes: 3, evolutionChains: 1 } });
  });

  test('manifest lists every file but itself with bytes and sha256', () => {
    const r = buildLayout(input(bag()));
    const manifest = read(r, 'manifest.json').files as { path: string; bytes: number; sha256: string }[];
    expect(manifest.map(m => m.path)).toEqual(paths(r).filter(p => p !== 'manifest.json'));
    const notice = manifest.find(m => m.path === 'NOTICE')!;
    expect(notice.bytes).toBe(6);
    expect(notice.sha256).toMatch(/^[0-9a-f]{64}$/);
  });

  test('fails when the forme records and the species record disagree', () => {
    const b = bag();
    (b.species as Record<string, { formes: string[] }>).ivysaur!.formes = ['ivysaur', 'ghost'];
    expect(buildLayout(input(b)).findings.map(f => f.check)).toContain('layout-species-formes');
  });

  test('fails on a reserved stem', () => {
    const b = bag();
    (b.moves as Record<string, unknown>).index = { id: 'index', name: 'Index', sourceIds: {}, type: 'normal', category: 'status', pp: 1, flags: [] };
    expect(buildLayout(input(b)).findings.map(f => f.check)).toContain('layout-reserved');
  });

  test('fails when a species is in no chain', () => {
    const b = bag();
    (b.evolutions as Record<string, { species: string[] }>).bulbasaur!.species = ['bulbasaur'];
    expect(buildLayout(input(b)).findings.map(f => f.check)).toContain('layout-chain');
  });
});

describe('buildMoveLearners', () => {
  test('groups formes by version group and method and lists event references', () => {
    const b = bag();
    const out = buildMoveLearners(b.learnsets as never, b.formes as never);
    expect(out.tackle).toEqual({ versionGroups: { 'red-blue': { 'level-up': ['bulbasaur'] } }, events: [['bulbasaur', 0]] });
    expect(out.growl!.versionGroups['red-blue']!.machine).toEqual(['bulbasaur', 'ivysaur']);
    expect(out.growl!.events).toEqual([['bulbasaur', 0]]);
  });
});

describe('budgets', () => {
  test('a file over 1 MB is an error that names the path', () => {
    const findings: Finding[] = [];
    checkBudgets([{ path: 'moves/big.json', content: 'x'.repeat(MAX_FILE_BYTES + 1) }], findings);
    expect(findings[0]).toMatchObject({ severity: 'error', check: 'budget-file' });
    expect(findings[0]!.message).toContain('moves/big.json');
  });

  test('manifest.json is exempt from the file cap', () => {
    const findings: Finding[] = [];
    checkBudgets([{ path: 'manifest.json', content: 'x'.repeat(MAX_FILE_BYTES + 1) }], findings);
    expect(findings).toEqual([]);
  });

  const tree = (bytes: number) => {
    const findings: Finding[] = [];
    const whole = Math.floor(bytes / MAX_FILE_BYTES);
    const big = 'x'.repeat(MAX_FILE_BYTES);
    const files = Array.from({ length: whole }, (_, i) => ({ path: `a/${i}.json`, content: big }));
    checkBudgets([...files, { path: 'a/rest.json', content: 'x'.repeat(bytes - whole * MAX_FILE_BYTES) }], findings);
    return findings.map(f => [f.severity, f.check]);
  };

  test('a tree warns over 120 MB and fails over 130 MB', () => {
    expect(tree(120_000_000)).toEqual([]);
    expect(tree(120_000_001)).toEqual([['warn', 'budget-tree']]);
    expect(tree(130_000_000)).toEqual([['warn', 'budget-tree']]);
    expect(tree(130_000_001)).toEqual([['error', 'budget-tree']]);
  });

  test('more than 25,000 files is a warning', () => {
    const count = (n: number) => {
      const findings: Finding[] = [];
      checkBudgets(Array.from({ length: n }, (_, i) => ({ path: `a/${i}.json`, content: '{}' })), findings);
      return findings.map(f => [f.severity, f.check]);
    };
    expect(count(25_000)).toEqual([]);
    expect(count(25_001)).toEqual([['warn', 'budget-count']]);
  });
});

describe('checkNotices', () => {
  async function trees(copy: { notice: string; license: string }) {
    const root = await tempDir();
    const out = join(root, 'data');
    await mkdir(out);
    await writeFile(join(root, 'NOTICE'), 'a notice\n');
    await writeFile(join(root, 'LICENSE-DATA'), 'a license\n');
    await writeFile(join(out, 'NOTICE'), copy.notice);
    await writeFile(join(out, 'LICENSE-DATA'), copy.license);
    return { root, out };
  }

  test('passes when both copies are byte-equal', async () => {
    const { root, out } = await trees({ notice: 'a notice\n', license: 'a license\n' });
    expect(await checkNotices(root, out)).toEqual([]);
  });

  test('fails on a one-byte difference', async () => {
    const { root, out } = await trees({ notice: 'a notice', license: 'a license\n' });
    const findings = await checkNotices(root, out);
    expect(findings).toHaveLength(1);
    expect(findings[0]!.message).toContain('NOTICE');
  });
});

describe('renames.json', () => {
  const entry = (from: string, to: string) => ({ type: 'moves', from, to, reason: 'r', added: '2026-12-05' });
  const moveId = (r: ReturnType<typeof buildLayout>) => r.files.map(f => f.path).find(p => p.startsWith('moves/') && p !== 'moves/index.json')!.slice('moves/'.length, -'.json'.length);

  test('ships the flattened curated entries', () => {
    const to = moveId(buildLayout(input(bag())));
    const r = buildLayout({ ...input(bag()), renames: [entry('older', 'old'), entry('old', to)] });
    expect(r.findings.filter(f => f.check === 'renames')).toEqual([]);
    expect(JSON.parse(r.files.find(f => f.path === 'renames.json')!.content)).toEqual({ moves: { old: to, older: to } });
  });

  test('fails an entry whose target is not in the layout', () => {
    const r = buildLayout({ ...input(bag()), renames: [entry('old', 'nowhere')] });
    expect(r.findings.filter(f => f.check === 'renames')).toHaveLength(1);
  });
});
