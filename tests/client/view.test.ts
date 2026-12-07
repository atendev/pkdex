import { describe, expect, test } from 'bun:test';
import { createClient } from '../../src/client.ts';
import { PkdexError } from '../../src/errors.ts';
import { fixtureReader, type Files } from './fixture.ts';

const code = async (p: Promise<unknown>) => p.then(() => 'resolved', (e: unknown) => (e instanceof PkdexError ? e.code : String(e)));

type Rec = Record<string, unknown>;
const marker = { missing: 'no-source', note: 'No source supplies it.' };
const edit = (files: Files, path: string, id: string, patch: Rec) => {
  const value = files[path] as Rec[] | Rec;
  const row = (Array.isArray(value) ? value.find(r => r.id === id) : value) as Rec;
  Object.assign(row, patch);
};

const group = (id: string, generation: number, coverage: Rec = {}) => ({
  id, name: id, sourceIds: {}, generation, versions: [], pokedexes: [], pokedexCoverage: 'present', mechanics: {}, granularity: {},
  presenceCoverage: { formes: 'sourced', moves: 'sourced', abilities: 'sourced', items: 'sourced', ...coverage },
});

const ALL_FORMES = ['pichu', 'pikachu', 'pikachu-gmax', 'pikachu-cosplay', 'raichu', 'azurill', 'marill', 'azumarill'];

function world(files: Files): void {
  files['version-groups.json'] = {
    'gold-silver': group('gold-silver', 2),
    colosseum: group('colosseum', 3, { formes: 'not-in-sources', moves: 'partial', items: 'not-in-sources' }),
    'scarlet-violet': group('scarlet-violet', 9),
  };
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
  pikachu.formes[0]!.history = { 'gold-silver': { types: ['normal'], abilities: marker } };

  for (const [path, value] of Object.entries(files)) if (/^moves\/(?!index)/.test(path)) Object.assign(value as Rec, { introducedIn: 1 });
  edit(files, 'moves/thunderbolt.json', 'thunderbolt', { history: { 'gold-silver': { power: 95, pp: marker } } });
  edit(files, 'moves/aqua-tail.json', 'aqua-tail', { introducedIn: 4 });
  const shadow = { id: 'shadow-rush', name: 'Shadow Rush', sourceIds: { pokeapi: 'shadow-rush' }, type: 'shadow', category: 'physical', power: 55, accuracy: 100, pp: marker, flags: marker };
  (files['moves/index.json'] as Rec[]).push(shadow);
  files['moves/shadow-rush.json'] = { ...shadow, introducedIn: 3 };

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

describe('view get', () => {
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
  test('a list drops future entities that a roster or coverage leaves unknown', async () => {
    const colosseum = await at('colosseum', f => {
      (f['species/raichu.json'] as { formes: Rec[] }).formes[0]!.introducedIn = 7;
      edit(f, 'species/index.json', 'azurill', { introducedIn: 4 });
      (f['species/azurill.json'] as { formes: Rec[] }).formes[0]!.introducedIn = 4;
    });
    expect(ids(await colosseum.moves.list())).toEqual(['thunderbolt', 'agility', 'surf', 'belly-drum', 'wish', 'splash', 'shadow-rush']);
    expect(ids(await colosseum.formes.list())).toEqual(['pichu', 'pikachu', 'pikachu-gmax', 'pikachu-cosplay', 'marill', 'azumarill']);
    expect(ids(await colosseum.species.list())).toEqual(['pichu', 'pikachu', 'raichu', 'marill', 'azumarill']);
    expect(ids(await colosseum.items.list())).toEqual(['poke-ball', 'mystery']);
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
