/** The version group each generation's `@pkmn` values are compared with (research 002 section 5). */
export const REFERENCE_GROUPS: Readonly<Record<number, string>> = {
  1: 'yellow',
  2: 'crystal',
  3: 'firered-leafgreen',
  4: 'heartgold-soulsilver',
  5: 'black-2-white-2',
  6: 'omega-ruby-alpha-sapphire',
  7: 'ultra-sun-ultra-moon',
  8: 'sword-shield',
  9: 'scarlet-violet',
};

/**
 * Every version group by first release in any region (check 105). PokeAPI's group ids and `order` column both put Emerald before
 * FireRed-LeafGreen, so neither stands in for it. `red-blue` is the international release, so Japanese Yellow comes first.
 *
 * Months: https://bulbapedia.bulbagarden.net/wiki/List_of_games_by_release_date (Japanese column; `red-blue` is its North American date).
 * Champions: https://www.gematsu.com/2026/02/pokemon-champions-launches-in-april-for-switch-later-in-2026-for-ios-and-android and
 * https://www.rpgsite.net/news/19954-pokemon-champions-releases-on-april-8-for-nintendo-switch-and-switch-2
 */
export const RELEASE_ORDER: readonly string[] = [
  'red-green-japan', // 1996-02
  'blue-japan', // 1996-10
  'yellow', // 1998-09
  'red-blue', // 1998-09
  'gold-silver', // 1999-11
  'crystal', // 2000-12
  'ruby-sapphire', // 2002-11
  'colosseum', // 2003-11
  'firered-leafgreen', // 2004-01
  'emerald', // 2004-09
  'xd', // 2005-08
  'diamond-pearl', // 2006-09
  'platinum', // 2008-09
  'heartgold-soulsilver', // 2009-09
  'black-white', // 2010-09
  'black-2-white-2', // 2012-06
  'x-y', // 2013-10
  'omega-ruby-alpha-sapphire', // 2014-11
  'sun-moon', // 2016-11
  'ultra-sun-ultra-moon', // 2017-11
  'lets-go-pikachu-lets-go-eevee', // 2018-11
  'sword-shield', // 2019-11
  'the-isle-of-armor', // 2020-06
  'the-crown-tundra', // 2020-10
  'brilliant-diamond-shining-pearl', // 2021-11
  'legends-arceus', // 2022-01
  'scarlet-violet', // 2022-11
  'the-teal-mask', // 2023-09
  'the-indigo-disk', // 2023-12
  'legends-za', // 2025-10
  'mega-dimension', // 2025-12
  'champions', // 2026-04
];

/** The version groups CONTEXT.md calls side games. Mega Dimension is a DLC group of Legends: Z-A and is left out. */
export const SIDE_GAMES: readonly string[] = [
  'colosseum', 'xd', 'lets-go-pikachu-lets-go-eevee', 'brilliant-diamond-shining-pearl', 'legends-arceus', 'legends-za', 'champions',
];

export interface HistoryGroup {
  id: string;
  generation: number;
  /** PokeAPI `versiongroup.order`. Used only inside the PokeAPI difference step and for display. */
  order: number;
}

/** Showdown patch states. Never value sources, conflict inputs or cited evidence. */
export const PATCH_STATE_MODS = ['gen8dlc1', 'gen9predlc', 'gen9dlc1'] as const;
