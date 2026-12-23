import { ExceptionSet, type ExceptionEntry } from '../../scripts/pipeline/exceptions';
import type { PresenceInput } from '../../scripts/presence/build';
import type { ZaMod } from '../../scripts/history/zaMod';

const rec = (id: string, showdown: string | undefined, extra: { introducedIn?: number; type?: string; pokeapi?: string } = {}) => ({
  id,
  sourceIds: { ...(showdown !== undefined ? { showdown } : {}), ...(extra.pokeapi !== undefined ? { pokeapi: extra.pokeapi } : {}) },
  ...(extra.introducedIn !== undefined ? { introducedIn: extra.introducedIn } : {}),
  ...(extra.type !== undefined ? { type: extra.type } : {}),
});

const g = (id: string, generation: number) => [id, { id, generation }] as const;

const SOURCED = { formes: 'sourced', moves: 'sourced', abilities: 'sourced', items: 'sourced' } as const;

export const entry = (key: string, reason = 'PokeAPI fixture.csv'): ExceptionEntry => ({ key, reason, added: '2026-12-05' });

const za: ZaMod = {
  formes: new Map([['pikachu', true], ['hiddenmon', false]]),
  learnsets: new Map(),
  moves: new Set(['thunderbolt']),
  baseStats: new Map(),
};

/** A small world over real `@pkmn` sources: three reference groups, Colosseum-era XD, both DLC kinds and the two Z-A groups. */
export function presenceInput(exceptions: readonly ExceptionEntry[] = [entry('forme:chikorita:sword-shield:unknown'), entry('move:nihil-light:legends-za:present')]): PresenceInput {
  return {
    versionGroups: Object.fromEntries([
      g('yellow', 1), g('crystal', 2), g('xd', 3), g('lets-go-pikachu-lets-go-eevee', 7), g('sword-shield', 8), g('the-isle-of-armor', 8),
      g('scarlet-violet', 9), g('the-teal-mask', 9), g('legends-za', 9), g('mega-dimension', 9),
    ]),
    coverage: {
      yellow: SOURCED,
      crystal: SOURCED,
      xd: { formes: 'not-in-sources', moves: 'partial', abilities: 'sourced', items: 'not-in-sources' },
      'lets-go-pikachu-lets-go-eevee': { formes: 'sourced', moves: 'sourced', abilities: 'sourced', items: 'not-in-sources' },
      'sword-shield': SOURCED,
      'the-isle-of-armor': SOURCED,
      'scarlet-violet': SOURCED,
      'the-teal-mask': SOURCED,
      'legends-za': { formes: 'sourced', moves: 'sourced', abilities: 'not-in-sources', items: 'not-in-sources' },
      'mega-dimension': { formes: 'sourced', moves: 'sourced', abilities: 'not-in-sources', items: 'not-in-sources' },
    },
    abilitiesMechanic: {
      yellow: { state: 'absent', source: '@pkmn/dex' },
      crystal: { state: 'absent', source: '@pkmn/dex' },
      'lets-go-pikachu-lets-go-eevee': { state: 'absent', source: '@pkmn/mods' },
      'legends-za': { state: 'not-in-sources' },
      'mega-dimension': { state: 'not-in-sources' },
    },
    formes: Object.fromEntries([
      rec('bulbasaur', 'bulbasaur', { introducedIn: 1 }), rec('chikorita', 'chikorita', { introducedIn: 2 }),
      rec('pikachu', 'pikachu', { introducedIn: 1 }), rec('hidden-mon', 'hiddenmon'),
    ].map(r => [r.id, r])),
    moves: Object.fromEntries([
      rec('tackle', 'tackle', { introducedIn: 1 }), rec('thunderbolt', 'thunderbolt', { introducedIn: 1 }),
      rec('gmax-wildfire', 'gmaxwildfire', { introducedIn: 8 }), rec('nihil-light', 'nihillight', { introducedIn: 9 }), rec('shadow-rush', undefined, { type: 'shadow' }),
    ].map(r => [r.id, r])),
    abilities: Object.fromEntries([rec('overgrow', 'overgrow', { introducedIn: 3 })].map(r => [r.id, r])),
    items: Object.fromEntries([
      rec('leftovers', 'leftovers', { introducedIn: 2, pokeapi: 'leftovers' }),
      rec('berserk-gene', 'berserkgene', { introducedIn: 2, pokeapi: 'berserk-gene' }),
      rec('odd-item', undefined, { pokeapi: 'odd-item' }),
      rec('choice-band', 'choiceband', { introducedIn: 4, pokeapi: 'choice-band' }),
    ].map(r => [r.id, r])),
    rawItems: [
      { name: 'leftovers', itemgameindices: [8, 9].map(generation_id => ({ generation_id })) },
      { name: 'berserk-gene', itemgameindices: [2, 8].map(generation_id => ({ generation_id })) },
      { name: 'odd-item', itemgameindices: [9].map(generation_id => ({ generation_id })) },
      { name: 'choice-band', itemgameindices: [] },
    ],
    za,
    shadowMoves: { xd: new Set(['shadow-rush']) },
    shadowPage: { 'xd/shadow-rush': { game: 'xd', power: 55, accuracy: 100 } },
    formRows: [],
    formResolutions: {},
    learnRows: [],
    arceusBag: [],
    arceusBagMap: { entries: [], unmapped: [] },
    itemPkmnOnly: [],
    conflicts: new ExceptionSet('history-conflicts', []),
    exceptions: new ExceptionSet('presence-unknown', exceptions),
  };
}
