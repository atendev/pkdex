import { describe, expect, test } from 'bun:test';
import { checkIntegrity, type Dataset } from '../../scripts/ids/integrity.ts';
import { checkUniquePokeapiIds, sourceIds } from '../../scripts/ids/sourceIds.ts';

const stats = { hp: 1, atk: 1, def: 1, spa: 1, spd: 1, spe: 1 };
const base = (id: string) => ({ id, name: id, sourceIds: sourceIds(id), introducedIn: 1 });

function clean(): Dataset {
  return {
    species: [{ ...base('burmy'), num: 412, category: 'Bagworm', catchRate: 120, baseFriendship: 70, growthRate: 'medium-fast', eggGroups: ['bug'], hatchCycles: 15, genderRatio: { female: 4 }, color: 'gray', shape: 'ball', formes: ['burmy'] }],
    formes: [{
      ...base('burmy'), species: 'burmy', formeName: '', kind: 'default', types: ['bug'], baseStats: stats, abilities: { '0': 'shed-skin' }, height: 0.2,
      availability: 'standard', appearances: [{ id: 'plant', name: 'Plant' }, { id: 'sandy', name: 'Sandy' }], defaultAppearance: 'plant',
    }],
    moves: [{ ...base('tackle'), num: 33, availability: 'standard', type: 'normal', category: 'physical', accuracy: 100, pp: 35, priority: 0, target: 'normal', flags: [] }],
    abilities: [{ ...base('shed-skin'), num: 61, availability: 'standard', flags: [] }],
    items: [{ ...base('potion'), category: 'healing', pocket: 'medicine' }],
    types: [{ ...base('bug'), damageTaken: {} }, { ...base('normal'), damageTaken: {} }],
    natures: [],
    learnsets: [{ forme: 'burmy', learns: [{ move: 'tackle', method: 'level-up', versionGroup: 'diamond-pearl', level: 1 }] }],
    chains: [{ id: 'burmy', species: ['burmy'], evolutions: [{ from: { forme: 'burmy', appearance: 'plant' }, to: { forme: 'burmy' }, methods: [{ event: 'level-up', conditions: [{ kind: 'heldItem', item: 'potion' }], versionGroups: ['diamond-pearl'], current: true }] }] }],
    pokedexes: [{ ...base('sinnoh'), versionGroups: ['diamond-pearl'], isMainSeries: true, entries: [{ species: 'burmy', number: 1 }] }],
    locations: [{ id: 'route-1', name: 'Route 1', sourceIds: sourceIds('route-1'), areas: ['route-1-area'] }],
    locationAreas: [{ id: 'route-1-area', name: 'Route 1', sourceIds: sourceIds('route-1-area'), location: 'route-1', encounters: [{ version: 'diamond', forme: 'burmy', appearance: 'sandy', method: 'walk', conditions: [], minLevel: 2, maxLevel: 4, rate: 10 }] }],
    games: [{ id: 'diamond', name: 'Diamond', sourceIds: sourceIds('diamond'), versionGroup: 'diamond-pearl', encounterCoverage: { status: 'present' } }],
    versionGroups: [{ id: 'diamond-pearl', name: 'Diamond and Pearl', sourceIds: sourceIds('diamond-pearl'), generation: 4, versions: ['diamond'], pokedexes: ['sinnoh'], pokedexCoverage: 'present' }],
    machines: { 'diamond-pearl': { 'cut': 'tm70' } },
  } as unknown as Dataset;
}

describe('checkIntegrity', () => {
  test('a consistent dataset has no errors', () => {
    expect(checkIntegrity({ ...clean(), machines: {} })).toEqual([]);
  });

  test('machines name version groups, moves and items that exist', () => {
    expect(checkIntegrity(clean())).toEqual(['machines diamond-pearl: move cut does not exist', 'machines diamond-pearl: item tm70 does not exist']);
  });

  test('reports every failure at once, each naming its record', () => {
    const d = clean();
    const f = d.formes[0] as any;
    f.types = ['bug', 'nope-type'];
    f.abilities = { '0': 'nope-ability' };
    f.defaultAppearance = 'gone';
    (d.moves[0] as any).type = 'nope-type';
    (d.learnsets[0] as any).learns[0].move = 'nope-move';
    (d.chains[0] as any).evolutions[0].to = { forme: 'burmy', appearance: 'trash' };
    (d.chains[0] as any).evolutions[0].methods[0].conditions = [{ kind: 'heldItem', item: 'nope-item' }];
    (d.pokedexes[0] as any).entries[0].species = 'nope-species';
    (d.locationAreas[0] as any).location = 'nope-location';
    (d.games[0] as any).versionGroup = 'nope-group';
    d.machines = {};
    const errors = checkIntegrity(d);
    expect(errors).toEqual(expect.arrayContaining([
      'forme burmy: type nope-type does not exist',
      'forme burmy: ability nope-ability does not exist',
      'forme burmy: defaultAppearance gone is not an appearance',
      'move tackle: type nope-type does not exist',
      'learnset burmy: move nope-move does not exist',
      'chain burmy to: burmy has no appearance trash',
      'chain burmy: item nope-item does not exist',
      'pokedex sinnoh: species nope-species does not exist',
      'area route-1-area: location nope-location does not exist',
      'game diamond: version group nope-group does not exist',
    ]));
    expect(errors.length).toBeGreaterThanOrEqual(10);
  });

  test('species must list its default forme first and formes must belong to a species', () => {
    const d = clean();
    (d.species[0] as any).formes = ['burmy-sandy'];
    (d.formes[0] as any).species = 'wormadam';
    const errors = checkIntegrity({ ...d, machines: {} });
    expect(errors).toContain('species burmy: forme burmy-sandy does not exist');
    expect(errors).toContain('species burmy: first forme is burmy-sandy, not the default forme burmy');
    expect(errors).toContain('forme burmy: species wormadam does not exist');
    expect(errors).toContain('forme burmy: ID is neither its species ID nor starts with wormadam-');
  });

  test('an encounter naming an appearance the forme lacks fails', () => {
    const d = clean();
    (d.locationAreas[0] as any).encounters[0].appearance = 'trash';
    expect(checkIntegrity({ ...d, machines: {} })).toEqual(['area route-1-area: burmy has no appearance trash']);
  });
});

describe('checkUniquePokeapiIds', () => {
  test('flags two records sharing a PokeAPI name, except split targets', () => {
    const rows = [
      { id: 'a', sourceIds: sourceIds('a', 'shared') },
      { id: 'b', sourceIds: sourceIds('b', 'shared') },
      { id: 'c', sourceIds: sourceIds('c') },
    ];
    expect(checkUniquePokeapiIds('forme', rows)).toEqual(['forme: a and b share sourceIds.pokeapi shared']);
    expect(checkUniquePokeapiIds('forme', rows, new Set(['b']))).toEqual([]);
  });
});
