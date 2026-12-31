import type { Dataset } from '../../scripts/ids/integrity.ts';
import { sourceIds } from '../../scripts/ids/sourceIds.ts';

const stats = { hp: 1, atk: 1, def: 1, spa: 1, spd: 1, spe: 1 };
const base = (id: string) => ({ id, name: id, sourceIds: sourceIds(id), introducedIn: 1 });

/** A small dataset that passes `checkIntegrity`, with one record of each referenced kind. */
export function clean(): Dataset {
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
    chains: [{ id: 'burmy', species: ['burmy'], evolutions: [{ from: { forme: 'burmy', appearance: 'plant' }, to: { forme: 'burmy' }, methods: [{ event: 'level-up', conditions: [{ kind: 'heldItem', item: 'potion' }], recordedIn: ['diamond-pearl'], isDefault: true }], absentIn: [] }] }],
    pokedexes: [{ ...base('sinnoh'), versionGroups: ['diamond-pearl'], isMainSeries: true, entries: [{ species: 'burmy', number: 1 }] }],
    locations: [{ id: 'route-1', name: 'Route 1', sourceIds: sourceIds('route-1'), areas: ['route-1-area'] }],
    locationAreas: [{ id: 'route-1-area', name: 'Route 1', sourceIds: sourceIds('route-1-area'), location: 'route-1', encounters: [{ version: 'diamond', forme: 'burmy', appearance: 'sandy', method: 'walk', conditions: [], minLevel: 2, maxLevel: 4, rate: 10 }] }],
    games: [{ id: 'diamond', name: 'Diamond', sourceIds: sourceIds('diamond'), versionGroup: 'diamond-pearl', encounterCoverage: { status: 'present' }, heldItemCoverage: { status: 'present' }, trainerCoverage: { status: 'none' } }],
    versionGroups: [{ id: 'diamond-pearl', name: 'Diamond and Pearl', sourceIds: sourceIds('diamond-pearl'), generation: 4, versions: ['diamond'], pokedexes: ['sinnoh'], pokedexCoverage: 'present' }],
    machines: { 'diamond-pearl': { 'cut': 'tm70' } },
  } as unknown as Dataset;
}
