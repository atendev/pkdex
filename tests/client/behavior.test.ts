import { describe, expect, test } from 'bun:test';
import { createClient } from '../../src/client.ts';
import { PkdexError } from '../../src/errors.ts';
import { SCHEMA_VERSION } from '../../src/generated/version.ts';
import { fixtureReader, SPRITE_COMMIT, type Files } from './fixture.ts';

const make = (edit?: (f: Files) => void, options: Parameters<typeof createClient>[1] = {}) => {
  const reader = fixtureReader({ edit });
  return { reader, dex: createClient(() => reader, options) };
};
const code = async (p: Promise<unknown>) => { try { await p; } catch (e) { return e instanceof PkdexError ? e.code : `other:${String(e)}`; } return 'none'; };

describe('options', () => {
  test('a malformed option or unknown key throws bad-argument synchronously', () => {
    const reader = fixtureReader();
    for (const bad of [null, [], 'x', { nope: 1 }, { cache: 'yes' }, { dataSource: '' }, { dataSource: 3 }, { spriteBase: '' }]) {
      expect(() => createClient(() => reader, bad as never)).toThrow(PkdexError);
    }
    try { createClient(() => reader, { nope: 1 } as never); } catch (e) { expect((e as PkdexError).code).toBe('bad-argument'); expect((e as PkdexError).path).toBeUndefined(); }
  });
  test('creation does no I/O', () => {
    const { reader } = make();
    expect(reader.reads).toEqual([]);
  });
  test('a custom reader replaces the default and a string is a base URL', async () => {
    const custom = fixtureReader();
    const dex = createClient(() => { throw new Error('default reader must not be built'); }, { dataSource: custom });
    expect((await dex.species.get('pikachu'))?.id).toBe('pikachu');
    let seen = '';
    const fetched = createClient(() => fixtureReader(), { dataSource: 'https://mirror.test/data' });
    const original = globalThis.fetch;
    globalThis.fetch = (async (url: string) => { seen = String(url); return new Response('', { status: 404 }); }) as never;
    try { expect(await code(fetched.species.get('pikachu'))).toBe('load-failed'); } finally { globalThis.fetch = original; }
    expect(seen).toBe('https://mirror.test/data/meta.json');
  });
});

describe('get, list and not-found', () => {
  test('exact IDs only, non-IDs and misses are undefined', async () => {
    const { dex } = make();
    expect((await dex.species.get('pikachu'))?.name).toBe('Pikachu');
    for (const miss of ['Pikachu', ' pikachu', 'pikachu ', 'missingno', '25', '', 'a--b', '-']) expect(await dex.species.get(miss)).toBeUndefined();
    expect(await code(dex.species.get(25 as never))).toBe('bad-argument');
  });
  test('the decision comes from the index, never from a missing file', async () => {
    const { dex, reader } = make();
    await dex.species.get('nope');
    expect(reader.reads).not.toContain('species/nope.json');
  });
  test('a file the index promises but the source lacks is load-failed', async () => {
    const { dex } = make(f => { delete f['species/pikachu.json']; });
    expect(await code(dex.species.get('pikachu'))).toBe('load-failed');
  });
  test('formes read one species file and resolve species and appearance', async () => {
    const { dex, reader } = make();
    expect((await dex.formes.get('pikachu-gmax'))?.kind).toBe('gmax');
    expect(reader.reads.filter(p => p.startsWith('species/') && p !== 'species/index.json')).toEqual(['species/pikachu.json']);
    expect(await dex.formes.species('pikachu-gmax')).toBe('pikachu');
    expect(await dex.formes.species('nope')).toBeUndefined();
    expect((await dex.formes.appearance('pikachu-cosplay', 'belle'))?.name).toBe('Belle');
    expect(await dex.formes.appearance('pikachu-cosplay', 'missing')).toBeUndefined();
    expect(await dex.formes.appearance('nope', 'belle')).toBeUndefined();
  });
  test('every type has get and list', async () => {
    const { dex } = make();
    for (const ns of [dex.species, dex.formes, dex.moves, dex.items, dex.abilities, dex.pokedexes, dex.locations, dex.locationAreas] as const) {
      const rows = await ns.list();
      expect(rows.length).toBeGreaterThan(0);
      expect((await ns.get(rows[0]!.id as never))?.id).toBe(rows[0]!.id);
    }
    for (const ns of [dex.types, dex.natures, dex.games, dex.versionGroups, dex.generations, dex.learnMethods] as const) {
      const rows = await ns.list();
      expect(rows.length).toBeGreaterThan(0);
    }
    expect((await dex.generations.get(1))?.name).toBe('Generation I');
    expect(await dex.generations.get(2)).toBeUndefined();
    expect(await dex.types.get('missing')).toBeUndefined();
  });
  test('pokedexes.forSpecies puts national first, keeps index order after it and is undefined for an unknown species', async () => {
    const { dex } = make();
    expect(await dex.pokedexes.forSpecies('pikachu')).toEqual([{ pokedex: 'national', number: 25 }, { pokedex: 'kanto', number: 25 }, { pokedex: 'paldea', number: 74 }]);
    expect(await dex.pokedexes.forSpecies('raichu')).toEqual([]);
    expect(await dex.pokedexes.forSpecies('nope')).toBeUndefined();
  });
});

describe('filters', () => {
  test('equals, any of, not, all, min and max', async () => {
    const { dex } = make();
    const ids = async (f: Parameters<typeof dex.species.list>[0]) => (await dex.species.list(f)).map(r => r.id);
    expect(await ids({ num: 25 })).toEqual(['pikachu']);
    expect(await ids({ num: [25, 26] })).toEqual(['pikachu', 'raichu']);
    expect(await ids({ num: { min: 183, max: 184 } })).toEqual(['marill', 'azumarill']);
    expect(await ids({ num: { not: 25 }, introducedIn: 1 })).toHaveLength(5);
    expect(await ids({ tags: 'baby' })).toEqual(['pichu']);
    expect(await ids({ tags: { not: 'baby' } })).toHaveLength(5);
    expect(await ids({ formes: 'pikachu-gmax' })).toEqual(['pikachu']);
    expect(await ids({ formes: { all: ['pikachu', 'pikachu-gmax'] } })).toEqual(['pikachu']);
    const formes = await dex.formes.list({ battleOnly: false, types: { all: ['electric'] } });
    expect(formes.some(f => f.id === 'pikachu-gmax')).toBe(false);
    expect((await dex.formes.list({ battleOnly: true })).map(f => f.id)).toEqual(['pikachu-gmax']);
  });
  test('false and 0 are values and undefined is no filter', async () => {
    const { dex } = make();
    expect(await dex.formes.list({ battleOnly: undefined })).toHaveLength(8);
    expect(await dex.formes.list({ battleOnly: false })).toHaveLength(7);
  });
  test('an empty array matches nothing and an unknown field or inverted range is bad-argument', async () => {
    const { dex } = make();
    expect(await dex.species.list({ num: [] as never })).toEqual([]);
    expect(await code(dex.species.list({ nope: 1 } as never))).toBe('bad-argument');
    expect(await code(dex.species.list({ num: { min: 5, max: 1 } }))).toBe('bad-argument');
  });
  test('list returns a fresh array in index order and never loads entity files', async () => {
    const { dex, reader } = make();
    const a = await dex.species.list();
    const b = await dex.species.list();
    expect(a).not.toBe(b);
    expect(a.map(r => r.id)).toEqual(['pichu', 'pikachu', 'raichu', 'azurill', 'marill', 'azumarill']);
    expect(reader.reads.filter(p => /^species\/(?!index)/.test(p))).toEqual([]);
  });
  test('filter values follow renames', async () => {
    const { dex } = make();
    expect((await dex.species.list({ formes: 'old-gmax' })).map(r => r.id)).toEqual(['pikachu']);
  });
});

describe('renames and bySource', () => {
  test('a miss resolves through renames.json in one hop and record.id shows the rename', async () => {
    const { dex } = make();
    expect((await dex.species.get('old-pikachu'))?.id).toBe('pikachu');
    expect((await dex.moves.get('old-surf'))?.id).toBe('surf');
    expect((await dex.versionGroups.get('old-sv'))?.id).toBe('scarlet-violet');
    expect((await dex.learnsets.get('old-gmax'))?.forme).toBe('pikachu-gmax');
    expect(await dex.species.get('old-nothing')).toBeUndefined();
  });
  test('an old ID that does not fit the ID pattern still resolves through renames.json', async () => {
    const { dex } = make(f => {
      const table = f['renames.json'] as Record<string, Record<string, string>>;
      table.species!['pikachu-(old)'] = 'pikachu';
      table['version-groups']!['sv-(old)'] = 'scarlet-violet';
    });
    expect((await dex.species.get('pikachu-(old)'))?.id).toBe('pikachu');
    expect((await dex.versionGroups.get('sv-(old)'))?.id).toBe('scarlet-violet');
    expect(dex.isId('pikachu-(old)')).toBe(false);
  });
  test('a rename pointing at nothing, and an inherited key, give undefined', async () => {
    const { dex } = make(f => { (f['renames.json'] as Record<string, Record<string, string>>).species!['ghost'] = 'gone'; });
    expect(await dex.species.get('ghost')).toBeUndefined();
    expect(await dex.species.get('constructor')).toBeUndefined();
    expect(await dex.species.get('__proto__')).toBeUndefined();
  });
  test('an old name in aliases.json resolves to its record, after the renames', async () => {
    const { dex } = make(f => { f['aliases.json'] = { moves: { 'old-wish': 'wish', 'old-surf': 'wish' } }; });
    expect((await dex.moves.get('old-wish'))?.id).toBe('wish');
    expect((await dex.moves.get('old-surf'))?.id).toBe('surf');
    expect(await dex.species.get('old-wish')).toBeUndefined();
  });
  test('a source without renames.json has no renames', async () => {
    const { dex } = make(f => { delete f['renames.json']; });
    expect(await dex.species.get('old-pikachu')).toBeUndefined();
  });
  test('the learn method selector follows renames in every shape', async () => {
    const { dex } = make(f => { (f['renames.json'] as Record<string, Record<string, string>>)['learn-methods'] = { 'old-machine': 'machine', 'old-egg': 'egg', 'old-level-up': 'level-up' }; });
    const gs = await dex.at('gold-silver');
    const records = async (method: unknown, forme = 'pikachu', extra?: object) => (await (extra ? gs : dex).learnsets.get(forme, { ...extra, method: method as never }))!.records;
    expect(await records('old-machine')).toEqual(await records('machine'));
    expect((await records('old-machine')).map(r => r.method)).toEqual(['machine']);
    expect(await records(['old-machine', 'old-egg'])).toEqual(await records(['machine', 'egg']));
    expect(await records({ not: 'old-level-up' })).toEqual(await records({ not: 'level-up' }));
    const prevo = { includePrevoEggMoves: true };
    expect(await records('old-egg', 'raichu', prevo)).toEqual(await records('egg', 'raichu', prevo));
    expect((await records('old-egg', 'raichu', prevo)).length).toBeGreaterThan(0);
    expect(await dex.moves.learners('thunderbolt', { method: 'old-machine' as never })).toEqual((await dex.moves.learners('thunderbolt', { method: 'machine' }))!);
  });
  test('a learn method rename pointing at nothing, an inherited key and a rename of another type are bad-argument', async () => {
    const { dex } = make(f => { (f['renames.json'] as Record<string, Record<string, string>>)['learn-methods'] = { ghost: 'gone', 'old-event': 'event' }; });
    for (const method of ['ghost', 'old-event', 'constructor', '__proto__', 'old-surf']) {
      expect(await code(dex.learnsets.get('pikachu', { method: method as never, includeEvents: true }))).toBe('bad-argument');
      expect(await code(dex.moves.learners('thunderbolt', { method: method as never }))).toBe('bad-argument');
    }
  });
  test('bySource takes exactly one key and returns canonical IDs in index order', async () => {
    const { dex } = make();
    expect(await dex.species.bySource({ showdown: 'pikachu' })).toEqual(['pikachu']);
    expect(await dex.moves.bySource({ pokeapi: 'surf' })).toEqual(['surf']);
    expect(await dex.species.bySource({ pokeapi: 'nope' })).toEqual([]);
    expect(await dex.types.bySource({ pokeapi: 'water' })).toEqual(['water']);
    for (const bad of [{}, { showdown: 'a', pokeapi: 'b' }, { other: 'a' }, { showdown: '' }, { showdown: 3 }, null]) {
      expect(await code(dex.species.bySource(bad as never))).toBe('bad-argument');
    }
  });
  test('formes.bySource resolves appearance source IDs as pairs next to forme IDs', async () => {
    const { dex } = make();
    expect(await dex.formes.bySource({ showdown: 'pikachubelle' })).toEqual([{ forme: 'pikachu-cosplay', appearance: 'belle' }]);
    expect(await dex.formes.bySource({ pokeapi: 'pikachu-belle' })).toEqual([{ forme: 'pikachu-cosplay', appearance: 'belle' }]);
    expect(await dex.formes.bySource({ pokeapi: 'pikachu-cosplay' })).toEqual(['pikachu-cosplay', { forme: 'pikachu-cosplay', appearance: 'default' }]);
    expect(await dex.formes.bySource({ showdown: 'pikachucosplay' })).toEqual(['pikachu-cosplay', { forme: 'pikachu-cosplay', appearance: 'default' }]);
    expect(await dex.formes.bySource({ pokeapi: 'pikachu' })).toEqual(['pikachu']);
    expect(await dex.formes.bySource({ showdown: 'belle' })).toEqual([]);
  });
  test('a merge non-primary appearance row and a forme without appearances give []', async () => {
    const { dex } = make(f => {
      const row = (f['formes/index.json'] as { id: string; appearances?: { sourceIds: object }[] }[]).find(r => r.id === 'pikachu-cosplay')!;
      row.appearances![1]!.sourceIds = {};
    });
    expect(await dex.formes.bySource({ pokeapi: 'pikachu-belle' })).toEqual([]);
    expect(await dex.formes.bySource({ showdown: 'pikachubelle' })).toEqual([]);
  });
  test('the appearances index field is not a filter field', async () => {
    const { dex } = make();
    expect(await code(dex.formes.list({ appearances: [] } as never))).toBe('bad-argument');
  });
  test('formes.bySource takes exactly one key', async () => {
    const { dex } = make();
    for (const bad of [{}, { showdown: 'a', pokeapi: 'b' }, { showdown: '' }]) {
      expect(await code(dex.formes.bySource(bad as never))).toBe('bad-argument');
    }
  });
  test('a crosswalk split gives several records one source ID', async () => {
    const { dex } = make(f => {
      const rows = f['moves/index.json'] as { sourceIds: { pokeapi: string } }[];
      rows[0]!.sourceIds.pokeapi = 'shared'; rows[1]!.sourceIds.pokeapi = 'shared';
    });
    expect(await dex.moves.bySource({ pokeapi: 'shared' })).toEqual(['thunderbolt', 'agility']);
  });
});

describe('learnsets', () => {
  test('rebuilds records from tuples in the default group', async () => {
    const { dex } = make();
    const set = await dex.learnsets.get('pikachu');
    expect(set?.versionGroup).toBe('scarlet-violet');
    expect(set?.records).toEqual([
      { move: 'thunderbolt', method: 'level-up', level: 1, order: 1 },
      { move: 'agility', method: 'level-up', level: 0, order: 2 },
      { move: 'splash', method: 'level-up' },
      { move: 'thunderbolt', method: 'machine', machine: 'tm085' },
    ]);
    expect(set?.borrowedFrom).toBeUndefined();
  });
  test('default order is scarlet-violet, legends-za, then newest first, never champions', async () => {
    const { dex } = make();
    expect((await dex.learnsets.get('raichu'))?.versionGroup).toBe('legends-za');
    expect((await dex.learnsets.get('azurill'))?.versionGroup).toBe('gold-silver');
    const onlyChampions = make(f => { f['learnsets/pichu.json'] = { versionGroups: { champions: { 'level-up': ['splash'] } } }; });
    const none = await onlyChampions.dex.learnsets.get('pichu');
    expect(none).toEqual({ forme: 'pichu', versionGroup: null, records: [] });
  });
  test('a forme with no learnset file is empty, never the default forme', async () => {
    const { dex } = make();
    expect(await dex.learnsets.get('pikachu-cosplay')).toEqual({ forme: 'pikachu-cosplay', versionGroup: null, records: [] });
    expect(await dex.learnsets.versionGroups('pikachu-cosplay')).toEqual([]);
  });
  test('an explicit group never falls back, champions is allowed, an unknown group is bad-argument', async () => {
    const { dex } = make();
    expect(await (await dex.at('scarlet-violet')).learnsets.get('raichu')).toEqual({ forme: 'raichu', versionGroup: 'scarlet-violet', records: [] });
    expect((await (await dex.at('champions')).learnsets.get('pikachu'))?.records).toHaveLength(1);
    expect(await code(dex.at('nope'))).toBe('bad-argument');
    expect(await dex.learnsets.get('nope')).toBeUndefined();
  });
  test('method takes one, several and { not }, and event needs includeEvents', async () => {
    const { dex } = make();
    const methods = async (method: never) => (await dex.learnsets.get('pikachu', { method }))!.records.map(r => r.method);
    expect(await methods('machine' as never)).toEqual(['machine']);
    expect(await methods(['machine', 'egg'] as never)).toEqual(['machine']);
    expect(await methods({ not: 'level-up' } as never)).toEqual(['machine']);
    expect(await code(dex.learnsets.get('pikachu', { method: 'event' }))).toBe('bad-argument');
    expect(await code(dex.learnsets.get('pikachu', { method: 'nope' as never }))).toBe('bad-argument');
    expect(await code(dex.learnsets.get('pikachu', { method: [] as never }))).toBe('bad-argument');
    expect(await code(dex.learnsets.get('pikachu', { includeEvents: 'yes' as never }))).toBe('bad-argument');
  });
  test('machines are joined from machines.json for method machine only', async () => {
    const { dex } = make();
    const sv = await dex.at('scarlet-violet');
    const records = (await sv.learnsets.get('pikachu'))!.records;
    expect(records.filter(r => 'machine' in r).map(r => r.move)).toEqual(['thunderbolt']);
    expect(await sv.machines.get('thunderbolt')).toBe('tm085');
    expect(await sv.machines.get('surf')).toBeUndefined();
    expect(await (await dex.at('gold-silver')).machines.get('thunderbolt')).toBeUndefined();
    expect(await sv.machines.get('nope')).toBeUndefined();
  });
  test('borrowed copies carry borrowedFrom for the borrowed group only', async () => {
    const { dex } = make();
    const gmax = await dex.learnsets.get('pikachu-gmax');
    expect(gmax?.borrowedFrom).toEqual(['pikachu']);
    expect(gmax?.records.map(r => r.move)).toEqual((await dex.learnsets.get('pikachu'))?.records.map(r => r.move));
  });
  const withDlc = () => make(f => {
    const groups = f['version-groups.json'] as Record<string, object>;
    f['version-groups.json'] = { ...groups, 'the-teal-mask': { ...groups['scarlet-violet'], id: 'the-teal-mask', expansionOf: 'scarlet-violet' } };
    f['machines.json'] = { ...(f['machines.json'] as object), 'the-teal-mask': { thunderbolt: 'tm085' } };
  }).dex;

  test('a DLC group reads the learnset of the group it expands', async () => {
    const dex = withDlc();
    for (const forme of ['pikachu', 'pikachu-gmax', 'raichu']) {
      const options = { includePrevoEggMoves: true, includeEvents: true };
      const expanded = await (await dex.at('scarlet-violet')).learnsets.get(forme, options);
      expect(await (await dex.at('the-teal-mask')).learnsets.get(forme, options)).toEqual(expanded!);
    }
    const dlc = await dex.at('the-teal-mask');
    expect((await dlc.learnsets.get('pikachu'))?.versionGroup).toBe('scarlet-violet');
    expect((await dlc.learnsets.get('pikachu-gmax'))?.borrowedFrom).toEqual(['pikachu']);
  });

  test('a DLC group reads the move learners of the group it expands', async () => {
    const dex = withDlc();
    const expanded = await (await dex.at('scarlet-violet')).moves.learners('thunderbolt');
    expect(Object.keys(expanded!.formes)).not.toHaveLength(0);
    expect(await (await dex.at('the-teal-mask')).moves.learners('thunderbolt')).toEqual(expanded!);
  });

  test('a TM record gets the same item through a DLC group, which keeps its own machine table', async () => {
    const dex = withDlc();
    const tm = async (versionGroup: 'scarlet-violet' | 'the-teal-mask') => (await (await dex.at(versionGroup)).learnsets.get('pikachu', { method: 'machine' }))!.records.map(r => ("machine" in r ? r.machine : undefined))[0];
    expect(await tm('the-teal-mask')).toBe('tm085');
    expect(await tm('scarlet-violet')).toBe('tm085');
    const dlc = await dex.at('the-teal-mask');
    expect(await dlc.machines.get('thunderbolt')).toBe('tm085');
    expect(await dlc.machines.get('surf')).toBeUndefined();
  });

  test('versionGroups lists the groups with data in version-groups order', async () => {
    const { dex } = make();
    expect(await dex.learnsets.versionGroups('pikachu')).toEqual(['gold-silver', 'scarlet-violet', 'champions']);
    expect(await dex.learnsets.versionGroups('nope')).toBeUndefined();
  });
  test('includeEvents flattens events with a generation and leaves them out otherwise', async () => {
    const { dex } = make();
    expect((await dex.learnsets.get('pikachu'))!.records.some(r => r.method === 'event')).toBe(false);
    const events = (await dex.learnsets.get('pikachu', { includeEvents: true, method: 'event' }))!.records;
    expect(events).toEqual([
      { move: 'thunderbolt', method: 'event', event: { forme: 'pikachu', index: 0 }, generation: 3 },
      { move: 'agility', method: 'event', event: { forme: 'pikachu', index: 0 }, generation: 3 },
      { move: 'surf', method: 'event', event: { forme: 'pikachu', index: 1 }, generation: 4 },
    ]);
  });
  test('moves.learners follows the group rules and events are optional', async () => {
    const { dex } = make();
    const all = await dex.moves.learners('thunderbolt');
    expect(all).toEqual({ versionGroup: 'scarlet-violet', formes: { machine: ['pikachu', 'pikachu-gmax'], 'level-up': ['raichu'] } });
    expect((await dex.moves.learners('thunderbolt', { method: 'machine', includeEvents: true }))).toEqual({ versionGroup: 'scarlet-violet', formes: { machine: ['pikachu', 'pikachu-gmax'] }, events: [{ forme: 'pikachu', index: 0 }] });
    expect(await (await dex.at('gold-silver')).moves.learners('thunderbolt')).toEqual({ versionGroup: 'gold-silver', formes: {} });
    expect(await dex.moves.learners('surf')).toEqual({ versionGroup: null, formes: {} });
    expect(await dex.moves.learners('nope')).toBeUndefined();
    expect(await code(dex.moves.learners('thunderbolt', { versionGroup: 'gold-silver' } as never))).toBe('bad-argument');
  });
});

describe('prevo egg moves', () => {
  const eggs = async (dex: ReturnType<typeof make>['dex'], forme: string, extra: object = {}) =>
    (await (await dex.at('gold-silver')).learnsets.get(forme, { method: 'egg', includePrevoEggMoves: true, ...extra }))!.records;

  test('adds ancestors egg moves with fromPrevo, nearest stage first', async () => {
    const { dex } = make();
    expect(await eggs(dex, 'raichu')).toEqual([
      { move: 'wish', method: 'egg', fromPrevo: ['pikachu', 'pichu'] },
      { move: 'splash', method: 'egg', fromPrevo: ['pikachu'] },
    ]);
  });
  test('incense-baby case: an evolved forme with egg rows of its own gets only the missing moves', async () => {
    const { dex } = make();
    expect(await eggs(dex, 'azumarill')).toEqual([
      { move: 'aqua-tail', method: 'egg' },
      { move: 'belly-drum', method: 'egg', fromPrevo: ['marill', 'azurill'] },
      { move: 'wish', method: 'egg', fromPrevo: ['azurill'] },
    ]);
  });
  test('the option never changes which group answers and a null default adds nothing', async () => {
    const { dex } = make();
    expect((await dex.learnsets.get('raichu', { includePrevoEggMoves: true }))?.versionGroup).toBe('legends-za');
    const none = make(f => { f['learnsets/pichu.json'] = { versionGroups: {} }; f['learnsets/pikachu.json'] = { versionGroups: {} }; f['learnsets/raichu.json'] = { versionGroups: {} }; });
    expect(await none.dex.learnsets.get('raichu', { includePrevoEggMoves: true })).toEqual({ forme: 'raichu', versionGroup: null, records: [] });
  });
  test('an explicit group where the forme has no data holds only the added records, and the method filters them', async () => {
    const { dex } = make();
    const records = await eggs(dex, 'raichu');
    expect(records.every(r => 'fromPrevo' in r)).toBe(true);
    expect(await eggs(dex, 'raichu', { method: 'light-ball-egg' })).toEqual([]);
    const plain = (await (await dex.at('gold-silver')).learnsets.get('raichu'))!.records;
    expect(plain).toEqual([]);
  });
  test('without the option nothing is added and events never come from prevos', async () => {
    const { dex } = make();
    expect((await (await dex.at('gold-silver')).learnsets.get('raichu', { includeEvents: true }))!.records).toEqual([]);
  });
});

describe('encounters', () => {
  test('one block per game in games.json order, never a bare list', async () => {
    const { dex } = make();
    const blocks = (await dex.encounters.forForme('pikachu'))!;
    expect(blocks.map(b => [b.game, b.coverage, b.encounters.length])).toEqual([['red', 'present', 1], ['yellow', 'none', 0], ['scarlet', 'partial', 1], ['violet', 'species-and-levels-shared', 0]]);
    expect(blocks[1]!.notes).toEqual([{ note: 'PokeAPI has no rows', cite: 'x' }]);
    expect(blocks[0]!.notes).toBeUndefined();
  });
  test('a wild-level game carries wildLevels, and other games do not; a game with encounter rows carries them when it sets wildLevels', async () => {
    const { dex, reader } = make();
    const blocks = (await dex.encounters.forForme('pikachu'))!;
    expect(blocks.map(b => b.wildLevels)).toEqual([undefined, undefined, [{ version: 'scarlet', forme: 'pikachu', minLevel: 8, maxLevel: 12 }], [{ version: 'violet', forme: 'pikachu', minLevel: 8, maxLevel: 12 }]]);
    expect(blocks[2]!.coverage).toBe('partial');
    expect(blocks[2]!.encounters).toHaveLength(1);
    expect((await dex.encounters.forSpecies('pikachu'))![3]!.wildLevels).toHaveLength(1);
    expect((await dex.encounters.forForme('raichu'))![3]!.wildLevels).toEqual([]);
    expect((await dex.encounters.forForme('raichu'))![2]!.wildLevels).toEqual([]);
    const red = make();
    await (await red.dex.at({ game: 'red' })).encounters.forForme('pikachu');
    expect(red.reader.reads.some(p => p.startsWith('indexes/forme-wild-levels/') || p.startsWith('indexes/forme-wild-zones/'))).toBe(false);
    expect(reader.reads.some(p => p === 'indexes/forme-wild-levels/pikachu.json')).toBe(true);
  });
  test('drops answer per forme and per species, and a view keeps the rows of its games', async () => {
    const { dex, reader } = make();
    expect((await dex.drops.forForme('pikachu'))!.map(d => [d.chance, d.alpha])).toEqual([[30, false], [100, true]]);
    expect(await dex.drops.forForme('raichu')).toEqual([]);
    expect(await dex.drops.forForme('nobody')).toBeUndefined();
    expect(await dex.drops.forSpecies('pikachu')).toHaveLength(2);
    expect(await dex.drops.forSpecies('nobody')).toBeUndefined();
    expect((await dex.drops.levelTiers()).map(t => t.item)).toEqual(['grit-dust', 'grit-gravel']);
    const view = await dex.at({ game: 'scarlet' });
    expect(await view.drops.forForme('pikachu')).toEqual([]);
    expect((await view.drops.levelTiers()).map(t => t.item)).toEqual(['grit-gravel']);
    expect(reader.reads).toContain('drop-tiers.json');
    await expect(dex.drops.forForme('pikachu', { nope: 1 } as never)).rejects.toThrow();
  });
  test('special gives the one-time rows of a forme, on a view only in its games, and no ordinary call reads them', async () => {
    const { dex, reader } = make();
    await dex.encounters.forForme('pikachu');
    await dex.formes.get('pikachu');
    expect(reader.reads.some(p => p.startsWith('indexes/forme-special-encounters/'))).toBe(false);
    expect((await dex.encounters.special('pikachu'))!.map(r => r.game)).toEqual(['red', 'scarlet']);
    expect((await (await dex.at({ game: 'scarlet' })).encounters.special('pikachu'))!.map(r => r.game)).toEqual(['scarlet']);
    expect(await dex.encounters.special('raichu')).toEqual([]);
    expect(await dex.encounters.special('nobody')).toBeUndefined();
  });
  test('raids and outbreaks give the rows of a forme, on a view only in its games, and no ordinary call reads them', async () => {
    const { dex, reader } = make();
    await dex.encounters.forForme('pikachu');
    expect(reader.reads.some(p => p.startsWith('indexes/forme-raids/') || p.startsWith('indexes/forme-event-outbreaks/'))).toBe(false);
    const scarlet = await dex.at({ game: 'scarlet' });
    expect((await dex.encounters.raids('pikachu'))!.map(r => r.game)).toEqual(['red', 'scarlet']);
    expect((await scarlet.encounters.raids('pikachu'))!.map(r => r.game)).toEqual(['scarlet']);
    expect((await (await dex.at({ game: 'red' })).encounters.outbreaks('pikachu'))).toEqual([]);
    expect(await dex.encounters.outbreaks('pikachu')).toHaveLength(1);
    expect(await dex.encounters.raids('raichu')).toEqual([]);
    expect(await dex.encounters.outbreaks('nobody')).toBeUndefined();
  });
  test('a wild-level game carries wildZones from the zone index, empty where the forme has none', async () => {
    const { dex, reader } = make();
    const blocks = (await dex.encounters.forForme('pikachu'))!;
    expect(blocks.map(b => b.wildZones)).toEqual([undefined, undefined, [], [{ version: 'violet', forme: 'pikachu', kind: 'wild-zone', zone: 'wild-zone-3' }]]);
    expect((await dex.encounters.forSpecies('pikachu'))![3]!.wildZones).toHaveLength(1);
    expect((await dex.encounters.forForme('raichu'))![3]!.wildZones).toEqual([]);
    expect(reader.reads.some(p => p === 'indexes/forme-wild-zones/pikachu.json')).toBe(true);
  });
  test('a game with wildPlaces carries its place rows, empty where the forme has none, and a game without the key carries none', async () => {
    const { dex, reader } = make();
    const blocks = (await dex.encounters.forForme('pikachu'))!;
    expect(blocks.map(b => b.wildPlaces)).toEqual([undefined, undefined, [
      { version: 'scarlet', forme: 'pikachu', location: 'pallet-town', kind: 'wild' },
      { version: 'scarlet', forme: 'pikachu', location: 'pallet-town', kind: 'fixed', level: 12 },
    ], undefined]);
    expect((await dex.encounters.forSpecies('pikachu'))![2]!.wildPlaces).toHaveLength(2);
    expect((await dex.encounters.forForme('raichu'))![2]!.wildPlaces).toEqual([]);
    expect(reader.reads.some(p => p === 'indexes/forme-wild-places/pikachu.json')).toBe(true);
    const red = make();
    await (await red.dex.at({ game: 'red' })).encounters.forForme('pikachu');
    expect(red.reader.reads.some(p => p.startsWith('indexes/forme-wild-places/'))).toBe(false);
  });
  test('a game option narrows, an unknown game is bad-argument, an unknown forme is undefined', async () => {
    const { dex } = make();
    expect((await (await dex.at({ game: 'scarlet' })).encounters.forForme('pikachu'))!.map(b => b.game)).toEqual(['scarlet']);
    expect(await code(dex.at({ game: 'nope' }))).toBe('bad-argument');
    expect(await code(dex.at('red'))).toBe('bad-argument');
    expect(await code(dex.encounters.forForme('pikachu', { game: 'red' } as never))).toBe('bad-argument');
    expect(await code((await dex.at({ game: 'red' })).encounters.forForme('pikachu', { game: 'red' } as never))).toBe('bad-argument');
    expect(await code(dex.species.get('pikachu', { versionGroup: 'red-blue' } as never))).toBe('bad-argument');
    expect(await dex.encounters.forForme('nope')).toBeUndefined();
    expect(await dex.encounters.forSpecies('nope')).toBeUndefined();
    expect((await dex.encounters.forForme('pichu'))!.every(b => b.encounters.length === 0)).toBe(true);
  });
  test('forSpecies merges the formes blocks and each encounter names its forme', async () => {
    const { dex } = make();
    const blocks = (await (await dex.at({ game: 'red' })).encounters.forSpecies('pikachu'))!;
    expect(blocks).toHaveLength(1);
    expect(blocks[0]!.encounters.map(e => e.forme)).toEqual(['pikachu']);
  });
});

describe('sprites', () => {
  const root = `https://raw.githubusercontent.com/PokeAPI/sprites/${SPRITE_COMMIT}/sprites/`;
  test('url builds from the table, the stem and the meta commit', async () => {
    const { dex } = make();
    expect(await dex.sprites.url('pikachu', { set: 'official-artwork', variant: 'front' })).toEqual({ url: `${root}pokemon/other/official-artwork/25.png`, set: 'official-artwork', variant: 'front' });
    expect((await dex.sprites.url('pikachu', { set: 'main', variant: 'front-female' }))?.url).toBe(`${root}pokemon/female/25f.png`);
  });
  test('an absent stem, set, variant, forme or appearance is undefined and nothing falls back', async () => {
    const { dex } = make();
    expect(await dex.sprites.url('pikachu', { set: 'official-artwork', variant: 'back' })).toBeUndefined();
    expect(await dex.sprites.url('pikachu', { set: 'nope', variant: 'front' })).toBeUndefined();
    expect(await dex.sprites.url('nope', { set: 'main', variant: 'front' })).toBeUndefined();
    expect(await dex.sprites.url({ forme: 'pikachu-cosplay', appearance: 'missing' }, { set: 'official-artwork', variant: 'front' })).toBeUndefined();
    expect(await dex.sprites.url('pichu', { set: 'main', variant: 'front' })).toBeUndefined();
    expect(await code(dex.sprites.url('pikachu', { set: 1 } as never))).toBe('bad-argument');
  });
  test('appearances: a default appearance is the forme, another has its own record', async () => {
    const { dex } = make();
    const front = { set: 'official-artwork', variant: 'front' } as const;
    expect((await dex.sprites.url({ forme: 'pikachu-cosplay', appearance: 'default' }, front))?.url).toContain('25-cosplay.png');
    expect((await dex.sprites.url({ forme: 'pikachu-cosplay', appearance: 'belle' }, front))?.url).toContain('25-belle.png');
  });
  test('first takes the first present entry of a caller-ordered tuple', async () => {
    const { dex } = make();
    const hit = await dex.sprites.first('pikachu', [{ set: 'home', variant: 'front' }, { set: 'official-artwork', variant: 'front-shiny' }, { set: 'main', variant: 'front' }]);
    expect(hit?.set).toBe('official-artwork');
    expect(hit?.variant).toBe('front-shiny');
    expect(await dex.sprites.first('pikachu', [{ set: 'home', variant: 'front' }])).toBeUndefined();
    expect(await code(dex.sprites.first('pikachu', [] as never))).toBe('bad-argument');
  });
  test('list returns every present entry and an item has one sprite', async () => {
    const { dex } = make();
    expect((await dex.sprites.list('pikachu')).map(e => ('set' in e ? `${e.set}/${e.variant}` : ''))).toEqual(['official-artwork/front', 'official-artwork/front-shiny', 'main/front', 'main/front-female']);
    expect(await dex.sprites.url({ item: 'poke-ball' })).toEqual({ url: `${root}items/poke-ball.png` });
    expect(await dex.sprites.url({ item: 'mystery' })).toBeUndefined();
    expect(await dex.sprites.url({ item: 'nope' })).toBeUndefined();
    expect(await dex.sprites.list({ item: 'poke-ball' })).toEqual([{ url: `${root}items/poke-ball.png` }]);
    expect(await dex.sprites.list('nope')).toEqual([]);
  });
  test('spriteBase replaces only the base', async () => {
    const { dex } = make(undefined, { spriteBase: 'https://cdn.test/s' });
    expect((await dex.sprites.url('pikachu', { set: 'official-artwork', variant: 'front' }))?.url).toBe('https://cdn.test/s/pokemon/other/official-artwork/25.png');
  });
  test('without a sprite commit in meta and no spriteBase the lookup is bad-data', async () => {
    const { dex } = make(f => { delete (f['meta.json'] as { sources: { sprites?: string } }).sources.sprites; });
    expect(await code(dex.sprites.url('pikachu', { set: 'main', variant: 'front' }))).toBe('bad-data');
  });
});

describe('evolution', () => {
  test('chain, evolvesInto and evolvesFrom, with appearance pairs', async () => {
    const { dex } = make();
    expect((await dex.evolution.chain('pikachu'))?.id).toBe('pichu');
    expect(await dex.evolution.chain('nope')).toBeUndefined();
    expect((await dex.evolution.evolvesInto('pikachu'))!.map(e => e.to.forme)).toEqual(['raichu']);
    expect((await dex.evolution.evolvesFrom('pikachu'))!.map(e => e.from.forme)).toEqual(['pichu']);
    expect((await dex.evolution.evolvesInto({ forme: 'pikachu', appearance: 'any' }))!.map(e => e.to.forme)).toEqual(['raichu']);
    expect(await dex.evolution.evolvesInto('raichu')).toEqual([]);
    expect(await dex.evolution.evolvesInto('nope')).toBeUndefined();
  });
  test('an edge that names an appearance matches only that appearance', async () => {
    const { dex } = make(f => {
      const chain = f['evolution-chains/pichu.json'] as { evolutions: { from: { forme: string; appearance?: string } }[] };
      chain.evolutions[1]!.from.appearance = 'belle';
    });
    expect(await dex.evolution.evolvesInto({ forme: 'pikachu', appearance: 'other' })).toEqual([]);
    expect(await dex.evolution.evolvesInto({ forme: 'pikachu', appearance: 'belle' })).toHaveLength(1);
    expect(await dex.evolution.evolvesInto('pikachu')).toHaveLength(1);
  });
});

describe('freezing, cache and loading', () => {
  test('results are deep-frozen', async () => {
    const { dex } = make();
    const species = (await dex.species.get('pikachu'))!;
    expect(Object.isFrozen(species)).toBe(true);
    expect(Object.isFrozen(species.formes)).toBe(true);
    const set = (await dex.learnsets.get('pikachu'))!;
    expect(Object.isFrozen(set)).toBe(true);
    expect(Object.isFrozen(set.records)).toBe(true);
    expect(Object.isFrozen(set.records[0])).toBe(true);
    expect(Object.isFrozen(await dex.encounters.forForme('pikachu'))).toBe(true);
    expect(() => { (species as { name: string }).name = 'x'; }).toThrow();
    const row = (await dex.species.list())[0]!;
    expect(Object.isFrozen(row)).toBe(true);
    expect(() => structuredClone(species)).not.toThrow();
  });
  test('parsed files are cached and concurrent loads share one read', async () => {
    const { dex, reader } = make();
    await Promise.all([dex.species.get('pikachu'), dex.species.get('pikachu'), dex.species.get('raichu')]);
    await dex.species.get('pikachu');
    expect(reader.reads.filter(p => p === 'species/pikachu.json')).toHaveLength(1);
    expect(reader.reads.filter(p => p === 'meta.json')).toHaveLength(1);
    expect(reader.reads.filter(p => p === 'species/index.json')).toHaveLength(1);
  });
  test('a missing optional file is read once, and again with cache: false or after clearCache', async () => {
    const missing = 'indexes/forme-encounters/raichu.json';
    const { dex, reader } = make();
    await dex.encounters.forForme('raichu');
    await dex.encounters.forForme('raichu');
    expect(reader.reads.filter(p => p === missing)).toHaveLength(1);
    dex.clearCache();
    await dex.encounters.forForme('raichu');
    expect(reader.reads.filter(p => p === missing)).toHaveLength(2);
    const off = make(undefined, { cache: false });
    await off.dex.encounters.forForme('raichu');
    await off.dex.encounters.forForme('raichu');
    expect(off.reader.reads.filter(p => p === missing)).toHaveLength(2);
  });
  test('cache: false rereads but concurrent loads still share', async () => {
    const { dex, reader } = make(undefined, { cache: false });
    await Promise.all([dex.species.get('pikachu'), dex.species.get('pikachu')]);
    const first = reader.reads.filter(p => p === 'species/pikachu.json').length;
    expect(first).toBe(1);
    await dex.species.get('pikachu');
    expect(reader.reads.filter(p => p === 'species/pikachu.json').length).toBeGreaterThan(first);
  });
  test('clearCache drops everything, meta included', async () => {
    const { dex, reader } = make();
    await dex.species.get('pikachu');
    dex.clearCache();
    await dex.species.get('pikachu');
    expect(reader.reads.filter(p => p === 'meta.json')).toHaveLength(2);
    expect(reader.reads.filter(p => p === 'species/pikachu.json')).toHaveLength(2);
  });
  test('an in-flight load finishes for its caller but is not stored after clearCache', async () => {
    let release!: () => void;
    const delay = new Promise<void>(r => { release = r; });
    const reader = fixtureReader({ delay });
    const dex = createClient(() => reader);
    const pending = dex.meta();
    await Promise.resolve();
    dex.clearCache();
    release();
    expect((await pending).dataVersion).toBe('fixture-1');
    expect(reader.reads).toEqual(['meta.json']);
    await dex.meta();
    expect(reader.reads).toEqual(['meta.json', 'meta.json']);
  });
  test('failed loads are not cached', async () => {
    let fail = true;
    const inner = fixtureReader();
    const dex = createClient(() => ({ read: async (p: string) => { if (fail && p === 'species/index.json') throw new Error('net down'); return inner.read(p); } }));
    expect(await code(dex.species.get('pikachu'))).toBe('load-failed');
    fail = false;
    expect((await dex.species.get('pikachu'))?.id).toBe('pikachu');
  });
  test('invalid JSON is bad-data with the path and a reader error is load-failed with a cause', async () => {
    const bad = createClient(() => ({ read: async (p: string) => (p === 'meta.json' ? '{' : undefined) }));
    try { await bad.meta(); throw new Error('no'); } catch (e) { expect((e as PkdexError).code).toBe('bad-data'); expect((e as PkdexError).path).toBe('meta.json'); }
    const boom = new Error('disk');
    const broken = createClient(() => ({ read: async () => { throw boom; } }));
    try { await broken.meta(); throw new Error('no'); } catch (e) { expect((e as PkdexError).code).toBe('load-failed'); expect((e as PkdexError).cause).toBe(boom); }
  });
  test('a schemaVersion mismatch rejects every call', async () => {
    const { dex } = make(f => { (f['meta.json'] as { schemaVersion: number }).schemaVersion = SCHEMA_VERSION + 1; });
    expect(await code(dex.species.get('pikachu'))).toBe('schema-mismatch');
    expect(await code(dex.meta())).toBe('schema-mismatch');
    expect(await code(dex.types.list())).toBe('schema-mismatch');
  });
  test('another dataVersion of the same schema is allowed and meta exposes it', async () => {
    const { dex } = make();
    expect((await dex.meta()).dataVersion).toBe('fixture-1');
  });
  test('isId tests the pattern without I/O', () => {
    const { dex, reader } = make();
    expect(dex.isId('pikachu')).toBe(true);
    expect(dex.isId('mr-mime')).toBe(true);
    for (const v of ['Pikachu', '25', '-', 'a--b', '', 3, null]) expect(dex.isId(v)).toBe(false);
    expect(reader.reads).toEqual([]);
  });
});

describe('abort', () => {
  test('an aborted signal rejects with its reason before any I/O', async () => {
    const { dex, reader } = make();
    const c = new AbortController();
    c.abort(new Error('stop'));
    await expect(dex.species.get('pikachu', { signal: c.signal })).rejects.toThrow('stop');
    expect(reader.reads).toEqual([]);
  });
  test('an abort during a load rejects that call and never cancels the shared load', async () => {
    let release!: () => void;
    const delay = new Promise<void>(r => { release = r; });
    const reader = fixtureReader({ delay });
    const dex = createClient(() => reader);
    const c = new AbortController();
    const aborted = dex.species.get('pikachu', { signal: c.signal });
    const other = dex.species.get('pikachu');
    await Promise.resolve();
    c.abort(new Error('stop'));
    await expect(aborted).rejects.toThrow('stop');
    release();
    expect((await other)?.id).toBe('pikachu');
    expect(reader.reads.filter(p => p === 'species/pikachu.json')).toHaveLength(1);
  });
});
