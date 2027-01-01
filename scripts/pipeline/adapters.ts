import { almarsAdapter } from '../history/almarsSource';
import { bulbapediaAdapter } from '../history/bulbapediaSource';
import { pkhexEventAdapter } from '../history/pkhexEventSource';
import { pkhexAdapter } from '../history/pkhexSource';
import { pkhexRaidsAdapter } from '../history/pkhexRaidsSource';
import { pkhexSpecialAdapter } from '../history/pkhexSpecialSource';
import { pkhexWildAdapter } from '../history/pkhexWildSource';
import { pokeapiCsvAdapter } from '../history/pokeapiCsvSource';
import { pretAdapter } from '../history/pretSource';
import { pretFacilitiesAdapter } from '../history/pretFacilitiesSource';
import { pretTrainersAdapter } from '../history/pretTrainersSource';
import { zaTrainersAdapter } from '../history/zaTrainersSource';
import { serebiiGiftsAdapter } from '../history/serebiiGiftsSource';
import { cookingChecksAdapter } from '../history/cookingChecksSource';
import { eateryChecksAdapter } from '../history/eateryChecksSource';
import { pelagoChecksAdapter } from '../history/pelagoChecksSource';
import { amieChecksAdapter } from '../history/amieChecksSource';
import { serebiiAdapter } from '../history/serebiiSource';
import { showdownCompetitiveAdapter } from '../history/showdownCompetitiveSource';
import { showdownAdapter } from '../history/showdownSource';
import { xdCodeAdapter } from '../history/xdCodeSource';
import { zaTextportAdapter } from '../history/zaTextportSource';
import type { Fetched, SourceAdapter } from './adapter';
import type { SourceCache } from './cache';
import { spritesAdapter } from './spriteSource';

/** Every fetched source with one value, by source manifest key and in the manifest's order. PokeAPI is not one (`sources.ts`). */
export const ADAPTERS = {
  sprites: spritesAdapter,
  showdown: showdownAdapter,
  showdownCompetitive: showdownCompetitiveAdapter,
  zaTextport: zaTextportAdapter,
  pkhex: pkhexAdapter,
  pkhexWild: pkhexWildAdapter,
  pkhexSpecial: pkhexSpecialAdapter,
  pkhexRaids: pkhexRaidsAdapter,
  pkhexEvent: pkhexEventAdapter,
  xdCode: xdCodeAdapter,
  pokeapiCsv: pokeapiCsvAdapter,
  pret: pretAdapter,
  pretFacilities: pretFacilitiesAdapter,
  pretTrainers: pretTrainersAdapter,
  zaTrainers: zaTrainersAdapter,
  almars: almarsAdapter,
  serebii: serebiiAdapter,
  serebiiGifts: serebiiGiftsAdapter,
  cookingChecks: cookingChecksAdapter,
  eateryChecks: eateryChecksAdapter,
  pelagoChecks: pelagoChecksAdapter,
  amieChecks: amieChecksAdapter,
  bulbapedia: bulbapediaAdapter,
};

export type AdapterKey = keyof typeof ADAPTERS;
export const ADAPTER_KEYS = Object.keys(ADAPTERS) as AdapterKey[];
export type AdapterGroup = (typeof ADAPTERS)[AdapterKey]['refresh'];

export type ValueOf<K extends AdapterKey> = (typeof ADAPTERS)[K] extends SourceAdapter<infer V, unknown> ? V : never;
export type FetchedAdapters = { [K in AdapterKey]?: Fetched<ValueOf<K>> };
export type AdapterRecords = { [K in AdapterKey]: ReturnType<(typeof ADAPTERS)[K]['record']> | null };
/** Replaces a source's `fetch` whole, so nothing is cached. */
export type Fakes = { [K in AdapterKey]?: () => Promise<Fetched<ValueOf<K>>> };

export async function fetchAdapter(key: AdapterKey, cache: SourceCache, fakes: Fakes, fetched: FetchedAdapters): Promise<unknown> {
  const adapter: SourceAdapter<unknown, unknown> = ADAPTERS[key];
  const result: Fetched<unknown> = await (fakes[key]?.() ?? adapter.fetch(cache));
  adapter.check(result.value);
  Object.assign(fetched, { [key]: result });
  return result.value;
}

export function adapterRecords(fetched: FetchedAdapters): AdapterRecords {
  return Object.fromEntries(ADAPTER_KEYS.map(key => {
    const adapter: SourceAdapter<unknown, unknown> = ADAPTERS[key];
    const result: Fetched<unknown> | undefined = fetched[key];
    return [key, result ? adapter.record(result) : null];
  })) as AdapterRecords;
}
