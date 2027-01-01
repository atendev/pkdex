import type { DataReader } from '../../src/source.ts';
import { SCHEMA_VERSION } from '../../src/generated/version.ts';

const sid = (name: string) => ({ showdown: name.replace(/-/g, ''), pokeapi: name });
const head = (id: string, name = id[0]!.toUpperCase() + id.slice(1)) => ({ id, name, sourceIds: sid(id) });

const speciesRow = (id: string, num: number, formes: string[], extra: object = {}) => ({ ...head(id), num, introducedIn: 1, formes, ...extra });
const formeRow = (id: string, species: string, extra: object = {}) => ({
  ...head(id), species, introducedIn: 1, kind: 'default', battleOnly: false, types: ['electric'], abilities: ['static'], availability: 'standard', ...extra,
});
const speciesRecord = (id: string, num: number, formes: string[]) => ({ ...head(id), introducedIn: 1, num, category: 'Mouse', catchRate: 190, baseFriendship: 50, growthRate: 'medium-fast', eggGroups: ['field'], hatchCycles: 10, genderRatio: { female: 0.5 }, color: 'yellow', shape: 'quadruped', formes });
const formeRecord = (id: string, species: string, extra: object = {}) => ({ ...formeRow(id, species), formeName: id, baseStats: { hp: 35, atk: 55, def: 40, spa: 50, spd: 50, spe: 90 }, abilities: { '0': 'static' }, ...extra });

/** Species: `[id, num, formes, forme overrides]`. */
const SPECIES: [string, number, string[], Record<string, object>][] = [
  ['pichu', 172, ['pichu'], {}],
  ['pikachu', 25, ['pikachu', 'pikachu-gmax', 'pikachu-cosplay'], {
    'pikachu-gmax': { kind: 'gmax', battleOnly: true, availability: 'unobtainable', revertsTo: ['pikachu'], learnsetFrom: ['pikachu'] },
    'pikachu-cosplay': { appearances: [{ id: 'default', name: 'Default', sourceIds: { showdown: 'pikachucosplay', pokeapi: 'pikachu-cosplay' } }, { id: 'belle', name: 'Belle', sourceIds: { showdown: 'pikachubelle', pokeapi: 'pikachu-belle' } }], defaultAppearance: 'default' },
    pikachu: { events: [{ generation: 3, level: 70, moves: ['thunderbolt', 'agility'] }, { generation: 4, level: 10, moves: ['surf'] }] },
  }],
  ['raichu', 26, ['raichu'], {}],
  ['azurill', 298, ['azurill'], {}],
  ['marill', 183, ['marill'], {}],
  ['azumarill', 184, ['azumarill'], {}],
];

const CHAINS: Record<string, { species: string[]; edges: [string, string][] }> = {
  pichu: { species: ['pichu', 'pikachu', 'raichu'], edges: [['pichu', 'pikachu'], ['pikachu', 'raichu']] },
  azurill: { species: ['azurill', 'marill', 'azumarill'], edges: [['azurill', 'marill'], ['marill', 'azumarill']] },
};

const method = (event: string) => ({ event, conditions: [], recordedIn: [], isDefault: true });

const MOVES = [
  ['thunderbolt', 'electric', 'special', 90, 100, 15, ['contact-free']],
  ['agility', 'psychic', 'status', undefined, 'always', 30, []],
  ['surf', 'water', 'special', 90, 100, 15, []],
  ['belly-drum', 'normal', 'status', undefined, 'always', 10, []],
  ['wish', 'normal', 'status', undefined, 'always', 10, []],
  ['aqua-tail', 'water', 'physical', 90, 90, 10, []],
  ['splash', 'normal', 'status', undefined, 'always', 40, []],
] as const;

const GAMES = {
  red: { ...head('red'), versionGroup: 'red-blue', encounterCoverage: { status: 'present' }, heldItemCoverage: { status: 'absent' } },
  yellow: { ...head('yellow'), versionGroup: 'red-blue', encounterCoverage: { status: 'none', notes: [{ note: 'PokeAPI has no rows', cite: 'x' }] }, heldItemCoverage: { status: 'absent' } },
  scarlet: { ...head('scarlet'), versionGroup: 'scarlet-violet', encounterCoverage: { status: 'partial', wildLevels: 'shared', wildPlaces: true }, heldItemCoverage: { status: 'not-in-sources' } },
  violet: { ...head('violet'), versionGroup: 'scarlet-violet', encounterCoverage: { status: 'species-and-levels-shared', notes: [{ note: 'Wild file shared by both versions', cite: 'y' }] }, heldItemCoverage: { status: 'not-in-sources' } },
};

export const SPRITE_COMMIT = 'abc123';
const FILES: Record<string, unknown> = {
  'meta.json': { schemaVersion: SCHEMA_VERSION, dataVersion: 'fixture-1', generatedAt: '2026-01-01T00:00:00.000Z', sources: { pkmn: {}, pokeapi: 'x', sprites: SPRITE_COMMIT }, trust: {}, counts: {} },
  'renames.json': { species: { 'old-pikachu': 'pikachu' }, moves: { 'old-surf': 'surf' }, 'version-groups': { 'old-sv': 'scarlet-violet' }, formes: { 'old-gmax': 'pikachu-gmax' } },
  'types.json': { electric: { ...head('electric'), damageRelations: {} }, water: head('water'), normal: head('normal') },
  'natures.json': { hardy: head('hardy') },
  'games.json': GAMES,
  'version-groups.json': Object.fromEntries(['red-blue', 'gold-silver', 'ruby-sapphire', 'scarlet-violet', 'legends-za', 'champions'].map(id => [id, { ...head(id), generation: 1, versions: [], pokedexes: [], pokedexCoverage: 'present' }])),
  'generations.json': { 1: { id: 1, name: 'Generation I', versionGroups: ['red-blue'] } },
  'learn-methods.json': Object.fromEntries(['level-up', 'machine', 'egg', 'light-ball-egg'].map(id => [id, { id, name: id }])),
  'cooking/curries.json': { versionGroups: ['sword-shield'], curries: [{ number: 1, name: 'Curry' }] },
  'eateries/juice-shoppe.json': { versionGroups: ['x-y'], juices: [{ id: 'red-juice', name: 'Red Juice' }] },
  'side-features/pokemon-amie.json': { versionGroups: ['x-y', 'omega-ruby-alpha-sapphire'], actions: [{ action: 'talk' }, { action: 'contest', versionGroups: ['omega-ruby-alpha-sapphire'] }] },
  'side-features/poke-pelago.json': { versionGroups: ['sun-moon', 'ultra-sun-ultra-moon'], islands: [] },
  'side-features/petting.json': { versionGroups: ['x-y', 'sun-moon'], highFives: [{ forme: 'pikachu' }, { forme: 'ralts', versionGroups: ['omega-ruby-alpha-sapphire', 'sun-moon'] }, { forme: 'latias', versionGroups: ['omega-ruby-alpha-sapphire'] }] },
  'side-features/affection-messages.json': { messages: [{ id: 'any' }, { id: 'sun', versionGroups: ['sun-moon'] }] },
  'machines.json': { 'scarlet-violet': { thunderbolt: 'tm085' } },
  'species/index.json': SPECIES.map(([id, num, formes]) => speciesRow(id, num, formes, id === 'pichu' ? { tags: ['baby'] } : {})),
  'formes/index.json': SPECIES.flatMap(([, , formes, extra]) => formes.map(f => formeRow(f, SPECIES.find(s => s[2].includes(f))![0], extra[f] ?? {}))).map(r => {
    const { events, appearances, defaultAppearance, learnsetFrom, revertsTo, ...index } = r as Record<string, unknown> & { appearances?: { id: string; sourceIds: object }[] };
    return appearances === undefined ? index : { ...index, appearances: appearances.map(a => ({ id: a.id, sourceIds: a.sourceIds })) };
  }),
  'indexes/forme-species.json': Object.fromEntries(SPECIES.flatMap(([id, , formes]) => formes.map(f => [f, id]))),
  'indexes/species-chain.json': Object.fromEntries(Object.entries(CHAINS).flatMap(([root, c]) => c.species.map(s => [s, root]))),
  'indexes/species-pokedexes.json': { pikachu: [['kanto', 25], ['national', 25], ['paldea', 74]] },
  'moves/index.json': MOVES.map(([id, type, category, power, accuracy, pp, flags]) => ({ ...head(id), introducedIn: 1, type, category, ...(power ? { power } : {}), accuracy, pp, flags })),
  'items/index.json': [{ ...head('poke-ball', 'Poké Ball'), category: 'standard-balls', pocket: 'pokeballs' }, { ...head('tm085'), category: 'all-machines', pocket: 'machines', availability: 'standard' }, { ...head('mystery'), category: 'misc', pocket: 'misc' }],
  'items/poke-ball.json': { ...head('poke-ball', 'Poké Ball'), category: 'standard-balls', pocket: 'pokeballs', sprites: { default: 'poke-ball' } },
  'items/tm085.json': { ...head('tm085'), category: 'all-machines', pocket: 'machines', availability: 'standard' },
  'items/mystery.json': { ...head('mystery'), category: 'misc', pocket: 'misc' },
  'abilities/index.json': [{ ...head('static'), introducedIn: 3, flags: [] }],
  'abilities/static.json': { ...head('static'), introducedIn: 3, flags: [] },
  'pokedexes/index.json': [{ ...head('national'), versionGroups: ['red-blue'] }],
  'pokedexes/national.json': { ...head('national'), versionGroups: ['red-blue'], entries: [] },
  'locations/index.json': [{ ...head('pallet-town'), region: 'kanto' }],
  'locations/pallet-town.json': { ...head('pallet-town'), region: 'kanto', areas: ['pallet-town-area'] },
  'location-areas/index.json': [{ ...head('pallet-town-area'), location: 'pallet-town' }],
  'location-areas/pallet-town-area.json': { ...head('pallet-town-area'), location: 'pallet-town', encounters: [] },
  'evolution-chains/index.json': Object.entries(CHAINS).map(([id, c]) => ({ ...head(id), species: c.species })),
  'indexes/move-learners/thunderbolt.json': { versionGroups: { 'scarlet-violet': { machine: ['pikachu', 'pikachu-gmax'], 'level-up': ['raichu'] } }, events: [['pikachu', 0]] },
  'indexes/forme-encounters/pikachu.json': [
    { version: 'red', forme: 'pikachu', method: 'walk', conditions: [], minLevel: 3, maxLevel: 5, rate: 10, area: 'pallet-town-area', location: 'pallet-town' },
    { version: 'scarlet', forme: 'pikachu', method: 'walk', conditions: [], minLevel: 20, maxLevel: 22, rate: 5, area: 'pallet-town-area', location: 'pallet-town' },
  ],
  'indexes/forme-encounters/raichu.json': [{ version: 'red', forme: 'raichu', method: 'gift', conditions: [], minLevel: 30, maxLevel: 30, rate: 100, area: 'pallet-town-area', location: 'pallet-town' }],
  'indexes/forme-wild-levels/pikachu.json': [{ version: 'scarlet', forme: 'pikachu', minLevel: 8, maxLevel: 12 }, { version: 'violet', forme: 'pikachu', minLevel: 8, maxLevel: 12 }],
  'indexes/forme-wild-places/pikachu.json': [
    { version: 'scarlet', forme: 'pikachu', location: 'pallet-town', kind: 'wild' },
    { version: 'scarlet', forme: 'pikachu', location: 'pallet-town', kind: 'fixed', level: 12 },
    { version: 'violet', forme: 'pikachu', location: 'pallet-town', kind: 'wild' },
  ],
  'indexes/forme-raids/pikachu.json': [{ game: 'red', forme: 'pikachu', kind: 'tera', minLevel: 75, maxLevel: 75 }, { game: 'scarlet', forme: 'pikachu', kind: 'tera', minLevel: 75, maxLevel: 75 }],
  'indexes/forme-event-outbreaks/pikachu.json': [{ game: 'scarlet', forme: 'pikachu', minLevel: 10, maxLevel: 20 }],
  'indexes/forme-special-encounters/pikachu.json': [{ game: 'red', forme: 'pikachu', kind: 'gift', level: 5 }, { game: 'scarlet', forme: 'pikachu' }],
  'indexes/forme-drops/pikachu.json': [
    { version: 'legends-arceus', forme: 'pikachu', item: 'oran-berry', chance: 30, alpha: false },
    { version: 'legends-arceus', forme: 'pikachu', item: 'oran-berry', chance: 100, alpha: true },
  ],
  'drop-tiers.json': [{ version: 'legends-arceus', minLevel: 15, item: 'grit-dust', chance: 20 }, { version: 'scarlet', minLevel: 30, item: 'grit-gravel', chance: 25 }],
  'indexes/forme-wild-zones/pikachu.json': [{ version: 'violet', forme: 'pikachu', kind: 'wild-zone', zone: 'wild-zone-3' }],
  'sprites/pikachu.json': {
    species: 'pikachu',
    formes: {
      pikachu: { stem: '25', sets: { 'official-artwork': ['front', 'front-shiny'], main: ['front', 'front-female'] }, stems: { main: { 'front-female': '25f' } } },
      'pikachu-gmax': { stem: '25-gmax', sets: { 'official-artwork': ['front'] } },
      'pikachu-cosplay': { stem: '25-cosplay', sets: { 'official-artwork': ['front'] } },
    },
    appearances: [{ forme: 'pikachu-cosplay', appearance: 'belle', stem: '25-belle', sets: { 'official-artwork': ['front'] } }],
  },
  'learnsets/pichu.json': { versionGroups: { 'gold-silver': { egg: ['wish'] }, 'scarlet-violet': { 'level-up': [['thunder-shock', 1, 1]] } } },
  'learnsets/pikachu.json': {
    versionGroups: {
      'scarlet-violet': { 'level-up': [['thunderbolt', 1, 1], ['agility', 0, 2], 'splash'], machine: ['thunderbolt'] },
      'gold-silver': { egg: ['wish', 'splash'], 'level-up': [['thunderbolt', 20, 3]] },
      champions: { 'level-up': [['agility', 5, 1]] },
    },
  },
  'learnsets/pikachu-gmax.json': { versionGroups: { 'scarlet-violet': { 'level-up': [['thunderbolt', 1, 1], ['agility', 0, 2], 'splash'], machine: ['thunderbolt'] } }, borrowedFrom: { 'scarlet-violet': ['pikachu'] } },
  'learnsets/raichu.json': { versionGroups: { 'legends-za': { 'level-up': [['thunderbolt', 1, 1]] } } },
  'learnsets/azurill.json': { versionGroups: { 'gold-silver': { egg: ['belly-drum', 'wish'] } } },
  'learnsets/marill.json': { versionGroups: { 'gold-silver': { egg: ['belly-drum', 'aqua-tail'] } } },
  'learnsets/azumarill.json': { versionGroups: { 'gold-silver': { egg: ['aqua-tail'], 'level-up': [['surf', 10, 1]] } } },
};

for (const [id, num, formes, extra] of SPECIES) {
  FILES[`species/${id}.json`] = { species: speciesRecord(id, num, formes), formes: formes.map(f => formeRecord(f, id, extra[f] ?? {})) };
}
for (const [id, chain] of Object.entries(CHAINS)) {
  FILES[`evolution-chains/${id}.json`] = {
    id, species: chain.species,
    evolutions: chain.edges.map(([from, to]) => ({ from: { forme: from }, to: { forme: to }, methods: [method('level-up')], absentIn: [] })),
  };
}
for (const [id, , , ] of MOVES.map(m => [m[0]])) FILES[`moves/${id}.json`] = { ...MOVES.map(([i, type, category, power, accuracy, pp, flags]) => ({ ...head(i), type, category, ...(power ? { power } : {}), accuracy, pp, flags })).find(m => m.id === id), effect: 'x' };

export type Files = Record<string, unknown>;
export const fixtureFiles = (): Files => structuredClone(FILES);

export interface Counting extends DataReader {
  reads: string[];
}

/** An in-memory reader over the fixture tree. `edit` changes the tree first, `delay` slows every read. */
export function fixtureReader(options: { edit?: (files: Files) => void; delay?: Promise<unknown> } = {}): Counting {
  const files = fixtureFiles();
  options.edit?.(files);
  const reads: string[] = [];
  return {
    reads,
    async read(path) {
      reads.push(path);
      if (options.delay) await options.delay;
      if (!(path in files)) return undefined;
      const v = files[path];
      return typeof v === 'string' ? v : JSON.stringify(v);
    },
  };
}
