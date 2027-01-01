import { describe, expect, test } from 'bun:test';
import { createClient } from '../../src/client.ts';
import { PkdexError } from '../../src/errors.ts';
import { isMissing } from '../../src/missing.ts';
import { fixtureReader, type Files } from './fixture.ts';

const code = async (p: Promise<unknown>) => p.then(() => 'resolved', (e: unknown) => (e instanceof PkdexError ? e.code : String(e)));

type Rec = Record<string, unknown>;
const marker = { missing: 'no-source', note: 'No source supplies it.' };
const edit = (files: Files, path: string, id: string, patch: Rec) => {
  const value = files[path] as Rec[] | Rec;
  const row = (Array.isArray(value) ? value.find(r => r.id === id) : value) as Rec;
  Object.assign(row, patch);
};

const group = (id: string, generation: number, versions: string[], coverage: Rec = {}) => ({
  id, name: id, sourceIds: {}, generation, versions, pokedexes: [], pokedexCoverage: 'present', mechanics: { evolution: 'present' }, granularity: {},
  presenceCoverage: { formes: 'sourced', moves: 'sourced', abilities: 'sourced', items: 'sourced', ...coverage },
});

const game = (id: string, versionGroup: string, held: string) => ({
  id, name: id, sourceIds: { pokeapi: id }, versionGroup, encounterCoverage: { status: 'present' }, heldItemCoverage: { status: held },
});

const encounter = (version: string) => ({ version, forme: 'pikachu', method: 'walk', conditions: [], minLevel: 3, maxLevel: 5, rate: 10 });

const ALL_FORMES = ['pichu', 'pikachu', 'pikachu-gmax', 'pikachu-cosplay', 'raichu', 'azurill', 'marill', 'azumarill'];

function world(files: Files): void {
  files['version-groups.json'] = {
    'red-blue': group('red-blue', 1, ['red']),
    'gold-silver': group('gold-silver', 2, ['gold', 'silver']),
    colosseum: group('colosseum', 3, ['colosseum'], { formes: 'not-in-sources', moves: 'partial', items: 'not-in-sources' }),
    'scarlet-violet': group('scarlet-violet', 9, ['scarlet']),
  };
  files['games.json'] = {
    red: game('red', 'red-blue', 'absent'),
    gold: game('gold', 'gold-silver', 'present'),
    silver: game('silver', 'gold-silver', 'present'),
    colosseum: game('colosseum', 'colosseum', 'present'),
    scarlet: game('scarlet', 'scarlet-violet', 'not-in-sources'),
  };
  files['presence/red-blue.json'] = { formes: { present: ['pikachu', 'raichu'] }, moves: { present: [] }, abilities: { present: [] }, items: { present: [] } };
  files['indexes/item-holders.json'] = { 'poke-ball': [['pikachu', 'gold', 5], ['pikachu', 'colosseum', 100]], mystery: [['pikachu', 'silver', 50]] };
  files['location-areas/pallet-town-area.json'] = { id: 'pallet-town-area', name: 'Pallet Town Area', sourceIds: {}, location: 'pallet-town', encounters: ['red', 'gold', 'silver'].map(encounter) };
  const chain = files['evolution-chains/pichu.json'] as { evolutions: { methods: Rec[]; absentIn: string[] }[] };
  chain.evolutions[0]!.methods = [
    { event: 'level-up', conditions: [], recordedIn: ['gold-silver'], isDefault: true },
    { event: 'trade', conditions: [], recordedIn: ['scarlet-violet'], isDefault: false },
  ];
  chain.evolutions[1]!.absentIn = ['gold-silver'];
  files['presence/gold-silver.json'] = {
    formes: { present: ['pichu', 'pikachu', 'pikachu-cosplay', 'raichu'], unobtainable: ['pikachu-cosplay', 'raichu'], unknown: ['marill'] },
    moves: { present: ['surf', 'thunderbolt', 'wish'], unobtainable: ['wish'] },
    abilities: { present: [] },
    items: { present: ['mystery', 'poke-ball'] },
  };
  files['presence/colosseum.json'] = {
    moves: { present: ['shadow-rush'], unknown: ['agility', 'aqua-tail', 'belly-drum', 'splash', 'surf', 'thunderbolt', 'wish'] },
    abilities: { present: ['static'] },
  };
  files['presence/scarlet-violet.json'] = { formes: { present: ALL_FORMES }, moves: { present: ['thunderbolt'] }, abilities: { present: ['static'] }, items: { present: [] } };

  files['indexes/version-groups/gold-silver.json'] = {
    formes: { pikachu: { types: ['normal'], abilities: marker } },
    moves: { thunderbolt: { power: 95, pp: marker } },
  };
  files['indexes/version-groups/colosseum.json'] = {};
  files['indexes/version-groups/scarlet-violet.json'] = {};

  const pikachu = files['species/pikachu.json'] as { species: Rec; formes: Rec[] };
  pikachu.species.history = { 'gold-silver': { catchRate: 200 } };
  pikachu.formes[0]!.heldItems = [
    { item: 'poke-ball', game: 'gold', rarity: 5 },
    { item: 'mystery', game: 'silver', rarity: 50 },
    { item: 'poke-ball', game: 'colosseum', rarity: 100 },
  ];
  pikachu.formes[0]!.history = { 'gold-silver': { types: ['normal'], abilities: marker } };

  for (const [path, value] of Object.entries(files)) if (/^moves\/(?!index)/.test(path)) Object.assign(value as Rec, { introducedIn: 1 });
  edit(files, 'moves/thunderbolt.json', 'thunderbolt', { history: { 'gold-silver': { power: 95, pp: marker } } });
  edit(files, 'moves/aqua-tail.json', 'aqua-tail', { introducedIn: 4 });
  edit(files, 'moves/index.json', 'aqua-tail', { introducedIn: 4 });
  const shadow = { id: 'shadow-rush', name: 'Shadow Rush', sourceIds: { pokeapi: 'shadow-rush' }, introducedIn: 3, type: 'shadow', category: 'physical', power: 55, accuracy: 100, pp: marker, flags: marker };
  (files['moves/index.json'] as Rec[]).push(shadow);
  files['moves/shadow-rush.json'] = shadow;

  files['types.json'] = {
    normal: { id: 'normal', name: 'Normal', sourceIds: { pokeapi: 'normal' }, introducedIn: 1, damageTaken: { normal: 1, fairy: 1 }, history: { 'gold-silver': { damageTaken: { normal: 1 } } } },
    unknown: { id: 'unknown', name: '???', sourceIds: { pokeapi: 'unknown' }, introducedIn: 2, lastGeneration: 4, damageTaken: {} },
    fairy: { id: 'fairy', name: 'Fairy', sourceIds: { pokeapi: 'fairy' }, introducedIn: 6, damageTaken: {} },
    shadow: { id: 'shadow', name: 'Shadow', sourceIds: { pokeapi: 'shadow' }, introducedIn: 3, damageTaken: marker },
  };
  files['natures.json'] = { hardy: { id: 'hardy', name: 'Hardy', sourceIds: { pokeapi: 'hardy' }, introducedIn: 3 } };

  for (const id of ['poke-ball', 'tm085', 'mystery']) {
    const introducedIn = id === 'mystery' ? marker : id === 'tm085' ? 9 : 1;
    edit(files, 'items/index.json', id, { introducedIn });
    edit(files, `items/${id}.json`, id, { introducedIn });
  }
}

const make = (more?: (files: Files) => void) => {
  const reader = fixtureReader({ edit: f => { world(f); more?.(f); } });
  return { dex: createClient(() => reader), reader };
};
const at = (groupId: string, more?: (files: Files) => void) => make(more).dex.at(groupId as never);
const ids = (rows: readonly { id: string }[]) => rows.map(r => r.id);

const rejection = (p: Promise<unknown>) => p.then(() => ({ code: 'resolved', message: '' }), (e: unknown) => e as PkdexError);

const calls = (client: Record<string, any>, options: object): Promise<unknown>[] => [
  ...['species', 'formes', 'moves', 'items', 'abilities', 'pokedexes', 'locations', 'locationAreas', 'types', 'natures', 'games', 'versionGroups', 'generations', 'learnMethods']
    .flatMap(ns => [client[ns].get('x', options)]),
  ...['species', 'formes', 'moves', 'items', 'abilities', 'pokedexes', 'locations', 'locationAreas'].flatMap(ns => [client[ns].list(undefined, options), client[ns].bySource({ pokeapi: 'x' }, options)]),
  ...['types', 'natures', 'games', 'versionGroups', 'generations', 'learnMethods'].map(ns => client[ns].list(options)),
  ...['types', 'natures', 'games', 'versionGroups'].map(ns => client[ns].bySource({ pokeapi: 'x' }, options)),
  client.formes.species('pikachu', options),
  client.formes.appearance('pikachu-cosplay', 'belle', options),
  client.moves.learners('thunderbolt', options),
  client.items.heldBy('poke-ball', options),
  client.pokedexes.forSpecies('pikachu', options),
  client.learnsets.get('pikachu', options),
  client.learnsets.versionGroups('pikachu', options),
  client.encounters.forForme('pikachu', options),
  client.encounters.forSpecies('pikachu', options),
  client.sprites.url('pikachu', { set: 'home', variant: 'front' }, options),
  client.sprites.url({ item: 'poke-ball' }, options),
  client.sprites.first('pikachu', [{ set: 'home', variant: 'front' }], options),
  client.sprites.list('pikachu', options),
  client.evolution.chain('pikachu', options),
  client.evolution.evolvesInto('pikachu', options),
  client.evolution.evolvesFrom('pikachu', options),
  client.meta(options),
];

describe('dex.at', () => {
  test('a view names its group and the games it answers for', async () => {
    const { dex } = make();
    const gs = await dex.at('gold-silver' as never);
    expect(gs.versionGroup).toEqual({
      id: 'gold-silver', generation: 2, games: ['gold', 'silver'], mechanics: { evolution: 'present' },
      presenceCoverage: { formes: 'sourced', moves: 'sourced', abilities: 'sourced', items: 'sourced' }, granularity: {},
    } as never);
    expect(Object.isFrozen(gs.versionGroup.games)).toBe(true);
    expect((await dex.at({ game: 'silver' as never })).versionGroup).toMatchObject({ id: 'gold-silver', games: ['silver'] });
  });
  test('an unknown ID is bad-argument, and a game ID passed as a string names both forms', async () => {
    const { dex } = make();
    for (const query of ['nope', { game: 'nope' }, {}, { game: 'gold', versionGroup: 'gold-silver' }, 7]) {
      expect(await code(dex.at(query as never))).toBe('bad-argument');
    }
    const error = await rejection(dex.at('gold' as never));
    expect(error.code).toBe('bad-argument');
    expect(error.message).toContain('{ game: "gold" }');
    expect(error.message).toContain('"gold-silver"');
    expect((await dex.at('colosseum' as never)).versionGroup.id).toBe('colosseum' as never);
    expect((await rejection(dex.at('gold-silver' as never, { game: 'gold' } as never))).message).toContain('dex.at');
  });
});

describe('strict options', () => {
  test('every call of the plain dex rejects an unknown key with a hint naming dex.at', async () => {
    const { dex } = make();
    for (const options of [{ versionGroup: 'gold-silver' }, { game: 'gold' }]) {
      for (const error of await Promise.all(calls(dex as never, options).map(rejection))) {
        expect(error.code).toBe('bad-argument');
        expect(error.message).toContain('dex.at');
      }
    }
  });
  test('every call of a view rejects the versionGroup and game options', async () => {
    const view = (await make().dex.at('gold-silver' as never)) as unknown as Record<string, any>;
    for (const options of [{ versionGroup: 'gold-silver' }, { game: 'gold' }]) {
      const all = [...calls(view, options), view.machines.get('thunderbolt', options)];
      expect((await Promise.all(all.map(code))).filter(c => c !== 'bad-argument')).toEqual([]);
    }
  });
  test('the plain dex has no machines, keeps history and markers, and stores every held item', async () => {
    const { dex } = make();
    expect('machines' in dex).toBe(false);
    expect(await dex.moves.get('thunderbolt')).toMatchObject({ power: 90, history: { 'gold-silver': { power: 95, pp: marker } } });
    expect(await dex.moves.get('shadow-rush')).toMatchObject({ pp: marker });
    expect((await dex.formes.get('pikachu'))!.heldItems).toHaveLength(3);
  });
});

describe('view get', () => {
  test('keeps every snapshot field and adds no list of missing ones', async () => {
    const { dex } = make();
    const gs = await dex.at('gold-silver' as never);
    const { history: _, ...snapshot } = (await dex.moves.get('thunderbolt'))! as unknown as Rec;
    expect(Object.keys((await gs.moves.get('thunderbolt'))!).sort()).toEqual([...Object.keys(snapshot), 'presence'].sort());
  });
  test('an unknown entity takes the group overlay', async () => {
    const colosseum = await at('colosseum', f => edit(f, 'moves/surf.json', 'surf', { history: { colosseum: { power: 95 } } }));
    expect(await colosseum.moves.get('surf')).toMatchObject({ presence: 'unknown', power: 95 });
  });
  test('applies the group overlay, drops history and adds presence', async () => {
    const gs = await at('gold-silver');
    const move = (await gs.moves.get('thunderbolt'))!;
    expect(move).toMatchObject({ id: 'thunderbolt', power: 95, pp: marker, effect: 'x', presence: 'present' });
    expect('history' in move).toBe(false);
    expect('unobtainable' in move).toBe(false);
    expect(Object.isFrozen(move)).toBe(true);
    expect(await gs.moves.get('wish')).toMatchObject({ presence: 'present', unobtainable: true });
    expect(await gs.formes.get('pikachu')).toMatchObject({ types: ['normal'], abilities: marker, presence: 'present' });
    expect(await gs.species.get('pikachu')).toMatchObject({ catchRate: 200, presence: 'present' });
    expect(await gs.items.get('poke-ball')).toMatchObject({ category: 'standard-balls', presence: 'present' });
  });
  test('an absent or future entity is only id, name and presence', async () => {
    const gs = await at('gold-silver');
    expect(await gs.moves.get('agility')).toEqual({ id: 'agility', name: 'Agility', presence: 'absent' });
    expect(await gs.moves.get('aqua-tail')).toEqual({ id: 'aqua-tail', name: 'Aqua-tail', presence: 'future' });
    expect(await gs.formes.get('azurill')).toEqual({ id: 'azurill', name: 'Azurill', presence: 'absent' });
    expect(await gs.abilities.get('static')).toEqual({ id: 'static', name: 'Static', presence: 'future' });
    expect(await gs.items.get('tm085')).toEqual({ id: 'tm085', name: 'Tm085', presence: 'future' });
  });
  test('an unknown ID is undefined and a renamed one resolves', async () => {
    const gs = await at('gold-silver');
    for (const get of [gs.species.get, gs.formes.get, gs.moves.get, gs.items.get, gs.abilities.get, gs.types.get, gs.natures.get]) {
      expect(await get('nope' as never)).toBeUndefined();
    }
    expect(await gs.moves.get('old-surf')).toMatchObject({ id: 'surf', presence: 'present' });
  });
  test('an unknown entity resolves its values, a marker introducedIn is never future, and future wins over unknown', async () => {
    const colosseum = await at('colosseum');
    expect(await colosseum.formes.get('pikachu')).toMatchObject({ presence: 'unknown', types: ['electric'] });
    expect(await colosseum.moves.get('surf')).toMatchObject({ presence: 'unknown', power: 90 });
    expect(await colosseum.moves.get('aqua-tail')).toMatchObject({ presence: 'future' });
    expect(await colosseum.items.get('mystery')).toMatchObject({ presence: 'unknown', category: 'misc' });
    expect(await (await at('gold-silver')).items.get('mystery')).toMatchObject({ presence: 'present' });
  });
  test('a species follows its formes and is unobtainable only when every present forme is', async () => {
    const gs = await at('gold-silver');
    expect(await gs.species.get('pikachu')).not.toHaveProperty('unobtainable');
    expect(await gs.species.get('raichu')).toMatchObject({ presence: 'present', unobtainable: true });
    expect(await gs.species.get('marill')).toMatchObject({ presence: 'unknown' });
    expect(await gs.species.get('azurill')).toEqual({ id: 'azurill', name: 'Azurill', presence: 'absent' });
    const later = await at('gold-silver', f => { (f['species/azurill.json'] as { species: Rec }).species.introducedIn = 3; });
    expect(await later.species.get('azurill')).toMatchObject({ presence: 'future' });
  });
});

describe('view types and natures', () => {
  test('a type runs from introducedIn to lastGeneration and takes the group chart', async () => {
    const gs = await at('gold-silver');
    expect(await gs.types.get('normal')).toMatchObject({ presence: 'present', damageTaken: { normal: 1 } });
    expect((await gs.types.get('normal'))!).not.toHaveProperty('history');
    expect(await gs.types.get('unknown')).toMatchObject({ presence: 'present' });
    expect(await gs.types.get('fairy')).toEqual({ id: 'fairy', name: 'Fairy', presence: 'future' });
    expect(await (await at('scarlet-violet')).types.get('unknown')).toEqual({ id: 'unknown', name: '???', presence: 'absent' });
  });
  test('the Shadow type follows Shadow moves', async () => {
    expect(await (await at('gold-silver')).types.get('shadow')).toMatchObject({ presence: 'future' });
    expect(await (await at('colosseum')).types.get('shadow')).toMatchObject({ presence: 'present', damageTaken: marker });
    expect(await (await at('scarlet-violet')).types.get('shadow')).toEqual({ id: 'shadow', name: 'Shadow', presence: 'absent' });
  });
  test('lists hold the present records, and natures follow introducedIn', async () => {
    const gs = await at('gold-silver');
    expect(ids(await gs.types.list())).toEqual(['normal', 'unknown']);
    expect((await gs.types.list())[0]).toMatchObject({ presence: 'present', damageTaken: { normal: 1 } });
    expect(await gs.natures.list()).toEqual([]);
    expect(await gs.natures.get('hardy')).toEqual({ id: 'hardy', name: 'Hardy', presence: 'future' });
    expect(await (await at('colosseum')).natures.list()).toMatchObject([{ id: 'hardy', presence: 'present' }]);
  });
});

describe('view list', () => {
  test('holds present and unknown rows, with the group row over the snapshot row', async () => {
    const gs = await at('gold-silver');
    const formes = await gs.formes.list();
    expect(ids(formes)).toEqual(['pichu', 'pikachu', 'pikachu-cosplay', 'raichu', 'marill']);
    expect(formes[1]).toMatchObject({ types: ['normal'], abilities: marker, presence: 'present' });
    expect(formes[3]).toMatchObject({ presence: 'present', unobtainable: true });
    expect(formes[4]).toMatchObject({ presence: 'unknown' });
    expect(Object.isFrozen(formes[1])).toBe(true);
    expect(await gs.species.list()).toMatchObject([{ id: 'pichu' }, { id: 'pikachu' }, { id: 'raichu', unobtainable: true }, { id: 'marill', presence: 'unknown' }]);
    expect(ids(await gs.moves.list())).toEqual(['thunderbolt', 'surf', 'wish']);
    expect(ids(await gs.items.list())).toEqual(['poke-ball', 'mystery']);
    expect(await gs.abilities.list()).toEqual([]);
  });
  test('filters run on the row as of the group', async () => {
    const gs = await at('gold-silver');
    expect(ids(await gs.formes.list({ types: 'normal' }))).toEqual(['pikachu']);
    expect(ids(await gs.moves.list({ power: { min: 95 } }))).toEqual(['thunderbolt']);
    expect(ids(await gs.formes.list({ presence: 'unknown' }))).toEqual(['marill']);
    expect(ids(await gs.moves.list({ unobtainable: { not: true } }))).toEqual(['thunderbolt', 'surf']);
    expect(ids(await gs.species.list({ formes: 'old-gmax' }))).toEqual(['pikachu']);
  });
  test('a field holding a marker matches only not', async () => {
    const gs = await at('gold-silver');
    expect(ids(await gs.moves.list({ pp: 15 }))).toEqual(['surf']);
    expect(ids(await gs.moves.list({ pp: { min: 0 } }))).toEqual(['surf', 'wish']);
    expect(ids(await gs.moves.list({ pp: { not: 15 } }))).toEqual(['thunderbolt', 'wish']);
    expect(ids(await gs.formes.list({ abilities: 'static' }))).not.toContain('pikachu');
    expect(ids(await gs.formes.list({ abilities: { not: 'static' } }))).toEqual(['pikachu']);
  });
  test('a list drops future entities that a roster or coverage leaves unknown, from the index rows alone', async () => {
    const { dex, reader } = make(f => {
      edit(f, 'formes/index.json', 'raichu', { introducedIn: 7 });
      edit(f, 'species/index.json', 'azurill', { introducedIn: 4 });
      edit(f, 'formes/index.json', 'azurill', { introducedIn: 4 });
    });
    const colosseum = await dex.at('colosseum' as never);
    expect(ids(await colosseum.moves.list())).toEqual(['thunderbolt', 'agility', 'surf', 'belly-drum', 'wish', 'splash', 'shadow-rush']);
    expect(ids(await colosseum.formes.list())).toEqual(['pichu', 'pikachu', 'pikachu-gmax', 'pikachu-cosplay', 'marill', 'azumarill']);
    expect(ids(await colosseum.species.list())).toEqual(['pichu', 'pikachu', 'raichu', 'marill', 'azumarill']);
    expect(ids(await colosseum.items.list())).toEqual(['poke-ball', 'mystery']);
    expect(reader.reads.filter(path => /^(moves|species)\/(?!index)/.test(path))).toEqual([]);
  });
  test('formes and moves filter on introducedIn, on the dex and on a view', async () => {
    const { dex } = make(f => { edit(f, 'formes/index.json', 'raichu', { introducedIn: 7 }); });
    expect(ids(await dex.moves.list({ introducedIn: { min: 3 } }))).toEqual(['aqua-tail', 'shadow-rush']);
    expect(ids(await dex.formes.list({ introducedIn: 7 }))).toEqual(['raichu']);
    const gs = await dex.at('gold-silver' as never);
    expect(ids(await gs.moves.list({ introducedIn: 1 }))).toEqual(['thunderbolt', 'surf', 'wish']);
    expect(ids(await gs.formes.list({ introducedIn: { min: 2 } }))).toEqual([]);
  });
  test('rejects availability, unknown filter fields and unknown options', async () => {
    const gs = await at('gold-silver');
    for (const list of [gs.formes.list, gs.items.list]) {
      const error = await list({ availability: 'standard' } as never).catch((e: unknown) => e);
      expect(error).toMatchObject({ code: 'bad-argument' });
      expect((error as Error).message).toContain('presence');
    }
    expect(await code(gs.moves.list({ nope: 1 } as never))).toBe('bad-argument');
    expect(await code(gs.moves.list(undefined, { versionGroup: 'x' } as never))).toBe('bad-argument');
    expect(await code(gs.moves.get('surf', { game: 'x' } as never))).toBe('bad-argument');
    expect(await code(gs.types.list({ game: 'x' } as never))).toBe('bad-argument');
    expect(await code(gs.natures.get('hardy', { versionGroup: 'x' } as never))).toBe('bad-argument');
  });
  test('an aborted call rejects', async () => {
    const gs = await at('gold-silver');
    const signal = AbortSignal.abort(new Error('stop'));
    expect(await code(gs.formes.list(undefined, { signal }))).toBe('Error: stop');
    expect(await code(gs.species.get('pikachu', { signal }))).toBe('Error: stop');
  });
});

describe('view evolution', () => {
  const pichuToPikachu = { from: { forme: 'pichu' }, to: { forme: 'pikachu' } };

  test('edges carry status and methods carry recorded, without absentIn or recordedIn', async () => {
    const gs = await at('gold-silver');
    const chain = (await gs.evolution.chain('pikachu'))!;
    expect(chain.evolutions).toEqual([
      { ...pichuToPikachu, status: 'present', methods: [{ event: 'level-up', conditions: [], isDefault: true, recorded: true }, { event: 'trade', conditions: [], isDefault: false, recorded: false }] },
      { from: { forme: 'pikachu' }, to: { forme: 'raichu' }, status: 'absent', methods: [{ event: 'level-up', conditions: [], isDefault: true, recorded: false }] },
    ]);
    expect(chain.species).toEqual(['pichu', 'pikachu', 'raichu']);
    expect(Object.isFrozen(chain.evolutions[0])).toBe(true);
  });
  test('evolvesInto and evolvesFrom skip absent edges, and an unknown ID is undefined', async () => {
    const gs = await at('gold-silver');
    expect(await gs.evolution.evolvesInto('pichu')).toMatchObject([{ ...pichuToPikachu, status: 'present' }]);
    expect(await gs.evolution.evolvesInto('pikachu')).toEqual([]);
    expect(await gs.evolution.evolvesFrom('raichu')).toEqual([]);
    expect(await gs.evolution.evolvesFrom('marill')).toEqual([]);
    expect(await gs.evolution.evolvesInto('nope' as never)).toBeUndefined();
    expect(await gs.evolution.chain('nope' as never)).toBeUndefined();
  });
  test('an unknown or future end and the evolution mechanic decide the status', async () => {
    const status = async (view: Awaited<ReturnType<typeof at>>) => (await view.evolution.chain('pikachu'))!.evolutions.map(e => e.status);
    expect(await status(await at('colosseum'))).toEqual(['unknown', 'unknown']);
    expect(await status(await at('colosseum', f => { edit(f, 'formes/index.json', 'raichu', { introducedIn: 7 }); }))).toEqual(['unknown', 'absent']);
    const silent = await at('gold-silver', f => { (f['version-groups.json'] as Record<string, Rec>)['gold-silver']!.mechanics = { evolution: 'not-in-sources' }; });
    expect(await status(silent)).toEqual(['unknown', 'unknown']);
    expect(await silent.evolution.evolvesInto('pikachu')).toHaveLength(1);
  });
});

describe('held items', () => {
  const marked = (missing: string) => ({ missing, note: expect.any(String) });

  test('a view keeps the rows of its games', async () => {
    expect((await (await at('gold-silver')).formes.get('pikachu'))).toMatchObject({
      heldItems: [{ item: 'poke-ball', game: 'gold', rarity: 5 }, { item: 'mystery', game: 'silver', rarity: 50 }],
    });
    const silver = await make().dex.at({ game: 'silver' as never });
    expect(await silver.formes.get('pikachu')).toMatchObject({ heldItems: [{ item: 'mystery', game: 'silver', rarity: 50 }] });
    expect(await (await at('gold-silver')).formes.get('raichu')).not.toHaveProperty('heldItems');
  });
  test('coverage that is absent or not in sources gives a marker', async () => {
    const rb = (await (await at('red-blue')).formes.get('pikachu')) as unknown as Rec;
    expect(rb.heldItems).toEqual(marked('did-not-exist'));
    expect(isMissing(rb.heldItems)).toBe(true);
    const sv = (await (await at('scarlet-violet')).formes.get('raichu')) as unknown as Rec;
    expect(sv.heldItems).toEqual(marked('no-source'));
  });
  test('heldBy lists every game on the dex and the view games on a view', async () => {
    const { dex } = make();
    expect(await dex.items.heldBy('poke-ball' as never)).toEqual([{ forme: 'pikachu', game: 'gold', rarity: 5 }, { forme: 'pikachu', game: 'colosseum', rarity: 100 }] as never);
    expect(await dex.items.heldBy('tm085' as never)).toEqual([]);
    expect(await dex.items.heldBy('nope' as never)).toBeUndefined();
    const gs = await dex.at('gold-silver' as never);
    expect(await gs.items.heldBy('poke-ball' as never)).toEqual([{ forme: 'pikachu', game: 'gold', rarity: 5 }] as never);
    expect(await gs.items.heldBy('nope' as never)).toBeUndefined();
    expect(await code(dex.items.heldBy('poke-ball' as never, { game: 'gold' } as never))).toBe('bad-argument');
    expect(await code(gs.items.heldBy('poke-ball' as never, { game: 'gold' } as never))).toBe('bad-argument');
  });
});

describe('view answers every dex call', () => {
  test('has every namespace and method of the dex but at and conquest', async () => {
    const { dex } = make();
    const view = (await dex.at('gold-silver' as never)) as unknown as Record<string, unknown>;
    for (const [name, value] of Object.entries(dex)) {
      // Pokémon Conquest sits outside version groups, and CAP and special entries are in no game's roster.
      if (name === 'at' || name === 'conquest' || name === 'competitive' || name === 'cap' || name === 'special') continue;
      expect(Object.keys(view)).toContain(name);
      if (typeof value === 'object') expect(Object.keys(view[name] as object)).toEqual(expect.arrayContaining(Object.keys(value as object)));
    }
  });
  test('bySource keeps present and unknown matches', async () => {
    const gs = await at('gold-silver');
    expect(await gs.species.bySource({ pokeapi: 'pikachu' })).toEqual(['pikachu'] as never);
    expect(await gs.species.bySource({ pokeapi: 'azurill' })).toEqual([]);
    expect(await gs.formes.bySource({ pokeapi: 'pikachu-belle' })).toEqual([{ forme: 'pikachu-cosplay', appearance: 'belle' }] as never);
    expect(await gs.formes.bySource({ pokeapi: 'pikachu-gmax' })).toEqual([]);
    expect(await gs.moves.bySource({ pokeapi: 'agility' })).toEqual([]);
    expect(await gs.moves.bySource({ pokeapi: 'surf' })).toEqual(['surf'] as never);
    expect(await gs.items.bySource({ pokeapi: 'tm085' })).toEqual([]);
    expect(await gs.abilities.bySource({ pokeapi: 'static' })).toEqual([]);
    expect(await gs.types.bySource({ pokeapi: 'fairy' })).toEqual([]);
    expect(await gs.types.bySource({ pokeapi: 'normal' })).toEqual(['normal'] as never);
    expect(await gs.natures.bySource({ pokeapi: 'hardy' })).toEqual([]);
  });
  test('an appearance takes its forme presence, and formes.species stays', async () => {
    const gs = await at('gold-silver');
    expect(await gs.formes.appearance('pikachu-cosplay', 'belle')).toMatchObject({ id: 'belle', name: 'Belle', presence: 'present', unobtainable: true });
    expect(await gs.formes.appearance('pikachu-cosplay', 'nope' as never)).toBeUndefined();
    expect(await (await at('red-blue')).formes.appearance('pikachu-cosplay', 'belle')).toEqual({ id: 'belle', name: 'Belle', presence: 'absent' } as never);
    expect(await gs.formes.species('pikachu-gmax')).toBe('pikachu' as never);
  });
  test('sprites of an absent subject are not there', async () => {
    const gs = await at('gold-silver');
    const front = { set: 'official-artwork', variant: 'front' } as const;
    expect(await gs.sprites.url('pikachu', front)).toMatchObject({ set: 'official-artwork' });
    expect(await gs.sprites.url('pikachu-gmax', front)).toBeUndefined();
    expect(await gs.sprites.first('pikachu-gmax', [front])).toBeUndefined();
    expect(await gs.sprites.list('pikachu-gmax')).toEqual([]);
    expect(await gs.sprites.list('old-gmax' as never)).toEqual([]);
    expect(await gs.sprites.url({ item: 'poke-ball' })).toHaveProperty('url');
    const sv = await at('scarlet-violet');
    expect(await sv.sprites.url({ item: 'poke-ball' })).toBeUndefined();
    expect(await sv.sprites.list({ item: 'poke-ball' })).toEqual([]);
    expect(await code(gs.sprites.url('pikachu-gmax', {} as never))).toBe('bad-argument');
  });
  test('a location area keeps the encounters of the view games', async () => {
    const { dex } = make();
    const gs = await dex.at('gold-silver' as never);
    expect((await gs.locationAreas.get('pallet-town-area'))!.encounters.map(e => e.version)).toEqual(['gold', 'silver'] as never);
    expect((await dex.locationAreas.get('pallet-town-area'))!.encounters).toHaveLength(3);
    expect(await gs.locationAreas.get('nope' as never)).toBeUndefined();
  });
  test('reference sets answer as on the dex, and reject unknown options', async () => {
    const gs = await at('gold-silver');
    expect(await gs.locations.get('pallet-town')).toMatchObject({ region: 'kanto' });
    expect(await gs.games.get('red')).toMatchObject({ versionGroup: 'red-blue' });
    expect(await gs.versionGroups.get('red-blue')).toMatchObject({ generation: 1 });
    expect(await gs.generations.get(1)).toMatchObject({ id: 1 });
    expect(await gs.learnMethods.get('egg')).toMatchObject({ id: 'egg' });
    expect(await gs.meta()).toHaveProperty('dataVersion');
    expect(gs.isId('pikachu')).toBe(true);
    for (const call of [
      gs.pokedexes.forSpecies('pikachu', { versionGroup: 'x' } as never),
      gs.evolution.chain('pikachu', { game: 'x' } as never),
      gs.sprites.list('pikachu', { game: 'x' } as never),
      gs.formes.appearance('pikachu-cosplay', 'belle', { game: 'x' } as never),
      gs.species.bySource({ pokeapi: 'pikachu' }, { versionGroup: 'x' } as never),
      gs.games.list({ game: 'x' } as never),
      gs.meta({ game: 'x' } as never),
    ]) expect(await code(call)).toBe('bad-argument');
  });
});

const dexRecord = (id: string, introducedIn: unknown, versionGroups: string[], species: [string, number][]) => ({
  id, name: id, sourceIds: { pokeapi: id }, introducedIn, versionGroups, isMainSeries: true, entries: species.map(([s, number]) => ({ species: s, number })),
});

const DEXES = [
  dexRecord('blue-dlc', 2, ['dlc'], [['marill', 1]]),
  dexRecord('hoenn', 3, ['ruby-sapphire'], [['azurill', 1]]),
  dexRecord('johto', 2, ['gold-silver'], [['pichu', 1], ['pikachu', 2]]),
  dexRecord('kanto', 1, ['red-blue'], [['pikachu', 25]]),
  dexRecord('national', marker, [], [['pikachu', 25], ['azurill', 298]]),
];

function pokedexWorld(files: Files): void {
  files['pokedexes/index.json'] = DEXES.map(({ id, name, sourceIds, versionGroups }) => ({ id, name, sourceIds, versionGroups }));
  for (const dex of DEXES) files[`pokedexes/${dex.id}.json`] = dex;
  files['indexes/species-pokedexes.json'] = Object.fromEntries(['pichu', 'pikachu', 'azurill', 'marill'].map(s => [s, DEXES.flatMap(d => d.entries.filter(e => e.species === s).map(e => [d.id, e.number]))]));
  const groups = files['version-groups.json'] as Record<string, Rec>;
  groups['gold-silver']!.pokedexes = ['johto'];
  Object.assign(groups.colosseum!, { pokedexCoverage: 'no-dex' });
  groups.dlc = { ...group('dlc', 2, []), pokedexes: ['blue-dlc'] };
  groups.gap = { ...group('gap', 2, []), pokedexes: ['johto'], pokedexCoverage: 'not-in-sources' };
  for (const id of ['dlc', 'gap']) {
    files[`presence/${id}.json`] = { formes: { present: [] }, moves: { present: [] }, abilities: { present: [] }, items: { present: [] } };
    files[`indexes/version-groups/${id}.json`] = {};
  }
  edit(files, 'species/index.json', 'azurill', { introducedIn: 3 });
}

const dexesAt = async (groupId: string) => (await at(groupId, pokedexWorld)).pokedexes;
const stub = (id: string, presence: string) => ({ id, name: id, presence }) as never;
const standingsOf = async (groupId: string) => {
  const dexes = await dexesAt(groupId);
  return Object.fromEntries(await Promise.all(DEXES.map(async d => [d.id, (await dexes.get(d.id as never))!.presence])));
};
const rowsOf = async (groupId: string) => (await (await dexesAt(groupId)).list()).map(r => [r.id, r.presence]);

describe('view descriptions of a DLC group', () => {
  const rows = [{ text: 'Old.', versionGroups: ['gold-silver'] }, { text: 'Base.', versionGroups: ['scarlet-violet'] }];
  const world = (own: boolean) => (files: Files) => {
    const groups = files['version-groups.json'] as Record<string, Rec>;
    groups['the-teal-mask'] = { ...group('the-teal-mask', 9, ['the-teal-mask']), expansionOf: 'scarlet-violet' };
    (files['games.json'] as Record<string, Rec>)['the-teal-mask'] = game('the-teal-mask', 'the-teal-mask', 'not-in-sources');
    files['presence/the-teal-mask.json'] = { formes: { present: ['pikachu'] }, moves: { present: ['thunderbolt'] }, abilities: { present: [] }, items: { present: [] } };
    files['indexes/version-groups/the-teal-mask.json'] = {};
    const dlc = { text: 'Dlc.', versionGroups: ['the-teal-mask'] };
    edit(files, 'moves/thunderbolt.json', 'thunderbolt', { flavorText: own ? [...rows, dlc] : rows });
    const entries = [{ game: 'gold', text: 'Old.' }, { game: 'scarlet', text: 'Base.' }];
    (files['species/pikachu.json'] as { species: Rec }).species.flavorText = own ? [...entries, { game: 'the-teal-mask', text: 'Dlc.' }] : entries;
  };
  const texts = async (own: boolean) => {
    const dlc = await at('the-teal-mask', world(own));
    return [await dlc.moves.get('thunderbolt'), await dlc.species.get('pikachu')];
  };

  test('with no text of its own it gives the base game\'s', async () => {
    expect(await texts(false)).toMatchObject([{ flavorText: [rows[1]] }, { flavorText: [{ game: 'scarlet', text: 'Base.' }] }]);
  });
  test('its own text wins', async () => {
    expect(await texts(true)).toMatchObject([{ flavorText: [{ text: 'Dlc.', versionGroups: ['the-teal-mask'] }] }, { flavorText: [{ game: 'the-teal-mask', text: 'Dlc.' }] }]);
  });
});

describe('view pokedexes', () => {
  test('a dex of the group is present with its record, and any other known dex is a stub', async () => {
    const gs = await dexesAt('gold-silver');
    expect(await gs.get('johto' as never)).toEqual({ ...DEXES[2], presence: 'present' } as never);
    expect(await gs.get('kanto' as never)).toEqual(stub('kanto', 'absent'));
    expect(await gs.get('hoenn' as never)).toEqual(stub('hoenn', 'future'));
    expect(await gs.get('nope' as never)).toBeUndefined();
  });
  test('national is unknown and keeps every species that is not future', async () => {
    const national = await (await dexesAt('gold-silver')).get('national' as never);
    expect(national).toMatchObject({ presence: 'unknown', entries: [{ species: 'pikachu', number: 25 }] });
    const sv = await (await dexesAt('scarlet-violet')).get('national' as never);
    expect(sv).toMatchObject({ presence: 'unknown', entries: DEXES[4]!.entries });
  });
  test('a DLC group reads only its own list', async () => {
    expect(await standingsOf('dlc')).toEqual({ 'blue-dlc': 'present', hoenn: 'future', johto: 'absent', kanto: 'absent', national: 'unknown' });
    expect(await rowsOf('dlc')).toEqual([['blue-dlc', 'present'], ['national', 'unknown']]);
  });
  test('a future species has no row, even where an unknown dex lists it', async () => {
    const gap = await at('gap', f => {
      pokedexWorld(f);
      (f['indexes/species-pokedexes.json'] as Record<string, unknown[]>).azurill!.push(['kanto', 99]);
    });
    expect(await gap.pokedexes.forSpecies('azurill' as never)).toEqual([]);
  });
  test('a no-dex group has no dex at all', async () => {
    expect(await standingsOf('colosseum')).toEqual({ 'blue-dlc': 'absent', hoenn: 'absent', johto: 'absent', kanto: 'absent', national: 'absent' });
    const dexes = await dexesAt('colosseum');
    expect(await dexes.list()).toEqual([]);
    expect(await dexes.bySource({ pokeapi: 'national' })).toEqual([]);
    expect(await dexes.forSpecies('pikachu')).toEqual([]);
    expect(await dexes.forSpecies('nope' as never)).toBeUndefined();
    const later = await at('colosseum', f => {
      pokedexWorld(f);
      (f['pokedexes/hoenn.json'] as Rec).introducedIn = 4;
    });
    expect(await later.pokedexes.get('hoenn' as never)).toEqual(stub('hoenn', 'future'));
  });
  test('a not-in-sources group tests future first and reads every other unlisted dex as unknown', async () => {
    expect(await standingsOf('gap')).toEqual({ 'blue-dlc': 'unknown', hoenn: 'future', johto: 'present', kanto: 'unknown', national: 'unknown' });
    expect(await rowsOf('gap')).toEqual([['blue-dlc', 'unknown'], ['johto', 'present'], ['kanto', 'unknown'], ['national', 'unknown']]);
    expect(await (await dexesAt('gap')).bySource({ pokeapi: 'hoenn' })).toEqual([]);
  });
  test('list and bySource keep present and unknown dexes, and list filters on presence', async () => {
    const gs = await dexesAt('gold-silver');
    expect(ids(await gs.list())).toEqual(['johto', 'national']);
    expect(ids(await gs.list({ presence: 'present' }))).toEqual(['johto']);
    expect(ids(await gs.list({ versionGroups: 'gold-silver' as never }))).toEqual(['johto']);
    expect(await gs.bySource({ pokeapi: 'johto' })).toEqual(['johto'] as never);
    expect(await gs.bySource({ pokeapi: 'kanto' })).toEqual([]);
    expect(await code(gs.list({ introducedIn: 2 } as never))).toBe('bad-argument');
    expect(await code(gs.forSpecies('pikachu', { game: 'gold' } as never))).toBe('bad-argument');
  });
  test('forSpecies puts national first and follows what get shows', async () => {
    const gs = await dexesAt('gold-silver');
    expect(await gs.forSpecies('pikachu')).toEqual([{ pokedex: 'national', number: 25 }, { pokedex: 'johto', number: 2 }] as never);
    expect(await gs.forSpecies('old-pikachu' as never)).toHaveLength(2);
    expect(await gs.forSpecies('azurill' as never)).toEqual([]);
    expect(await gs.forSpecies('raichu')).toEqual([]);
    expect(await gs.forSpecies('nope' as never)).toBeUndefined();
    const dlc = await dexesAt('dlc');
    expect(await dlc.forSpecies('marill' as never)).toEqual([{ pokedex: 'blue-dlc', number: 1 }] as never);
    expect(await dlc.forSpecies('pikachu')).toEqual([{ pokedex: 'national', number: 25 }] as never);
  });
  test('an absent species keeps its national row and the regional dexes that list it', async () => {
    const dlc = await at('dlc', f => {
      pokedexWorld(f);
      (f['indexes/species-pokedexes.json'] as Record<string, unknown[]>).marill!.push(['national', 183]);
    });
    expect((await dlc.species.get('marill' as never))!.presence).toBe('absent');
    expect(await dlc.pokedexes.forSpecies('marill' as never)).toEqual([{ pokedex: 'national', number: 183 }, { pokedex: 'blue-dlc', number: 1 }] as never);
  });
});

describe('contests and farm harvests in a view', () => {
  test('a view of a group with neither answers with nothing', async () => {
    const view = await at('gold-silver', files => {
      files['contests.json'] = { systems: {} };
    });
    expect(await view.contests.get()).toBeUndefined();
    expect(await view.farmHarvests.list()).toEqual([]);
  });

  test('a view of a group with contests or a farm answers with them', async () => {
    const contests = { systems: { contest: { versionGroups: ['gold-silver'] } } };
    const harvest = { id: 'small-harvest', name: 'Small Harvest' };
    const more = (files: Files) => {
      (files['version-groups.json'] as Rec)['legends-arceus'] = group('legends-arceus', 8, ['legends-arceus']);
      files['contests.json'] = contests;
      files['farm-harvests.json'] = { 'small-harvest': harvest };
    };
    expect(await (await at('gold-silver', more)).contests.get()).toEqual(contests as never);
    expect(await (await at('legends-arceus', more)).farmHarvests.list()).toEqual([harvest] as never);
  });
});
