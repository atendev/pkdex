import type { Core } from './core.js';
import type { Dex } from './dex.js';
import { speciesFile } from './entities.js';
import { deepFreeze } from './loader.js';
import type { EncounterBlock, EventOutbreak, FormeEncounter, Game, Raid, SpecialEncounter, WildLevel, WildPlace, WildZone } from './records.js';

const hasPlaces = (g: Game): boolean => g.encounterCoverage.wildPlaces === true;
const hasWildLevels = (g: Game): boolean =>
  g.encounterCoverage.status === 'species-and-levels' || g.encounterCoverage.status === 'species-and-levels-shared' || g.encounterCoverage.wildLevels !== undefined;

const hasZones = (g: Game): boolean => hasWildLevels(g) || g.encounterCoverage.wildZones === true;

/** `scope` is the game IDs a view answers for. Without it, every game answers. */
export function buildEncounters(core: Core, games: Dex['games'], scope?: readonly string[]): Dex['encounters'] {
  const rowsOf = async (formeId: string, signal?: AbortSignal): Promise<readonly FormeEncounter[]> =>
    (await core.loader.maybe<FormeEncounter[]>(`indexes/forme-encounters/${formeId}.json`, signal)) ?? [];

  const wildOf = async (formeId: string, signal?: AbortSignal): Promise<readonly WildLevel[]> =>
    (await core.loader.maybe<WildLevel[]>(`indexes/forme-wild-levels/${formeId}.json`, signal)) ?? [];

  const zonesOf = async (formeId: string, signal?: AbortSignal): Promise<readonly WildZone[]> =>
    (await core.loader.maybe<WildZone[]>(`indexes/forme-wild-zones/${formeId}.json`, signal)) ?? [];

  const placesOf = async (formeId: string, signal?: AbortSignal): Promise<readonly WildPlace[]> =>
    (await core.loader.maybe<WildPlace[]>(`indexes/forme-wild-places/${formeId}.json`, signal)) ?? [];

  /** The games to answer for, in `games.json` order. */
  async function gamesFor(signal?: AbortSignal): Promise<readonly Game[]> {
    const all = (await games.list({ signal })) as unknown as readonly Game[];
    return scope === undefined ? all : all.filter(g => scope.includes(g.id));
  }

  const blocks = (list: readonly Game[], rows: readonly FormeEncounter[], wild: readonly WildLevel[], zones: readonly WildZone[], places: readonly WildPlace[]): EncounterBlock[] =>
    list.map(g => {
      const block: EncounterBlock = { game: g.id, coverage: g.encounterCoverage.status, encounters: rows.filter(r => r.version === g.id) as FormeEncounter[] };
      if (hasWildLevels(g)) {
        block.wildLevels = wild.filter(r => r.version === g.id) as WildLevel[];
      }
      if (hasZones(g)) block.wildZones = zones.filter(r => r.version === g.id) as WildZone[];
      if (g.encounterCoverage.wildPlaces === true) block.wildPlaces = places.filter(r => r.version === g.id) as WildPlace[];
      if (g.encounterCoverage.notes !== undefined) block.notes = g.encounterCoverage.notes as never;
      return block;
    });

  /** An index of rows that each name their `game`, so a view keeps the rows of its games. */
  const gameRows = async <T extends { game: string }>(index: string, formeId: string, signal?: AbortSignal): Promise<readonly T[] | undefined> => {
    const current = await core.resolveId('formes', 'formes', formeId, signal);
    if (current === undefined) return undefined;
    const rows = (await core.loader.maybe<T[]>(`indexes/${index}/${current}.json`, signal)) ?? [];
    return deepFreeze(scope === undefined ? rows : rows.filter(r => scope.includes(r.game)));
  };

  return {
    async raids(formeId, options) {
      return (await gameRows<Raid>('forme-raids', formeId, options?.signal)) as never;
    },
    async outbreaks(formeId, options) {
      return (await gameRows<EventOutbreak>('forme-event-outbreaks', formeId, options?.signal)) as never;
    },
    async special(formeId, options) {
      return (await gameRows<SpecialEncounter>('forme-special-encounters', formeId, options?.signal)) as never;
    },
    async forForme(formeId, options) {
      const signal = options?.signal;
      const list = await gamesFor(signal);
      const current = await core.resolveId('formes', 'formes', formeId, signal);
      if (current === undefined) return undefined;
      const wildGames = list.some(hasWildLevels);
      const zoneGames = list.some(hasZones);
      const placeGames = list.some(hasPlaces);
      return deepFreeze(blocks(list, await rowsOf(current, signal), wildGames ? await wildOf(current, signal) : [], zoneGames ? await zonesOf(current, signal) : [], placeGames ? await placesOf(current, signal) : [])) as never;
    },
    async forSpecies(speciesId, options) {
      const signal = options?.signal;
      const list = await gamesFor(signal);
      const current = await core.resolveId('species', 'species', speciesId, signal);
      if (current === undefined) return undefined;
      const rows: FormeEncounter[] = [];
      const wild: WildLevel[] = [];
      const zones: WildZone[] = [];
      const places: WildPlace[] = [];
      for (const forme of (await speciesFile(core, current, signal)).species.formes) {
        rows.push(...(await rowsOf(forme, signal)));
        if (list.some(hasWildLevels)) {
          wild.push(...(await wildOf(forme, signal)));
        }
        if (list.some(hasZones)) zones.push(...(await zonesOf(forme, signal)));
        if (list.some(hasPlaces)) places.push(...(await placesOf(forme, signal)));
      }
      return deepFreeze(blocks(list, rows, wild, zones, places)) as never;
    },
  };
}
