import type { Finding } from '../pipeline/report';
import { BDSP_CAVE_TITLES, bdspPageId, type BdspRow } from './bdspExtract';
import type { BulbapediaData } from './bulbapediaSource';
import type { PkhexWildData } from './pkhexWildSource';

/** One encounter row for a PokeAPI area, ready for `buildEncounters` (`extraEncounters`, keyed by the area's PokeAPI name). */
export interface ExtraEncounter {
  version: string;
  forme: string;
  method: string;
  conditions: string[];
  minLevel: number;
  maxLevel: number;
  rate: number;
}

export interface BdspEncounterInput {
  bulbapedia: BulbapediaData;
  /** `tables/bdsp-encounter-areas.json`: page id, then section (or `div:<id>` for a `catch/div` label, which is checked first), to the PokeAPI area names it fills. */
  areas: { pages: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>> };
  /** PKHeX's wild files: the species and form a game's file holds, with the lowest and highest level over its slots. */
  wild: PkhexWildData;
  /** Every species: its national number and its formes, the base forme first. */
  species: Readonly<Record<string, { num: number; formes: readonly string[] }>>;
  /** The forme roster of the Brilliant Diamond and Shining Pearl version group. */
  roster: ReadonlySet<string>;
  /** Every PokeAPI area name. */
  areaNames: ReadonlySet<string>;
}

export interface BdspEncounterResult {
  /** PokeAPI area name to its rows. */
  extra: Record<string, ExtraEncounter[]>;
  /** Rows shipped per version. */
  counts: Record<string, number>;
  findings: Finding[];
}

const GAMES = { bd: 'brilliant-diamond', sp: 'shining-pearl' } as const;
const METHODS: Readonly<Record<string, { method: string; condition?: string }>> = {
  Grass: { method: 'walk' },
  Cave: { method: 'walk' },
  Surf: { method: 'surf' },
  'Fish Old': { method: 'old-rod' },
  'Fish Good': { method: 'good-rod' },
  'Fish Super': { method: 'super-rod' },
  'Poké Radar': { method: 'walk', condition: 'radar-on' },
  Swarm: { method: 'walk', condition: 'swarm-yes' },
  Honey: { method: 'honey-tree' },
  Building: { method: 'walk' },
};
const TIMES = ['time-morning', 'time-day', 'time-night'] as const;
const FLOOR = /^\d+F$/;
const HALF_PERCENT = /^(\d{1,2}\.5)%$/;
/**
 * The Great Marsh's "Changing Pokémon" rows (ticket 145). Their rate cell ("3/32") is the chance that the Pokémon is picked for an area that day, and a picked Pokémon is met at
 * 10% (Bulbapedia's text under the heading). The picks are written the way PokeAPI writes them for Diamond, Pearl and Platinum: a `great-marsh-daily-slot-N-of-32` condition,
 * and a story progress condition for the two lists the National Pokédex switches.
 */
const DAILY = { page: 'bdsp-great-marsh', section: 'Changing Pokémon', rate: 10 } as const;
const DAILY_LISTS: Readonly<Record<string, string>> = { 'prenational-pokedex-only': 'story-progress-before-national-dex', 'postnational-pokedex': 'story-progress-national-dex' };
/**
 * The Honey Tree page (ticket 146). Its two tables are the two kinds of tree, told apart by the `catch/div` label above them: the page's rate is the chance that a slathered tree
 * attracts the species, so a "None" row (dex 0) holds the rest of each table's 100. Which of the 21 trees is a Munchlax tree is set per save, so every tree area
 * gets both tables, and the Munchlax tree's rows carry a condition the normal tree's rows leave out. Group A, B and C are Diamond, Pearl and Platinum's own split and the page gives
 * no group for these rates, so PokeAPI's `honey-tree-group-*` conditions are not used.
 */
const HONEY = { page: 'bdsp-honey-tree', trees: { 'normal-tree': [], 'munchlax-tree': ['honey-tree-munchlax'] } as Readonly<Record<string, readonly string[]>> } as const;
/** The cave pages ship as `WildZone` rows (`undergroundZones.ts`), so their rows are not left out. */
const CAVE_PAGES: ReadonlySet<string> = new Set(BDSP_CAVE_TITLES.map(bdspPageId));
const byString = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Builds the encounter rows of Brilliant Diamond and Shining Pearl from the 88 Bulbapedia pages (ticket 127). A section joins to PokeAPI areas through the table, and a Lost
 * Tower row, whose method cell is the floor, joins by that floor. A row ships when its method is walking (grass or cave), surfing, fishing, the Poké Radar or a swarm, its form is the
 * base forme, its rate is a whole or half percent, its forme is on the roster and PKHeX's file for the game holds the species with the row's levels inside its range. Bulbapedia is
 * community-compiled and PKHeX the higher tier, so a row PKHeX does not support is dropped, not shipped. A level list ("22, 24") ships as its lowest to its highest level.
 * Three time rates that differ become one row for each time with a rate above zero; three equal rates become one row without a condition.
 *
 * `bdsp:rows`: every page read has rows and every table entry names a page of the build and PokeAPI areas that exist.
 * `bdsp:left-out`: the rows left out, by reason, among them the rows PKHeX's file has no such species or levels for. A report, since PKHeX is the check and not a source of conflict entries.
 */
export function buildBdspEncounters({ bulbapedia, areas, wild, species, roster, areaNames }: BdspEncounterInput): BdspEncounterResult {
  const findings: Finding[] = [];
  const error = (message: string) => findings.push({ severity: 'error', check: 'bdsp:rows', message });
  const speciesByNum = new Map(Object.entries(species).map(([id, s]) => [s.num, id] as const));
  const file = (game: keyof typeof GAMES) => new Map(wild.games[game].rows.map(r => [`${r[0]}:${r[1]}`, r] as const));
  const files = { bd: file('bd'), sp: file('sp') };
  const extra: Record<string, ExtraEncounter[]> = {};
  const counts: Record<string, number> = {};
  const left = new Map<string, number>();
  const leave = (why: string, n = 1) => left.set(why, (left.get(why) ?? 0) + n);
  let lists = 0;

  for (const [id, table] of Object.entries(areas.pages)) {
    for (const [section, names] of Object.entries(table)) for (const name of names) if (!areaNames.has(name)) error(`${id} section "${section}" names the area ${name}, which is no PokeAPI area`);
    if (!bulbapedia.extracts[id]) error(`the table names ${id}, which is no Bulbapedia page of the build`);
  }
  for (const [id, raw] of Object.entries(bulbapedia.extracts).sort(([a], [b]) => byString(a, b))) {
    if (!id.startsWith('bdsp-') || CAVE_PAGES.has(id)) continue;
    const table = areas.pages[id];
    const rows = (raw as { rows: BdspRow[] }).rows;
    if (rows.length === 0) error(`${id} has no rows`);
    for (const row of rows) {
      const floor = FLOOR.test(row.method);
      const section = floor ? row.method : row.section;
      const method = METHODS[floor ? 'Cave' : row.method];
      const names = (row.div === undefined ? undefined : table?.[`div:${row.div}`]) ?? table?.[section];
      if (table === undefined) { leave('page with no area mapping (towns, Solaceon Ruins and the places that only hold gifts)'); continue; }
      if (names === undefined) { leave('section with no PokeAPI area'); continue; }
      if (method === undefined) { leave(`method ${row.method}`); continue; }
      if (row.form !== '') { leave('form row'); continue; }
      const honey = id === HONEY.page ? HONEY.trees[row.div ?? ''] : undefined;
      if (id === HONEY.page && honey === undefined) { error(`${id} has a row for ${row.dex} under the list ${JSON.stringify(row.div ?? '')}, which is no tree`); continue; }
      if (honey !== undefined && row.dex === 0) { leave('Honey Tree row for no Pokémon'); continue; }
      const daily = id === DAILY.page && row.section === DAILY.section;
      const slot = daily ? /^(\d+)\/32$/.exec(row.other)?.[1] : undefined;
      if (daily && (slot === undefined || (row.div !== undefined && DAILY_LISTS[row.div] === undefined))) { error(`${id} has a Changing Pokémon row for ${row.dex} with the rate cell ${JSON.stringify(row.other)} and the list ${JSON.stringify(row.div ?? '')}`); continue; }
      const half = HALF_PERCENT.exec(row.other)?.[1];
      const percents = half === undefined ? row.rates : [Number(half)];
      if (!daily && percents.length === 0) { leave('rate that is no whole or half percent'); continue; }
      const num = row.dex;
      const speciesId = speciesByNum.get(num);
      const forme = speciesId === undefined ? undefined : species[speciesId]!.formes[0];
      if (forme === undefined || !roster.has(forme)) { leave('forme not on the version group roster'); continue; }
      const timed = percents.length === 3 && new Set(percents).size > 1;
      const dailyConditions = daily ? [`great-marsh-daily-slot-${slot}-of-32`, ...(row.div === undefined ? [] : [DAILY_LISTS[row.div]!])] : [];
      const rates: { conditions: string[]; rate: number }[] = daily ? [{ conditions: dailyConditions, rate: DAILY.rate }]
        : honey !== undefined ? [{ conditions: [...honey], rate: percents[0]! }]
        : timed ? TIMES.map((t, i) => ({ conditions: [t], rate: percents[i]! })).filter(r => r.rate > 0) : [{ conditions: [], rate: percents[0]! }];
      if (row.list) lists++;
      for (const game of ['bd', 'sp'] as const) {
        if (row.versions !== 'both' && row.versions !== game) continue;
        const held = files[game].get(`${num}:0`);
        if (held === undefined || row.min < held[2] || row.max > held[3]) { leave(`PKHeX's ${GAMES[game]} file has no ${held === undefined ? 'such species' : 'such levels'}`); continue; }
        for (const area of names) {
          for (const r of rates) {
            const conditions = [...(method.condition ? [method.condition] : []), ...r.conditions].sort(byString);
            (extra[area] ??= []).push({ version: GAMES[game], forme, method: method.method, conditions, minLevel: row.min, maxLevel: row.max, rate: r.rate });
            counts[GAMES[game]] = (counts[GAMES[game]] ?? 0) + 1;
          }
        }
      }
    }
  }
  for (const [why, n] of [...left].sort(([a], [b]) => byString(a, b))) findings.push({ severity: 'report', check: 'bdsp:left-out', message: `${n} rows left out: ${why}` });
  findings.push({ severity: 'report', check: 'bdsp:rows', message: `${Object.values(counts).reduce((a, b) => a + b, 0)} encounter rows (${Object.entries(counts).map(([g, n]) => `${g} ${n}`).join(', ')}); ${lists} rows had a level list and ship as their lowest to highest level` });
  return { extra: Object.fromEntries(Object.keys(extra).sort(byString).map(k => [k, extra[k]!])), counts, findings };
}
