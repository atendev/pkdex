export type As<T> = { __brand: T };

// Slugs
export type SlugId = string & As<'SlugId'>;
export type GameId = SlugId & As<'GameId'>;
export type SpeciesId = SlugId & As<'SpeciesId'>;
export type MoveId = SlugId & As<'MoveId'>;
export type ItemId = SlugId & As<'ItemId'>;
export type AbilityId = SlugId & As<'AbilityId'>;
export type EvolutionChainId = SlugId & As<'EvolutionChainId'>;
export type LocationId = SlugId & As<'LocationId'>;
export type NatureId = SlugId & As<'NatureId'>;
export type TypeId = SlugId & As<'TypeId'>;
export type PokedexId = SlugId & As<'PokedexId'>;

// Typed Strings
export type SpeciesName = string & As<'SpeciesName'>;
export type GameName = string & As<'GameName'>;
export type MoveName = string & As<'MoveName'>;
export type ItemName = string & As<'ItemName'>;
export type AbilityName = string & As<'AbilityName'>;
export type LocationName = string & As<'LocationName'>;

export type StatKey = 'hp' | 'attack' | 'defense' | 'specialAttack' | 'specialDefense' | 'speed' | 'accuracy' | 'evasion';

export type Generation = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type Region = 'Kanto' | 'Johto' | 'Hoenn' | 'Sinnoh' | 'Unova' | 'Kalos' | 'Alola' | 'Galar' | 'Hisui' | 'Paldea';

export const REGION_MAP: Record<string, Region> = {
  'kanto':  'Kanto',
  'johto':  'Johto',
  'hoenn':  'Hoenn',
  'sinnoh': 'Sinnoh',
  'unova':  'Unova',
  'kalos':  'Kalos',
  'alola':  'Alola',
  'galar':  'Galar',
  'hisui':  'Hisui',
  'paldea': 'Paldea',
};

export type PokemonType =
  'Normal' | 'Fighting' | 'Flying' | 'Poison' | 'Ground' | 'Rock' | 'Bug' | 'Ghost' | 'Steel' |
  'Fire' | 'Water' | 'Grass' | 'Electric' | 'Psychic' | 'Ice' | 'Dragon' | 'Dark' | 'Fairy' | '???' |
  'Stellar';

export type EggGroup =
  'Monster' | 'Fairy' | 'Human-Like' | 'Field' | 'Flying' | 'Dragon' | 'Bug' | 'Water 1' | 'Water 2' | 'Water 3' |
  'Grass' | 'Amorphous' | 'Mineral' | 'Ditto' | 'Fairy' | 'Undiscovered';

export type GrowthRate =
  "Erratic" | "Fast" | "Medium Fast" | "Medium Slow" | "Slow" | "Fluctuating";

export type FormeType =
  | 'base'
  | 'regional'
  | 'mega'
  | 'primal'
  | 'gmax'
  | 'battle-only' // aegislash-blade, necrozma-dawn-wings, etc
  | 'totem'
  | 'cosmetic'
  | 'gender'
  | 'origin'
  | 'other';

export type VersionGroupName = 'red-blue' | 'yellow' | 'gold-silver' | 'crystal' | 'ruby-sapphire' | 'emerald' | 'firered-leafgreen' | 'diamond-pearl' | 'platinum' | 'heartgold-soulsilver' | 'black-white' | 'colosseum' | 'xd' | 'black-2-white-2' | 'x-y' | 'omega-ruby-alpha-sapphire' | 'sun-moon' | 'ultra-sun-ultra-moon' | 'lets-go-pikachu-lets-go-eevee' | 'sword-shield' | 'the-isle-of-armor' | 'the-crown-tundra' | 'brilliant-diamond-shining-pearl' | 'legends-arceus' | 'scarlet-violet' | 'the-teal-mask' | 'the-indigo-disk' | 'red-green-japan' | 'blue-japan' | 'legends-za' | 'mega-dimension' | 'champions';

export type VersionGroup = {
  id: number;
  name: VersionGroupName;
  generation: Generation;
  games: GameId[];
}

export interface StatTable {
  hp: number;
  attack: number;
  defense: number;
  specialAttack: number;
  specialDefense: number;
  speed: number;
}

// Re-export types from other modules
export * from './ability.js';
export * from './evolution.js';
export * from './filters.js';
export * from './game.js';
export * from './item.js';
export * from './learnset.js';
export * from './location.js';
export * from './move.js';
export * from './nature.js';
export * from './pokemon.js';
export * from './sprite.js';
export * from './tag.js';
export * from './type.js';
export * from './pokedex.js';
