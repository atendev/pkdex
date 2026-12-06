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

export interface HistoryGroup {
  id: string;
  generation: number;
  /** PokeAPI `versiongroup.order`. Used only inside the PokeAPI difference step and for display. */
  order: number;
}

/** Showdown patch states. Never value sources, conflict inputs or cited evidence. */
export const PATCH_STATE_MODS = ['gen8dlc1', 'gen9predlc', 'gen9dlc1'] as const;
