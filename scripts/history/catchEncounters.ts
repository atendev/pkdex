import { toId } from '../ids/toId';
import type { Finding } from '../pipeline/report';
import type { RawLocation } from '../pipeline/rawTypes';
import type { ExtraEncounter } from './bdspEncounters';
import { CATCH_GAMES, type CatchRow } from './catchExtract';
import type { PkhexSlotGame, PkhexWildData } from './pkhexWildSource';
import { squash } from './serebiiSource';
import type { BulbapediaForms } from './spawnRows';

const PKHEX_GAMES: Readonly<Record<string, PkhexSlotGame>> = {
  x: 'x', y: 'y', 'omega-ruby': 'or', 'alpha-sapphire': 'as', sun: 'sn', moon: 'mn', 'ultra-sun': 'us', 'ultra-moon': 'um',
};

/**
 * The method cell to PokeAPI's method. `covers` is every PokeAPI method that already holds that kind of spot: where PokeAPI has a row of one of them in the area, its rows stay
 * and the page's are only compared. PokeAPI writes some tall grass and sand as rough terrain.
 */
const WALKING = ['walk', 'rough-terrain'];
const METHODS: Readonly<Record<string, { method: string; covers?: readonly string[] }>> = {
  grass: { method: 'walk', covers: WALKING }, tallgrass: { method: 'walk', covers: WALKING }, longgrass: { method: 'walk', covers: WALKING },
  browngrass: { method: 'walk', covers: WALKING }, cave: { method: 'walk', covers: WALKING }, sand: { method: 'walk', covers: WALKING },
  surf: { method: 'surf' }, fishold: { method: 'old-rod' }, fishgood: { method: 'good-rod' }, fishsuper: { method: 'super-rod' }, fish: { method: 'super-rod' },
  rocksmash: { method: 'rock-smash' }, seaweed: { method: 'seaweed' }, hordeencounter: { method: 'horde' },
  yellowflowers: { method: 'yellow-flowers' }, redflowers: { method: 'red-flowers' }, purpleflowers: { method: 'purple-flowers' },
  dirt: { method: 'walk', covers: WALKING }, snow: { method: 'walk', covers: WALKING }, swamp: { method: 'walk', covers: WALKING },
  walking: { method: 'walk', covers: WALKING }, shakingtrashcans: { method: 'trash-can-ambush' },
  ceiling: { method: 'ceiling-ambush' }, dirtcloud: { method: 'ground-ambush' }, rustlingbush: { method: 'rustling-bush-ambush' }, rustlinggrass: { method: 'rustling-bush-ambush' }, sandcloud: { method: 'ground-ambush' },
  shadow: { method: 'sky-ambush' }, berrypile: { method: 'berry-trees' },
};

export interface CatchEncounterInput {
  /** Each page's title and rows. */
  pages: readonly { title: string; rows: readonly CatchRow[] }[];
  rawLocations: readonly RawLocation[];
  wild: PkhexWildData;
  /** `tables/pkhex-locations.json`: game to location number to pkdex location. */
  locationNumbers: Readonly<Record<string, Readonly<Record<number, string>>>>;
  species: Readonly<Record<string, { num: number; formes: readonly string[] }>>;
  /** Game to the forme roster of its version group. */
  rosters: Readonly<Record<string, ReadonlySet<string>>>;
  forms: BulbapediaForms;
}

export interface CatchEncounterResult {
  /** PokeAPI area name to the rows of places PokeAPI has none for. */
  extra: Record<string, ExtraEncounter[]>;
  counts: Record<string, number>;
  findings: Finding[];
}

/** Page titles that are not their location's English name. */
const PAGE_LOCATIONS: Readonly<Record<string, string>> = { 'Victory Road (Hoenn)': 'hoenn-victory-road', 'Victory Road (Kalos)': 'kalos-victory-road' };

const byString = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

type PokeapiRow = RawLocation['locationareas'][number]['encounters'][number];

/** One spot both sources have. */
interface Compared {
  pokeapi: PokeapiRow[];
  page: { id: string; row: CatchRow }[];
}

/** A rate at the times it holds, none for always, under the other conditions it needs. */
interface TimedRate { times: readonly string[]; variant: string; rate: number }

const TIMES = ['time-morning', 'time-day', 'time-night'];

/** A species' total rate in a spot at each time of day, with every total where other conditions change it. */
function ratesByTime(rows: readonly TimedRate[], times: readonly string[]): string {
  const variants = [...new Set(rows.map(r => r.variant).filter(v => v !== ''))];
  const values = times.map(time => {
    const at = rows.filter(r => r.times.length === 0 || r.times.includes(time));
    const sums = (variants.length > 0 ? variants : ['']).map(v => at.filter(r => r.variant === '' || r.variant === v).reduce((n, r) => n + r.rate, 0));
    return [...new Set(sums)].sort((a, b) => a - b).join('/');
  });
  return new Set(values).size === 1 ? values[0]! : times.map((time, i) => `${time.slice('time-'.length)} ${values[i]}`).join(', ');
}

/** Two cells are day and night, three are morning, day and night. */
function pageRates({ rates }: CatchRow): TimedRate[] {
  const times = rates.length === 2 ? [['time-morning', 'time-day'], ['time-night']] : rates.length === 3 ? TIMES.map(t => [t]) : [[]];
  return rates.map((rate, i) => ({ times: times[i]!, variant: '', rate }));
}

function apiRate(e: PokeapiRow): TimedRate {
  const conditions = e.encounterconditionvaluemaps.map(c => c.encounterconditionvalue.name).sort(byString);
  return { times: conditions.filter(c => TIMES.includes(c)), variant: conditions.filter(c => !TIMES.includes(c)).join(), rate: e.encounterslot.rarity };
}

const levels = (rows: readonly { min: number; max: number }[]) => `${Math.min(...rows.map(r => r.min))}-${Math.max(...rows.map(r => r.max))}`;

/** What the page and PokeAPI say otherwise about one spot, by species. */
function differencesOf({ pokeapi, page }: Compared, speciesIds: readonly string[]): string[] {
  // PokeAPI names a forme after its species, and the longest id wins: `porygon-z` is no forme of `porygon`.
  const idOf = (name: string) => speciesIds.filter(id => name === id || name.startsWith(`${id}-`)).sort((a, b) => b.length - a.length)[0] ?? name;
  const theirs = Map.groupBy(pokeapi, e => idOf(e.pokemon.name));
  const ours = Map.groupBy(page, p => p.id);
  const onePart = new Set(page.map(p => p.row.partKey)).size === 1;
  return [...new Set([...theirs.keys(), ...ours.keys()])].sort(byString).flatMap(id => {
    const api = theirs.get(id);
    const rows = ours.get(id)?.map(p => p.row);
    if (!rows) return [`PokeAPI lists ${id}, which the page does not`];
    if (!api) return [`the page lists ${id}, which PokeAPI does not`];
    const found: string[] = [];
    const [pageLevels, apiLevels] = [levels(rows.map(r => ({ min: r.minLevel, max: r.maxLevel }))), levels(api.map(e => ({ min: e.min_level, max: e.max_level })))];
    if (pageLevels !== apiLevels) found.push(`${id} is levels ${pageLevels} on the page and ${apiLevels} in PokeAPI`);
    if (!onePart || rows.some(r => r.rates.length === 0)) return found;
    const apiRows = api.map(apiRate);
    const morning = rows.some(r => r.rates.length === 3) || apiRows.some(r => r.times.includes('time-morning'));
    const times = morning ? TIMES : TIMES.slice(1);
    const [pageRate, apiRateText] = [ratesByTime(rows.flatMap(pageRates), times), ratesByTime(apiRows, times)];
    if (pageRate !== apiRateText) found.push(`${id} has rate ${pageRate} on the page and ${apiRateText} in PokeAPI`);
    return found;
  });
}

/** The area of a location a row is in: the one a heading above it names, else the location's main or only area. */
function areaOf(location: RawLocation, row: CatchRow): string | undefined {
  const names = location.locationareas.map(a => a.name);
  if (row.method === 'Seaweed') {
    const under = names.filter(n => n.endsWith('-underwater'));
    if (under.length === 1) return under[0];
  }
  const suffix = (name: string) => squash(name.slice(location.name.length));
  for (const heading of [...row.section].reverse()) {
    const key = squash(heading);
    const found = names.filter(n => suffix(n) !== '' && suffix(n) !== 'area' && suffix(n) === key);
    if (found.length === 1) return found[0];
  }
  if (names.length === 1) return names[0];
  return names.find(n => suffix(n) === 'area');
}

/**
 * Fills PokeAPI's encounter holes from Bulbapedia's wild tables. A hole is an area, game and kind of spot PokeAPI has no row for; where it has one, its rows stay and every
 * species, level range or rate that differs between the two is reported. A row ships when its rate is a number, its forme is on the game's roster and PKHeX's file for the game holds
 * the species at that location with the row's levels inside its range. A spot whose rates add up to more than 100 is several tables the labels do not tell apart, and is left out.
 * Rates of a covered spot are not compared where the page splits it into several tables.
 */
export function buildCatchEncounters({ pages, rawLocations, wild, locationNumbers, species, rosters, forms }: CatchEncounterInput): CatchEncounterResult {
  const findings: Finding[] = [];
  const left = new Map<string, number>();
  const leave = (why: string) => left.set(why, (left.get(why) ?? 0) + 1);
  const byNum = new Map(Object.values(species).map(s => [s.num, s] as const));
  const speciesIds = new Map(Object.entries(species).map(([id, s]) => [s.num, id] as const));
  const locations = new Map<string, RawLocation>();
  for (const l of rawLocations) {
    for (const key of [l.locationnames[0]?.name, l.name]) if (key) locations.set(squash(key), l);
  }

  const files = new Map<string, Map<string, [number, number]>>();
  for (const [game, file] of Object.entries(PKHEX_GAMES)) {
    const held = new Map<string, [number, number]>();
    for (const [number, num, , min, max] of wild.slots[file]) {
      const location = locationNumbers[game]?.[number];
      if (location === undefined) continue;
      const key = `${location}:${num}`;
      const found = held.get(key);
      held.set(key, found === undefined ? [min, max] : [Math.min(found[0], min), Math.max(found[1], max)]);
    }
    files.set(game, held);
  }

  const pokeapi = new Map<string, Map<string, PokeapiRow[]>>();
  for (const l of rawLocations) {
    for (const area of l.locationareas) {
      for (const e of area.encounters) {
        const at = `${area.name}/${e.version.name}`;
        const methods = pokeapi.get(at) ?? pokeapi.set(at, new Map()).get(at)!;
        const method = e.encounterslot.encountermethod.name;
        (methods.get(method) ?? methods.set(method, []).get(method)!).push(e);
      }
    }
  }

  interface Found { num: number; row: ExtraEncounter & { area: string }; part: number }
  const spots = new Map<string, Found[]>();
  const compared = new Map<string, Compared>();
  for (const page of pages) {
    const location = locations.get(squash(PAGE_LOCATIONS[page.title] ?? page.title));
    for (const row of page.rows) {
      if (location === undefined) { leave('page that names no PokeAPI location'); continue; }
      if (row.list === 'other-encounter') { leave('gift, DexNav, Island Scan, ally or other special table'); continue; }
      const known = METHODS[squash(row.method)];
      if (known === undefined) { leave(`method ${row.method}`); continue; }
      const spot = row.list === 'bubbling-spot' ? { method: 'bubbling-spots' } : row.list === 'berry-pile' ? { method: 'berry-trees' } : known;
      const area = areaOf(location, row);
      if (area === undefined) { leave(`no one area: ${location.name}`); continue; }
      const num = Number.parseInt(row.dex, 10);
      const mon = byNum.get(num);
      let forme = mon?.formes[0];
      let appearance: string | undefined;
      if (row.dex !== String(num)) {
        const entry = forms[row.dex];
        if (!entry) { leave(`form ${row.dex} with no entry in tables/bulbapedia-forms.json`); continue; }
        forme = entry.forme;
        appearance = entry.appearance;
      }
      CATCH_GAMES[row.template].forEach((version, side) => {
        if (!row.games[side]) return;
        const held = pokeapi.get(`${area}/${version}`);
        const covered = ('covers' in spot && spot.covers ? spot.covers : [spot.method]).flatMap(m => held?.get(m) ?? []);
        if (covered.length > 0) {
          const key = `${version} ${area} ${spot.method}`;
          const found = compared.get(key) ?? compared.set(key, { pokeapi: covered, page: [] }).get(key)!;
          const id = speciesIds.get(num);
          if (id !== undefined) found.page.push({ id, row });
          leave('PokeAPI has rows for the spot, which stay');
          return;
        }
        if (row.rates.length === 0) { leave('rate that is no number'); return; }
        if (forme === undefined || !rosters[version]?.has(forme)) { leave('forme not on the version group roster'); return; }
        const range = files.get(version)!.get(`${toId(location.name)}:${num}`);
        if (range === undefined || row.minLevel < range[0] || row.maxLevel > range[1]) { leave(`PKHeX's ${version} file has no ${range === undefined ? 'such species at the location' : 'such levels at the location'}`); return; }
        // Two cells are day and night, three are morning, day and night.
        const times = row.rates.length === 3 ? ['time-morning', 'time-day', 'time-night'] : ['time-day', 'time-night'];
        const rates = new Set(row.rates).size === 1 ? [{ conditions: [] as string[], rate: row.rates[0]! }] : row.rates.map((rate, i) => ({ conditions: [times[i]!], rate }));
        for (const { conditions, rate } of rates) {
          if (rate === 0) continue;
          const key = `${version}/${area}/${spot.method}`;
          (spots.get(key) ?? spots.set(key, []).get(key)!).push({ num, part: row.partKey, row: { area, version, forme, ...(appearance ? { appearance } : {}), method: spot.method, conditions, minLevel: row.minLevel, maxLevel: row.maxLevel, rate } });
        }
      });
    }
  }

  const extra: Record<string, ExtraEncounter[]> = {};
  const counts: Record<string, number> = {};
  for (const [key, found] of [...spots].sort(([a], [b]) => byString(a, b))) {
    const totals = new Map<string, number>();
    for (const { row } of found) for (const time of row.conditions.length > 0 ? row.conditions : ['time-morning', 'time-day', 'time-night']) totals.set(time, (totals.get(time) ?? 0) + row.rate);
    if (new Set(found.map(f => f.part)).size > 1 && [...totals.values()].some(t => t > 100)) {
      found.forEach(() => leave(`several tables for one spot: ${key}`));
      continue;
    }
    for (const { row: { area, ...row } } of found) {
      (extra[area] ??= []).push(row);
      counts[row.version] = (counts[row.version] ?? 0) + 1;
    }
  }

  for (const [why, n] of [...left].sort(([a], [b]) => byString(a, b))) findings.push({ severity: 'report', check: 'catch:left-out', message: `${n} rows left out: ${why}` });
  for (const [key, spot] of [...compared].sort(([a], [b]) => byString(a, b))) {
    for (const difference of differencesOf(spot, Object.keys(species))) findings.push({ severity: 'report', check: 'catch:difference', message: `${key}: ${difference}` });
  }
  findings.push({ severity: 'report', check: 'catch:rows', message: `${Object.values(counts).reduce((a, b) => a + b, 0)} rows fill holes (${Object.entries(counts).map(([g, n]) => `${g} ${n}`).join(', ')})` });
  return { extra, counts, findings };
}
