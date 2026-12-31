import type { Finding } from '../pipeline/report';
import type { Bulbapedia } from './bulbapedia';
import type { PkhexWildData } from './pkhexWildSource';
import type { BulbapediaForms } from './spawnRows';
import type { WildPlace } from '../schema/world';

/** One encounter row for a PokeAPI area, ready for `buildEncounters` (`extraEncounters`, keyed by the area's PokeAPI name). */
export interface ExtraEncounter {
  version: string;
  forme: string;
  appearance?: string;
  method: string;
  conditions: string[];
  minLevel: number;
  maxLevel: number;
  rate: number;
}

export interface BdspEncounterInput {
  bulbapedia: Bulbapedia;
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
  /** `tables/bulbapedia-forms.json`: the looks a number cell with a form names. */
  forms: BulbapediaForms;
}

export interface BdspEncounterResult {
  /** PokeAPI area name to its rows. */
  extra: Record<string, ExtraEncounter[]>;
  /** Solaceon Ruins' rows: its room labels join to no PokeAPI area, so they are place rows. */
  places: WildPlace[];
  /** Rows shipped per version. */
  counts: Record<string, number>;
  findings: Finding[];
}

const GAMES = { bd: 'brilliant-diamond', sp: 'shining-pearl' } as const;
const METHODS: Readonly<Record<string, { method: string; conditions?: readonly string[] }>> = {
  Grass: { method: 'walk' },
  Cave: { method: 'walk' },
  Surf: { method: 'surf' },
  'Fish Old': { method: 'old-rod' },
  'Fish Good': { method: 'good-rod' },
  'Fish Super': { method: 'super-rod' },
  'Poké Radar': { method: 'walk', conditions: ['radar-on'] },
  Swarm: { method: 'walk', conditions: ['swarm-yes'] },
  // The Trophy Garden's daily Pokémon, as PokeAPI writes them for Diamond and Pearl.
  Backlot: { method: 'walk', conditions: ['backlot-mentioned', 'story-progress-national-dex'] },
  Honey: { method: 'honey-tree' },
  Building: { method: 'walk' },
};
const SOLACEON = 'bdsp-solaceon-ruins';
/** The default looks a row can name: Shellos' and Gastrodon's West Sea, and Unown's A. */
const DEFAULT_LOOKS: ReadonlySet<string> = new Set(['422:West Sea', '423:West Sea', '201:A']);
const TIMES = ['time-morning', 'time-day', 'time-night'] as const;
const FLOOR = /^\d+F$/;
const HALF_PERCENT = /^(\d{1,2}\.5)%$/;
/**
 * The Great Marsh's "Changing Pokémon" rows (ticket 145). Their rate cell ("3/32") is the chance that the Pokémon is picked for an area that day, and a picked Pokémon is met at
 * 10% (Bulbapedia's text under the heading). The picks are written the way PokeAPI writes them for Diamond, Pearl and Platinum: a `great-marsh-daily-slot-N-of-32` condition,
 * and a story progress condition for the two lists the National Pokédex switches.
 */
const DAILY = { section: 'Changing Pokémon', rate: 10 } as const;
const DAILY_LISTS: Readonly<Record<string, string>> = { 'prenational-pokedex-only': 'story-progress-before-national-dex', 'postnational-pokedex': 'story-progress-national-dex' };
/**
 * The Honey Tree page (ticket 146). Its two tables are the two kinds of tree, told apart by the `catch/div` label above them: the page's rate is the chance that a slathered tree
 * attracts the species, so a "None" row (dex 0) holds the rest of each table's 100. Which of the 21 trees is a Munchlax tree is set per save, so every tree area
 * gets both tables, and the Munchlax tree's rows carry a condition the normal tree's rows leave out. Group A, B and C are Diamond, Pearl and Platinum's own split and the page gives
 * no group for these rates, so PokeAPI's `honey-tree-group-*` conditions are not used.
 */
const HONEY = { trees: { 'normal-tree': [], 'munchlax-tree': ['honey-tree-munchlax'] } as Readonly<Record<string, readonly string[]>> } as const;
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
export function buildBdspEncounters({ bulbapedia, areas, wild, species, roster, areaNames, forms }: BdspEncounterInput): BdspEncounterResult {
  const findings: Finding[] = [];
  const error = (message: string) => findings.push({ severity: 'error', check: 'bdsp:rows', message });
  const speciesByNum = new Map(Object.entries(species).map(([id, s]) => [s.num, id] as const));
  const file = (game: keyof typeof GAMES) => new Map(wild.games[game].rows.map(r => [`${r[0]}:${r[1]}`, r] as const));
  const files = { bd: file('bd'), sp: file('sp') };
  // PKHeX numbers a look as a form, so a row of another look is checked against every form of its species.
  const speciesLevels = (game: keyof typeof GAMES) => wild.games[game].rows.reduce((out, [num, , min, max]) => {
    const found = out.get(num);
    return out.set(num, found === undefined ? [min, max] : [Math.min(found[0], min), Math.max(found[1], max)]);
  }, new Map<number, [number, number]>());
  const looks = { bd: speciesLevels('bd'), sp: speciesLevels('sp') };
  const places: WildPlace[] = [];
  const extra: Record<string, ExtraEncounter[]> = {};
  const counts: Record<string, number> = {};
  const left = new Map<string, number>();
  const leave = (why: string, n = 1) => left.set(why, (left.get(why) ?? 0) + n);
  let lists = 0;

  const pages = bulbapedia.bdspPages();
  const pageIds = new Set(pages.map(p => p.id));

  for (const [id, table] of Object.entries(areas.pages)) {
    for (const [section, names] of Object.entries(table)) for (const name of names) if (!areaNames.has(name)) error(`${id} section "${section}" names the area ${name}, which is no PokeAPI area`);
    if (!pageIds.has(id)) error(`the table names ${id}, which is no Bulbapedia page of the build`);
  }
  for (const { id, kind, rows } of pages) {
    // The cave pages ship as `WildZone` rows (`undergroundZones.ts`), so their rows are not left out.
    if (kind === 'cave') continue;
    const table = areas.pages[id];
    if (rows.length === 0) error(`${id} has no rows`);
    for (const row of rows) {
      const floor = FLOOR.test(row.method);
      const section = floor ? row.method : row.section;
      const method = METHODS[floor ? 'Cave' : row.method];
      const names = (row.div === undefined ? undefined : table?.[`div:${row.div}`]) ?? table?.[section];
      const solaceon = id === SOLACEON;
      if (!solaceon && table === undefined) { leave('page with no area mapping (towns and the places that only hold gifts)'); continue; }
      if (!solaceon && names === undefined) { leave('section with no PokeAPI area'); continue; }
      if (method === undefined) { leave(`method ${row.method}`); continue; }
      const cell = `${row.dex}${row.form}`;
      let appearance: string | undefined;
      if (row.form !== '' && !DEFAULT_LOOKS.has(`${row.dex}:${row.form}`)) {
        const entry = forms[cell];
        if (entry === undefined) { error(`${id} has the number cell ${cell}, which tables/bulbapedia-forms.json does not name`); continue; }
        if (entry === null || entry.appearance === undefined) { leave('form row that is no look'); continue; }
        appearance = entry.appearance;
      }
      const honey = kind === 'honey-tree' ? HONEY.trees[row.div ?? ''] : undefined;
      if (kind === 'honey-tree' && honey === undefined) { error(`${id} has a row for ${row.dex} under the list ${JSON.stringify(row.div ?? '')}, which is no tree`); continue; }
      if (honey !== undefined && row.dex === 0) { leave('Honey Tree row for no Pokémon'); continue; }
      const daily = kind === 'great-marsh' && row.section === DAILY.section;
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
        const slot0 = files[game].get(`${num}:0`);
        const held: readonly [number, number] | undefined = appearance !== undefined ? looks[game].get(num) : slot0 && [slot0[2], slot0[3]];
        if (held === undefined || row.min < held[0] || row.max > held[1]) { leave(`PKHeX's ${GAMES[game]} file has no ${held === undefined ? 'such species' : 'such levels'}`); continue; }
        if (solaceon) {
          places.push({
            version: GAMES[game], forme, location: 'solaceon-ruins', kind: 'wild', ...(appearance ? { appearance } : {}),
            ...(row.div === undefined ? {} : { spot: row.div }), minLevel: row.min, maxLevel: row.max, rate: rates[0]!.rate,
          });
          continue;
        }
        for (const area of names!) {
          for (const r of rates) {
            const conditions = [...(method.conditions ?? []), ...r.conditions].sort(byString);
            (extra[area] ??= []).push({ version: GAMES[game], forme, ...(appearance ? { appearance } : {}), method: method.method, conditions, minLevel: row.min, maxLevel: row.max, rate: r.rate });
            counts[GAMES[game]] = (counts[GAMES[game]] ?? 0) + 1;
          }
        }
      }
    }
  }
  for (const [why, n] of [...left].sort(([a], [b]) => byString(a, b))) findings.push({ severity: 'report', check: 'bdsp:left-out', message: `${n} rows left out: ${why}` });
  findings.push({ severity: 'report', check: 'bdsp:rows', message: `${Object.values(counts).reduce((a, b) => a + b, 0)} encounter rows (${Object.entries(counts).map(([g, n]) => `${g} ${n}`).join(', ')}); ${lists} rows had a level list and ship as their lowest to highest level` });
  return { extra: Object.fromEntries(Object.keys(extra).sort(byString).map(k => [k, extra[k]!])), places, counts, findings };
}
