import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'bun:test';
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createClient } from '../../src/client.ts';
import { fileReader } from '../../src/source.node.ts';
import { buildAbilities } from '../../scripts/build/abilities';
import { buildMoves } from '../../scripts/build/moves';
import { buildNatures } from '../../scripts/build/natures';
import { buildTypes } from '../../scripts/build/types';
import { checkGolden, GOLDEN_ENTITIES } from '../../scripts/checks/golden';
import { checkFacts, type HistoryFact } from '../../scripts/checks/historyFacts';
import { validate } from '../../scripts/checks/gate';
import { checkOutput } from '../../scripts/checks/output';
import { OUTPUT_SCHEMAS } from '../../scripts/checks/schema';
import { loadCrosswalk } from '../../scripts/ids/crosswalk.ts';
import { MAX_FILE_BYTES } from '../../scripts/pipeline/layout';
import { runBuild, type BuildEnv } from '../../scripts/pipeline/build';
import { parseArgs } from '../../scripts/pipeline/cli';
import { readBuildManifest } from '../../scripts/pipeline/manifest';
import type { RawNature, RawNatureTraits, RawType } from '../../scripts/pipeline/rawTypes';
import type { Step } from '../../scripts/pipeline/runner';
import { STEPS, type SeedDef } from '../../scripts/pipeline/steps';
import { ExceptionSet, loadExceptions } from '../../scripts/pipeline/exceptions';
import { TextRedactions } from '../../scripts/pipeline/redactions';
import names from '../fixtures/sources/pokeapi-move-ability-names.json';
import fixture from '../fixtures/sources/pokeapi-types-natures.json';
import { cleanupTempDirs, fakeGraphql, range, tempDir } from '../pipeline/helpers';
import { FIXTURE_STEPS, fixtureSources } from '../../scripts/pipeline/fixtureSources';

cleanupTempDirs();

const cw = await loadCrosswalk('crosswalk/crosswalk.json');
const typeRows = fixture.types as RawType[];
const SHADOW_ROW_NAMES = new Set(['rush', 'blast', 'blitz', 'bolt', 'break', 'chill', 'end', 'fire', 'rave', 'storm', 'wave', 'down', 'half', 'hold', 'mist', 'panic', 'shed', 'sky'].map(n => `shadow-${n}`));
const natureRows = fixture.natures as RawNature[];
const traitRows = fixture.natureTraits as RawNatureTraits[];
const moveRows = names.moves;
const abilityRows = names.abilities;
const redactions = () => new TextRedactions(new ExceptionSet('text-redactions', []));
type Rows = { types: RawType[]; natures: RawNature[]; moves?: typeof moveRows; abilities?: typeof abilityRows };
const baseRows = (): Rows => ({ types: typeRows, natures: natureRows, moves: moveRows, abilities: abilityRows });

const stepsWith = (breakNature?: (natures: Record<string, unknown>) => void): Step[] => [
  { name: 'types', inputs: ['rawTypes'], outputs: ['types'], run: bag => ({ types: buildTypes(bag.rawTypes as RawType[], cw) }) },
  {
    name: 'natures', inputs: ['rawNatures'], outputs: ['natures'],
    run: bag => {
      const natures = buildNatures(bag.rawNatures as RawNature[], traitRows, cw) as Record<string, unknown>;
      breakNature?.(natures);
      return { natures };
    },
  },
  { name: 'moves', inputs: ['rawMoves'], outputs: ['moves'], run: bag => ({ moves: buildMoves((bag.rawMoves as typeof moveRows).filter(r => ((r as { id?: number }).id ?? 0) <= 10000 && !SHADOW_ROW_NAMES.has(r.name)), cw, redactions()) }) },
  { name: 'abilities', inputs: ['rawAbilities'], outputs: ['abilities'], run: bag => ({ abilities: buildAbilities(bag.rawAbilities as typeof abilityRows, cw, redactions()) }) },
];
const outputFiles = { abilities: 'abilities.json', moves: 'moves.json', natures: 'natures.json', types: 'types.json' };

/** A build of the real types and natures steps from the committed source fixtures, with the real schemas bound. */
async function fixtureBuild(rows: Rows, steps: Step[] = stepsWith(), options: { writeGolden?: boolean; prepare?: (root: string) => Promise<void> } = {}): Promise<{ root: string; out: string; manifests: string }> {
  const root = await tempDir();
  await options.prepare?.(root);
  const seeds: Record<string, SeedDef> = {
    rawTypes: { source: 'pokeapi', fetch: async () => rows.types },
    rawNatures: { source: 'pokeapi', fetch: async () => rows.natures },
    rawMoves: { source: 'pokeapi', fetch: async () => rows.moves },
    rawAbilities: { source: 'pokeapi', fetch: async () => rows.abilities },
  };
  const env: BuildEnv & { root: string } = {
    root, steps, seeds, outputFiles, skipLockfile: true, schemas: OUTPUT_SCHEMAS, log: () => {}, client: fakeGraphql(range(1)) as never, writeGolden: options.writeGolden,
  };
  await runBuild(parseArgs(['--out', 'out']), env);
  return { root, out: join(root, 'out'), manifests: join(root, 'out.manifests') };
}

const reversed = <T>(rows: T[]): T[] => [...rows].reverse();

describe('suite 2: the validator over the output', () => {
  test('a fresh fixture build passes the gate and its files match the build manifest', async () => {
    const { out, manifests } = await fixtureBuild(baseRows());
    const manifest = (await readBuildManifest(manifests))!;
    expect(Object.keys(manifest.files)).toEqual(['abilities.json', 'moves.json', 'natures.json', 'types.json']);
    expect(manifest.entities).toEqual({ abilities: 318, moves: 935, natures: 25, types: 21 });
    expect(await checkOutput(out, manifest)).toEqual([]);
  });

  test('the written files read back through the validator with no errors', async () => {
    const { out } = await fixtureBuild(baseRows());
    const data = new Map<string, unknown>();
    for (const name of Object.keys(outputFiles)) data.set(name, JSON.parse(await readFile(join(out, `${name}.json`), 'utf-8')));
    const { findings } = validate({ data, outputFiles, fetched: { paged: {} }, exceptions: [], schemas: OUTPUT_SCHEMAS });
    expect(findings.filter(f => f.severity === 'error')).toEqual([]);
  });

  test('a file changed after the build fails output-hash', async () => {
    const { out, manifests } = await fixtureBuild(baseRows());
    await writeFile(join(out, 'types.json'), '{}\n');
    const findings = await checkOutput(out, (await readBuildManifest(manifests))!);
    expect(findings.map(f => f.check)).toEqual(['output-hash']);
    expect(findings[0]!.message).toBe('types.json does not match its build manifest hash');
  });

  test('a file missing from the output fails output-hash', async () => {
    const { out, manifests } = await fixtureBuild(baseRows());
    const { rm } = await import('node:fs/promises');
    await rm(join(out, 'natures.json'));
    const findings = await checkOutput(out, (await readBuildManifest(manifests))!);
    expect(findings.map(f => f.message)).toEqual(['natures.json is in the build manifest but missing from the output']);
  });

  test('a file the manifest does not list fails output-hash', async () => {
    const { out, manifests } = await fixtureBuild(baseRows());
    await mkdir(join(out, 'extra'), { recursive: true });
    await writeFile(join(out, 'extra/stray.json'), '{}\n');
    const findings = await checkOutput(out, (await readBuildManifest(manifests))!);
    expect(findings.map(f => f.message)).toEqual(['extra/stray.json is in the output but not in the build manifest']);
  });

  test('a source row that breaks a schema fails the build at the gate', async () => {
    const steps = stepsWith(natures => { (natures.adamant as { name: unknown }).name = 42; });
    await expect(fixtureBuild(baseRows(), steps)).rejects.toThrow(/Validation failed/);
  });

  describe('a stale entry in a strict exceptions file', () => {
    const KEY = 'forme:rotom-fan:diamond-pearl:unknown';
    const seed = async (root: string) => {
      await mkdir(join(root, 'exceptions'), { recursive: true });
      await writeFile(join(root, 'exceptions/presence-unknown.json'), JSON.stringify({ entries: [{ key: KEY, reason: 'r', added: '2026-12-06' }] }));
    };
    const presenceStep = (use: boolean, root: () => string): Step => ({
      name: 'presence', inputs: [], outputs: ['presence'],
      run: async () => {
        if (use) (await loadExceptions('presence-unknown', join(root(), 'exceptions'))).allows(KEY);
        return { presence: {} };
      },
    });

    test('fails the build when no check used it', async () => {
      let dir = '';
      await expect(fixtureBuild(baseRows(), [...stepsWith(), presenceStep(false, () => dir)], { prepare: async root => { dir = root; await seed(root); } })).rejects.toThrow(/Validation failed/);
    });

    test('passes once a check uses it', async () => {
      let dir = '';
      await fixtureBuild(baseRows(), [...stepsWith(), presenceStep(true, () => dir)], { prepare: async root => { dir = root; await seed(root); } });
    });
  });

  describe('golden --write validates first', () => {
    const stale = { fire: { id: 'fire', stale: true } };
    const seedGolden = async (root: string) => {
      await mkdir(join(root, 'tests/golden'), { recursive: true });
      await writeFile(join(root, 'tests/golden/types.json'), JSON.stringify(stale));
    };

    test('a failing build leaves the golden file unchanged', async () => {
      const steps = stepsWith(natures => { (natures.adamant as { name: unknown }).name = 42; });
      let root = '';
      await expect(fixtureBuild(baseRows(), steps, { writeGolden: true, prepare: async r => { root = r; await seedGolden(r); } })).rejects.toThrow(/Validation failed/);
      expect(JSON.parse(await readFile(join(root, 'tests/golden/types.json'), 'utf-8'))).toEqual(stale);
    });

    test('a passing build rewrites the listed golden record', async () => {
      const { root } = await fixtureBuild(baseRows(), stepsWith(), { writeGolden: true, prepare: seedGolden });
      const golden = JSON.parse(await readFile(join(root, 'tests/golden/types.json'), 'utf-8')) as Record<string, { name?: string }>;
      expect(Object.keys(golden)).toEqual(['fire']);
      expect(golden.fire!.name).toBe('Fire');
    });
  });
});

describe('suite 3: golden canonical records', () => {
  const GOLDEN_DIR = 'tests/golden';
  /** `buildTypes` writes snapshots only. The history comes from the history step, which the fixture build in `tests/history` covers, so the golden's own history stands in here. */
  const golden = JSON.parse(readFileSync(`${GOLDEN_DIR}/types.json`, 'utf8')) as Record<string, { history?: unknown }>;
  const builtTypes = () => Object.fromEntries(Object.entries(buildTypes(typeRows, cw)).map(([id, t]) => [id, golden[id]?.history === undefined ? t : { ...t, history: golden[id]!.history }]));
  // These golden files are cut from fixtures smaller than the real tables, so their unit tests check them and the gate does not (see scripts/checks/golden.ts).
  const UNIT_TESTED = ['history-facts', 'learnsets', 'pokedexes', 'presence'];

  test('every golden file is in the gate set or is unit-tested, and the gate set has a file', async () => {
    const files = (await readdir(GOLDEN_DIR)).map(f => f.replace(/\.json$/, '')).sort();
    expect(files.filter(f => !GOLDEN_ENTITIES.includes(f))).toEqual(UNIT_TESTED);
    expect(GOLDEN_ENTITIES.filter(e => !files.includes(e))).toEqual([]);
  });

  test('the fixture build reproduces the golden types and natures', () => {
    const data = new Map<string, unknown>([['types', builtTypes()], ['natures', buildNatures(natureRows, traitRows, cw)]]);
    expect(checkGolden(data, GOLDEN_DIR)).toEqual([]);
  });

  test('the fixture build holds every fact in history-facts.json', () => {
    const data = new Map<string, unknown>([['types', builtTypes()]]);
    // Facts of other kinds need outputs this unit build lacks. The fixture build's gate holds them (tests/history/facts.test.ts covers the reader).
    const typeFacts = (JSON.parse(readFileSync(join(GOLDEN_DIR, 'history-facts.json'), 'utf8')) as HistoryFact[]).filter(f => f.kind === 'type');
    expect(typeFacts.length).toBeGreaterThan(0);
    expect(checkFacts(data, typeFacts)).toEqual([]);
  });

  test('a changed record fails golden:<entity> and names the record', () => {
    const types = builtTypes();
    (types.steel as { damageTaken: Record<string, number> }).damageTaken.fire = 1;
    const findings = checkGolden(new Map<string, unknown>([['types', types]]), GOLDEN_DIR);
    expect(findings.map(f => [f.check, f.message])).toEqual([['golden:types', 'golden record "steel" differs from the build']]);
  });

  test('a record missing from the build fails golden:<entity>', () => {
    const types = builtTypes();
    delete (types as Record<string, unknown>).steel;
    const findings = checkGolden(new Map<string, unknown>([['types', types]]), GOLDEN_DIR);
    expect(findings.map(f => f.message)).toEqual(['golden record "steel" is missing from the build']);
  });
});

/** A build of every step with the real seeds and gate, served from the trimmed full-pipeline fixtures. */
async function pipelineBuild(cache: string, flags: string[] = [], extra: Partial<BuildEnv> = {}) {
  const dir = await tempDir();
  const out = join(dir, 'out');
  const env: BuildEnv = { root: resolve('.'), reportDir: join(dir, 'reports'), ...fixtureSources(), log: () => {}, steps: FIXTURE_STEPS, ...extra };
  const result = await runBuild(parseArgs(['--out', out, '--cache', cache, ...flags]), env);
  return { result, out, manifests: `${out}.manifests` };
}

const filesUnder = async (dir: string): Promise<string[]> =>
  (await readdir(dir, { recursive: true, withFileTypes: true }))
    .filter(entry => entry.isFile())
    .map(entry => relative(dir, join(entry.parentPath, entry.name)))
    .sort();

describe('curated renames', () => {
  test('a bad curated file fails the build', async () => {
    const dir = await tempDir();
    const renamesFile = join(dir, 'renames.json');
    await writeFile(renamesFile, JSON.stringify({ entries: [{ type: 'moves', from: 'old', to: 'nowhere', reason: 'r', added: 'today' }] }));
    await expect(pipelineBuild(await tempDir(), [], { renamesFile })).rejects.toThrow('Layout failed with 1 error');
  }, 60_000);
  test('the client reads the status conditions the build writes', async () => {
    const { out } = await pipelineBuild(await tempDir());
    const written = JSON.parse(await readFile(join(out, 'status-conditions.json'), 'utf-8')) as Record<string, import('../../src/records').StatusCondition>;
    const client = createClient(() => fileReader(pathToFileURL(`${out}/`)));
    expect((await client.statusConditions.list()).map(c => c.id).sort()).toEqual((Object.keys(written) as import('../../src/records').StatusConditionId[]).sort());
    expect(Object.keys(written)).toHaveLength(14);
    expect(await client.statusConditions.get('frostbite')).toEqual(written['frostbite']);
    expect((await client.statusConditions.get('drowsy'))!.rules.length).toBe(written['drowsy']!.rules.length);
  }, 180_000);

  test('the client reads the effort level rules the build writes', async () => {
    const { out } = await pipelineBuild(await tempDir());
    const written = JSON.parse(await readFile(join(out, 'effort-levels.json'), 'utf-8')) as Record<string, import('../../src/records').EffortLevelRules>;
    const client = createClient(() => fileReader(pathToFileURL(`${out}/`)));
    expect((await client.effortLevels.list()).map(r => r.id)).toEqual(['legends-arceus']);
    const rules = (await client.effortLevels.get('legends-arceus'))!;
    expect(rules).toEqual(written['legends-arceus']!);
    expect(rules.multiplier).toHaveLength(11);
    expect(rules.grit.map(b => b.item)).toEqual(['grit-dust', 'grit-gravel', 'grit-pebble', 'grit-rock']);
  }, 180_000);

  test('the client reads the tiers, formats and ratings the build writes', async () => {
    const { out, manifests } = await pipelineBuild(await tempDir());
    const client = createClient(() => fileReader(pathToFileURL(`${out}/`)));
    expect((await client.competitive.tiers('9'))!.formes['charizard-mega-y']).toEqual({ nationalDex: 'OU' });
    expect(await client.competitive.tiers('gen10' as never)).toBeUndefined();
    expect((await client.competitive.formats())!.formats.gen9ou!.name).toBe('[Gen 9] OU');
    expect((await client.competitive.abilityRatings())!.byGeneration['9']!.intimidate).toBeNumber();
    expect((await client.cap.tiers())!.rulesets['9']!.syclant).toEqual({ singles: 'CAP' });
    const build = JSON.parse(await readFile(join(manifests, 'build-manifest.json'), 'utf-8')) as { competitiveMatched: string[] };
    expect(build.competitiveMatched).toContain('charizardmegay');
  }, 180_000);

  test('the client reads the random-battle sets the build writes', async () => {
    const { out } = await pipelineBuild(await tempDir());
    const client = createClient(() => fileReader(pathToFileURL(`${out}/`)));
    const draft = (await client.competitive.randomBattles('9', 'draft-factory'))!;
    expect(draft.matchups).toHaveLength(663);
    expect((await client.competitive.randomBattles('champions', 'roster-ranch-rumble'))!.formes['tauros-paldea-combat']).toBeDefined();
    expect((await client.competitive.randomBattles('9', 'battle-factory'))!.pools[0]!.tier).toBe('Uber');
    expect((await client.cap.randomBattles('8', '1v1-factory'))!.pools[0]!.formes.arghonaut).toBeDefined();
    expect(await client.competitive.randomBattles('1', 'doubles')).toBeUndefined();
    expect(await client.competitive.randomBattles('1', 'draft-factory')).toBeUndefined();
    const folders = ['competitive/random-battles', 'cap/random-battles'];
    const written = (await Promise.all(folders.map(folder => filesUnder(join(out, folder))))).flatMap((files, i) => files.map(file => join(out, folders[i]!, file)));
    expect(written).toHaveLength(31);
    for (const file of written) expect((await stat(file)).size).toBeLessThan(MAX_FILE_BYTES);
  }, 180_000);

  test('the Legends: Arceus style values and HP costs hold their counts, and limitations names what is left out', async () => {
    const { out } = await pipelineBuild(await tempDir());
    const client = createClient(() => fileReader(pathToFileURL(`${out}/`)));
    const moves = await Promise.all((await client.moves.list()).map(async m => (await client.moves.get(m.id))!));
    const overlays = moves.flatMap(m => {
      const overlay = (m.history as Record<string, Record<string, any>> | undefined)?.['legends-arceus'];
      return overlay ? [{ name: m.name, overlay, hpCut: overlay.hpCut ?? m.hpCut }] : [];
    });
    const count = (has: (o: Record<string, any>) => unknown) => overlays.filter(({ overlay }) => has(overlay)).length;
    expect({
      chance: count(o => o.styles?.chance), drain: count(o => o.styles?.drain), recoil: count(o => o.styles?.recoil), heal: count(o => o.styles?.heal),
      hpCut: overlays.filter(o => Array.isArray(o.hpCut)).length, styleHpCut: count(o => o.styles?.hpCut), turns: count(o => o.styles?.turns),
      styleCrit: count(o => o.styles?.critRatio?.strong === 3),
    }).toEqual({ styleCrit: 15, chance: 50, drain: 3, recoil: 7, heal: 4, hpCut: 4, styleHpCut: 3, turns: 94 });

    const limitations = await readFile(new URL('../../docs/limitations.md', import.meta.url), 'utf-8');
    const bullet = limitations.split('\n').find(line => line.startsWith('- No `styles.turns`:'))!;
    expect(overlays.find(o => o.name === 'Iron Tail')!.overlay.styles.chance).toEqual({ strong: 40 });
    expect(limitations).toContain('Iron Tail has no Agile chance');
    const listed = overlays.filter(({ name }) => bullet.includes(name));
    expect(listed.filter(({ overlay }) => overlay.styles?.turns === undefined)).toHaveLength(1);
  }, 180_000);

  test('the drop materials carry their Legends: Arceus price, and no price elsewhere', async () => {
    const { out } = await pipelineBuild(await tempDir());
    const client = createClient(() => fileReader(pathToFileURL(`${out}/`)));
    const { entries } = JSON.parse(await readFile(new URL('../../tables/drop-materials.json', import.meta.url), 'utf-8')) as { entries: { id: string }[] };
    const materials = await Promise.all(entries.map(async e => (await client.items.get(e.id))!));
    for (const material of materials) {
      expect(material.price).toBeUndefined();
      // Seed of Mastery is a Legends: Z-A item too, so it has that game's price.
      const za = material.id === 'seed-of-mastery' ? ['legends-za', 'mega-dimension'] : [];
      expect(Object.entries(material.history!).filter(([, overlay]) => overlay.price).map(([group]) => group)).toEqual(['legends-arceus', ...za]);
    }
    const prices = materials.map(m => m.history!['legends-arceus']!.price as { buy?: number; sell?: number });
    expect(prices.filter(p => p.sell !== undefined)).toHaveLength(26);
    expect(prices.filter(p => p.buy !== undefined)).toHaveLength(18);
    expect((await client.items.get('sootfoot-root'))!.history!['legends-arceus']!.price).toEqual({ buy: 300, sell: 75 });
  }, 180_000);

  test('the simulator facts, gender differences and habitat hold their counts', async () => {
    const { out } = await pipelineBuild(await tempDir());
    const client = createClient(() => fileReader(pathToFileURL(`${out}/`)));
    const rows = await client.species.list();
    const species = await Promise.all(rows.map(async r => (await client.species.get(r.id))!));
    expect(species.filter(s => s.genderDifferences)).toHaveLength(102);
    const formes = await Promise.all((await client.formes.list()).map(async r => (await client.formes.get(r.id))!));
    expect(formes.filter(f => f.eventOnly)).toHaveLength(202);
    const entries = formes.flatMap(f => [f, ...(f.appearances ?? [])]);
    expect(entries.flatMap(e => e.events ?? [])).toHaveLength(2043);
    expect(entries.flatMap(e => e.simulatorEncounters ?? [])).toHaveLength(449);
    const items = await Promise.all((await client.items.list()).map(async r => (await client.items.get(r.id))!));
    expect(items.filter(i => i.boosts)).toHaveLength(13);
    expect(items.filter(i => i.ignoresKlutz)).toHaveLength(8);
    const maleOnly = formes.flatMap(f => Object.entries(f.history ?? {}).filter(([, o]) => o.hiddenAbilityMaleOnly).map(([group]) => ({ species: f.species, group })));
    expect([...new Set(maleOnly.map(m => m.group))].sort()).toEqual(['black-2-white-2', 'black-white']);
    expect(new Set(maleOnly.map(m => m.species)).size).toBe(39);
    const cave = await client.species.list({ habitat: 'cave' });
    expect(cave.map(r => r.id)).toEqual(species.filter(s => s.habitat === 'cave').map(s => s.id));
    expect(cave.length).toBeGreaterThan(0);
  }, 180_000);

  test('the client follows a renames entry of every type the build writes', async () => {
    const plain = await pipelineBuild(await tempDir());
    const firstId = async (path: string): Promise<string> => {
      const value = JSON.parse(await readFile(join(plain.out, path), 'utf-8')) as { id: string }[] | Record<string, unknown>;
      return Array.isArray(value) ? value[0]!.id : Object.keys(value)[0]!;
    };
    const keyed = [['species', 'species'], ['formes', 'formes'], ['moves', 'moves'], ['items', 'items'], ['abilities', 'abilities'], ['pokedexes', 'pokedexes'], ['locations', 'locations'], ['location-areas', 'locationAreas']] as const;
    const closed = [['types', 'types'], ['natures', 'natures'], ['games', 'games'], ['version-groups', 'versionGroups'], ['generations', 'generations'], ['learn-methods', 'learnMethods'], ['status-conditions', 'statusConditions'], ['effort-levels', 'effortLevels']] as const;
    const targets = [
      ...await Promise.all(keyed.map(async ([type, ns]) => ({ type, ns, to: await firstId(`${type}/index.json`) }))),
      ...await Promise.all(closed.map(async ([type, ns]) => ({ type, ns, to: await firstId(`${type}.json`) }))),
    ];
    const areas = JSON.parse(await readFile(join(plain.out, 'location-areas/index.json'), 'utf-8')) as { id: string; location: string }[];
    const dexes = JSON.parse(await readFile(join(plain.out, 'pokedexes/index.json'), 'utf-8')) as { id: string; versionGroups: string[] }[];
    const location = areas[0]!.location;
    const group = dexes.find(d => d.versionGroups.length > 0)!.versionGroups[0]!;
    const entries = [
      ...targets.map(({ type, to }) => ({ type, from: `old-${type}`, to })),
      { type: 'locations', from: 'old-area-location', to: location },
      { type: 'version-groups', from: 'old-dex-group', to: group },
    ].map(e => ({ ...e, reason: 'r', added: '2026-12-05' }));
    const renamesFile = join(await tempDir(), 'renames.json');
    await writeFile(renamesFile, JSON.stringify({ entries }));

    const { out } = await pipelineBuild(await tempDir(), [], { renamesFile });
    const client = createClient(() => fileReader(pathToFileURL(`${out}/`)));
    const followed = await Promise.all(targets.map(async ({ type, ns, to }) => {
      const record = await (client[ns] as { get(id: string): Promise<{ id: string | number } | undefined> }).get(`old-${type}`);
      return [type, String(record?.id) === to];
    }));
    expect(followed.filter(([, ok]) => !ok).map(([type]) => type)).toEqual([]);
    expect(await client.locationAreas.list({ location: 'old-area-location' as never })).toEqual(await client.locationAreas.list({ location: location as never }));
    const byGroup = await client.pokedexes.list({ versionGroups: group as never });
    expect(byGroup.length).toBeGreaterThan(0);
    expect(await client.pokedexes.list({ versionGroups: 'old-dex-group' as never })).toEqual(byGroup);
  }, 180_000);
});

describe('suite 4: determinism', () => {
  test('two builds of the full pipeline from the fixtures are byte-identical', async () => {
    const cache = await tempDir();
    const a = await pipelineBuild(cache);
    const b = await pipelineBuild(cache, ['--offline']);

    expect(a.result.report.steps.map(s => s.step).sort()).toEqual(STEPS.map(s => s.name).sort());
    expect(b.result.report.cache.fetched).toBe(0);
    // The learnset sample drops rows these two checks list. Every other exception has to match, as in a real build.
    // A fixture build has no previous manifest, so no shrink acceptance can match.
    expect([...new Set(a.result.report.staleExceptions.map(e => e.check))].filter(c => c !== 'shrink-acceptance').sort()).toEqual(['learnset-battle-only-rows', 'learnset-cross-check']);

    const manifest = (await readBuildManifest(a.manifests))!;
    expect(manifest.entities).toMatchObject({
      abilities: 318, evolutions: 541, formes: 1378, games: 53, items: 2473, learnsets: 1256, locationAreas: 1541,
      locations: 1111, machines: 28, moves: 953, natures: 25, pokedexes: 34, species: 1025, sprites: 1025, types: 21,
    });
    expect(await checkOutput(a.out, manifest)).toEqual([]);

    const curated = JSON.parse(await readFile('curated/renames.json', 'utf-8')) as { entries: unknown[] };
    const shipped = JSON.parse(await readFile(join(a.out, 'renames.json'), 'utf-8')) as Record<string, Record<string, string>>;
    expect(Object.values(shipped).flatMap(Object.keys)).toHaveLength(curated.entries.length);
    const client = createClient(() => fileReader(pathToFileURL(`${a.out}/`)));
    const unfollowed: string[] = [];
    for (const ns of ['abilities', 'formes', 'moves'] as const) {
      for (const [from, to] of Object.entries(shipped[ns]!)) {
        if ((await client[ns].get(from))?.id !== to) unfollowed.push(`${ns}:${from}`);
      }
    }
    expect(unfollowed).toEqual([]);

    for (const name of ['build-manifest.json', 'source-manifest.json']) {
      expect(await readFile(join(b.manifests, name), 'utf-8')).toBe(await readFile(join(a.manifests, name), 'utf-8'));
    }
    const files = await filesUnder(a.out);
    expect(files).toEqual(Object.keys(manifest.files).sort());
    expect(await filesUnder(b.out)).toEqual(files);
    const differing: string[] = [];
    for (const file of files) {
      if (!(await readFile(join(a.out, file))).equals(await readFile(join(b.out, file)))) differing.push(file);
    }
    expect(differing).toEqual([]);
  }, 180_000);

  test('the order of the source rows does not change the output', async () => {
    const a = await fixtureBuild(baseRows());
    const b = await fixtureBuild({ types: reversed(typeRows), natures: reversed(natureRows), moves: reversed(moveRows), abilities: reversed(abilityRows) });
    expect((await readBuildManifest(b.manifests))!.files).toEqual((await readBuildManifest(a.manifests))!.files);
  });
});

describe('text redactions', () => {
  const madeUp = () => new TextRedactions(new ExceptionSet('text-redactions', ['item:made-up:effect', 'item:made-up:flavorText'].map(key => ({ key, reason: 'test', added: '2026-12-28' }))));

  test('an entry removes the field it names, flavorText included', () => {
    const redactions = madeUp();
    const texts = new Map([['made-up', 'text'], ['other', 'text']]);
    expect(redactions.text('item', 'made-up', 'effect', 'prose')).toBeUndefined();
    redactions.removeFlavorText('item', texts);
    expect([...texts.keys()]).toEqual(['other']);
    expect(() => redactions.assertNoStale(['item'])).not.toThrow();
  });

  test('a stale entry fails', () => {
    expect(() => madeUp().assertNoStale(['item'])).toThrow('item:made-up:effect');
    expect(() => madeUp().removeFlavorText('item', new Map())).toThrow('item:made-up:flavorText');
  });
});
