import type { WildTime, WildWeather, WildTerrain } from '../schema/world';
import type { BulbapediaPage } from './bulbapediaSource';
import { squash } from './serebiiSource';

export const PALDEA_SPAWNS_PAGE = 'spawns-paldea';
export const HISUI_SPAWNS_PAGE = 'spawns-hisui';
export const ZA_SPAWNS_PAGE = 'spawns-za';
export const POKEWALKER_PAGE = 'pokewalker-courses';

/** The pages that use `Template:Catch/entry9`, by the map they belong to, with the Great Crater, whose only list is a table of fixed encounters. Read from `list=embeddedin`. */
export const PALDEA_TITLES = [
  'Inlet Grotto', 'Poco Path', 'South Province (Area One)', 'Pokémon League (Paldea)', 'South Province (Area Two)', 'South Province (Area Three)', 'Glaseado Mountain', 'Asado Desert',
  'Socarrat Trail', 'Casseroya Lake', 'Area Zero', 'Dalizapa Passage', 'South Province (Area Four)', 'South Province (Area Five)', 'South Province (Area Six)', 'East Province (Area One)',
  'East Province (Area Two)', 'East Province (Area Three)', 'Tagtree Thicket', 'West Province (Area One)', 'West Province (Area Two)', 'West Province (Area Three)',
  'North Province (Area One)', 'North Province (Area Two)', 'North Province (Area Three)', 'Alfornada Cavern', 'East Paldean Sea', 'South Paldean Sea', 'West Paldean Sea', 'North Paldean Sea',
  'Colonnade Hollow', 'Great Crater of Paldea',
  'Kitakami Wilds', 'Paradise Barrens', 'Apple Hills', 'Oni Mountain', 'Crystal Pool', 'Wistful Fields', 'Fellhorn Gorge', 'Mossfell Confluence', "Reveler's Road", "Oni's Maw",
  'Kitakami Road', 'Infernal Pass', 'Chilling Waterhead',
  'Canyon Biome', 'Savanna Biome', 'Polar Biome', 'Coastal Biome', 'Chargestone Cavern', 'Torchlit Labyrinth',
] as const;

/** The pages that use `Template:Catch/entryla`. */
export const HISUI_TITLES = [
  'Lake Verity', 'Lake Valor', 'Lake Acuity', 'Snowpoint Temple', 'Solaceon Ruins', 'Wayward Cave', 'Spring Path', 'Jubilife Village', 'Aspiration Hill', 'Horseshoe Plains', 'Deertrack Path',
  'Floaro Gardens', 'Grueling Grove', 'Worn Bridge', 'Deertrack Heights', 'Windswept Run', "Nature's Pantry", 'Tidewater Dam', 'The Heartwood', 'Grandtree Arena', 'Oreburrow Tunnel',
  'Obsidian Falls', 'Ramanas Island', 'Sandgem Flats', 'Golden Lowlands', 'Gapejaw Bog', 'Holm of Trials', "Ursa's Ring", 'Sludge Mound', 'Scarlet Bog', 'Cloudpool Ridge', 'Shrouded Ruins',
  'Diamond Heath', 'Bolderoll Slope', 'Cottonsedge Prairie', 'Droning Meadow', 'Diamond Settlement', 'Pearl Settlement', 'Galaxy Hall', 'Cloudcap Pass', 'Crossing Slope', 'Ginkgo Landing',
  'Aipom Hill', "Bathers' Lagoon", 'Hideaway Bay', 'Deadwood Haunt', 'Tombolo Walk', "Sand's Reach", 'Tranquility Cove', 'Castaway Shore', 'Windbreak Stand', 'Islespy Shore', 'Veilstone Cape',
  "Lunker's Lair", 'Seagrass Haven', 'Seaside Hollow', 'Firespit Island', 'Heavenward Lookout', 'Wayward Wood', 'Ancient Quarry', 'Sonorous Path', 'Lonely Spring', 'Clamberclaw Cliffs',
  'Celestica Ruins', 'Celestica Trail', 'Primeval Grotto', 'Sacred Plaza', 'Stonetooth Rows', 'Bolderoll Ravine', 'Fabled Spring', 'Whiteout Valley', 'Bonechill Wastes', 'Icebound Falls',
  'Avalanche Slopes', "Arena's Approach", "Avalugg's Legacy", 'Icepeak Cavern', 'Snowfall Hot Spring', 'Glacier Terrace', "Heart's Crag", 'Ice Column Chamber', 'Crevasse Passage', 'Secret Hollow',
] as const;

/** The wild zones of Legends: Z-A. The hyperspace list pages of Mega Dimension are not read: ticket 012 lists those places as levels only. */
export const ZA_TITLES: readonly string[] = Array.from({ length: 20 }, (_, i) => `Wild Zone ${i + 1}`);

export type SpawnKind = 'wild' | 'fixed' | 'mass-outbreak' | 'distortion';

/** One row of a spawn table: numbers, slugs and the number cell, which is the national number with the form's suffix. */
export interface SpawnRow {
  /** The number cell without leading zeros: "27-Alola", "201EX", "133". */
  dex: string;
  kind: SpawnKind;
  versions?: 'scarlet' | 'violet';
  level?: number;
  minLevel?: number;
  maxLevel?: number;
  scaledMinLevel?: number;
  scaledMaxLevel?: number;
  alphaMinLevel?: number;
  alphaMaxLevel?: number;
  fixedAlpha?: true;
  times?: WildTime[];
  weather?: WildWeather[];
  terrain?: WildTerrain[];
  weights?: Partial<Record<WildTime, number>>;
}

export interface SpawnPage {
  /** The page title as a join key. */
  page: string;
  rows: SpawnRow[];
  /** Rows the page has and that are not read, by reason: gifts and mission-only rows. */
  skipped: Record<string, number>;
}

const fail = (where: string, why: string): never => { throw new Error(`Bulbapedia ${where}: ${why}`); };

/** Splits a template's body at the pipes outside nested templates and links. */
function splitArguments(body: string): string[] {
  const out = [''];
  let depth = 0;
  for (const token of body.split(/(\{\{|\}\}|\[\[|\]\]|\|)/)) {
    if (token === '{{' || token === '[[') depth++;
    else if (token === '}}' || token === ']]') depth--;
    if (token === '|' && depth === 0) out.push('');
    else out[out.length - 1] += token;
  }
  return out.map(a => a.trim());
}

const NAMED = /^([A-Za-z0-9_]+)\s*=([\s\S]*)$/;

function read(body: string): { positional: string[]; named: Map<string, string> } {
  const positional: string[] = [];
  const named = new Map<string, string>();
  for (const argument of splitArguments(body)) {
    const match = NAMED.exec(argument);
    if (match) named.set(match[1]!, match[2]!.trim());
    else positional.push(argument);
  }
  return { positional, named };
}

/** Combee's alpha level on four Hisui pages: the ends are the wrong way round and no source gives the right ones, so the row ships without them. */
const MISPRINTED_LEVELS = '32-25';

/** The ranges of a level cell, which a comma or a line break splits. */
function levels(cell: string, where: string): [number, number][] {
  if (cell === MISPRINTED_LEVELS) return [];
  return cell.split(/<br\s*\/?>|,/i).map(s => s.trim()).filter(Boolean).map(part => {
    const match = /^(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?$/.exec(part);
    if (!match) return fail(where, `a level cell is ${JSON.stringify(cell)}`);
    const min = Number(match[1]);
    const max = Number(match[2] ?? match[1]);
    if (min < 1 || max > 100 || min > max) fail(where, `a level cell is ${JSON.stringify(cell)}`);
    return [min, max];
  });
}

const dexCell = (cell: string, where: string): string => (/^\d{1,4}([A-Z]{0,2}|-[A-Za-z' -]+| [a-z]+)?$/.test(cell) ? cell.replace(/^0+/, '') : fail(where, `a number cell is ${JSON.stringify(cell)}`));
const ticked = (cell: string | undefined): boolean => cell !== undefined && cell.includes('✔');

const TIMES: readonly WildTime[] = ['morning', 'day', 'evening', 'night'];
const TERRAINS: readonly (readonly [string, WildTerrain])[] = [['land', 'land'], ['watersurface', 'water-surface'], ['underwater', 'underwater'], ['overland', 'overland'], ['sky', 'sky']];

/** One `Catch/entry9` row: number, name, Scarlet, Violet, level, weight; weights by time and terrains are named. */
function paldeaRow(body: string, where: string): SpawnRow[] {
  const { positional, named } = read(body);
  const [dex, , scarlet, violet, level, weight] = positional;
  const only = scarlet === 'yes' ? (violet === 'yes' ? undefined : 'scarlet') : violet === 'yes' ? 'violet' : fail(where, `${dex} is in neither game`);
  const all = named.get('all');
  const weights = Object.fromEntries(TIMES.flatMap(time => {
    const cell = (all ?? named.get(time) ?? weight ?? (fail(where, `${dex} has no weight`) as string)).replace(/<br\s*\/?>|<ref[^>]*>.*?<\/ref>/gi, '');
    if (cell === '?') return [];
    if (!/^\d+$/.test(cell)) fail(where, `${dex} has the weight ${JSON.stringify(cell)}`);
    return Number(cell) > 0 ? [[time, Number(cell)]] : [];
  }));
  const times = TIMES.filter(t => t in weights);
  const scaled = named.get('levelscaled');
  const terrain = TERRAINS.flatMap(([key, value]) => (named.get(key) === 'yes' ? [value] : []));
  return levels(level ?? '', where).map(([minLevel, maxLevel]) => ({
    dex: dexCell(dex!, where), kind: 'wild', ...(only ? { versions: only } : {}), minLevel, maxLevel,
    ...(scaled ? { scaledMinLevel: levels(scaled, where)[0]![0], scaledMaxLevel: levels(scaled, where)[0]![1] } : {}),
    ...(terrain.length > 0 ? { terrain } : {}), ...(times.length > 0 ? { times, weights } : {}),
  }));
}

const HISUI_WEATHER: readonly (readonly [string, WildWeather])[] = [['clear', 'clear'], ['sun', 'sunny'], ['cloudy', 'cloudy'], ['rain', 'rain'], ['thunderstorm', 'thunderstorm'], ['snow', 'snow'], ['blizzard', 'blizzard'], ['fog', 'fog']];

/**
 * One `Catch/entryla` row: number, name, level, alpha level, then `all=` or a tick for each time, then a ninth cell that ticks every weather, or a named tick for each. A level cell
 * with a line break holds two ranges, which become two rows.
 */
function hisuiRow(body: string, table: ReadonlySet<WildWeather>, where: string): Omit<SpawnRow, 'kind'>[] {
  const { positional, named } = read(body);
  const [dex, , level, alphaLevel] = positional;
  const times = named.has('all') ? [...TIMES] : TIMES.filter((_, i) => ticked(positional[4 + i]));
  const weather = positional.slice(4).some(ticked) && ticked(positional[named.has('all') ? positional.length - 1 : 8])
    ? HISUI_WEATHER.flatMap(([, w]) => (table.has(w) ? [w] : []))
    : HISUI_WEATHER.flatMap(([key, w]) => (ticked(named.get(key)) ? [w] : []));
  const fixedAlpha = named.get('alpha') === 'yes';
  const normal = levels(level ?? '', where);
  const alpha = levels(alphaLevel ?? '', where);
  return Array.from({ length: Math.max(normal.length, alpha.length, 1) }, (_, i) => {
    const n = normal[i] ?? (normal.length === 1 ? normal[0] : undefined);
    const a = alpha[i] ?? (alpha.length === 1 ? alpha[0] : undefined);
    return {
      dex: dexCell(dex!, where),
      ...(n && !fixedAlpha ? { minLevel: n[0], maxLevel: n[1] } : {}),
      ...(a ?? (fixedAlpha ? n : undefined) ? { alphaMinLevel: (a ?? n)![0], alphaMaxLevel: (a ?? n)![1] } : {}),
      ...(fixedAlpha ? { fixedAlpha: true as const } : {}),
      ...(times.length > 0 ? { times } : {}),
      ...(weather.length > 0 ? { weather } : {}),
    };
  });
}

const ZA_WEATHER: readonly WildWeather[] = ['clear', 'sunny', 'cloudy', 'rain', 'fog'];

/** One `Catch/entryza` row: number, name, level, all day or a tick for day and night, all weather or a tick for each of the five. */
function zaRow(body: string, where: string): SpawnRow[] {
  const { positional, named } = read(body);
  const [dex, , level, allDay, day, night, allWeather] = positional;
  const times: WildTime[] = ticked(allDay) ? ['day', 'night'] : [...(ticked(day) ? ['day' as const] : []), ...(ticked(night) ? ['night' as const] : [])];
  const weather = ticked(allWeather) ? [...ZA_WEATHER] : ZA_WEATHER.filter((_, i) => ticked(positional[7 + i]));
  const alpha = named.get('alpha') === 'yes';
  return levels(level ?? '', where).map(([min, max]) => ({
    dex: dexCell(dex!, where), kind: 'wild',
    ...(alpha ? { alphaMinLevel: min, alphaMaxLevel: max, fixedAlpha: true as const } : { minLevel: min, maxLevel: max }),
    ...(times.length > 0 ? { times } : {}),
    ...(weather.length > 0 ? { weather } : {}),
  }));
}

/** The kind and terrain a `catch/div` label gives the rows below it, or the reason they are not read. */
function hisuiDivision(label: string): { kind: SpawnKind; terrain?: WildTerrain } | string {
  if (/space-time distortion/i.test(label)) return { kind: 'distortion' };
  if (/mass outbreak/i.test(label)) return { kind: 'mass-outbreak' };
  if (/fixed alpha|unown research notes/i.test(label)) return { kind: 'fixed' };
  if (/shaking trees/i.test(label)) return { kind: 'wild', terrain: 'shaking-tree' };
  if (/shaking ore/i.test(label)) return { kind: 'wild', terrain: 'ore-deposit' };
  if (/in the air|flying/i.test(label)) return { kind: 'wild', terrain: 'air' };
  if (/^water$/i.test(label)) return { kind: 'wild', terrain: 'water-surface' };
  if (/gift|special|boxes/i.test(label)) return 'gift and special rows';
  return `rows under "${label.slice(0, 30)}"`;
}

function zaDivision(label: string): { kind: SpawnKind } | string {
  if (/fixed alpha/i.test(label)) return { kind: 'wild' };
  return /gift/i.test(label) ? 'gift rows' : 'mission-only rows';
}

const HEADER = /^\{\{\s*catch\/header(?:\/(?:la|za|9))?\s*\|(.*)\}\}\s*$/i;
const DIVISION = /^\{\{\s*catch\/div\s*\|[^|]*\|([\s\S]*)\}\}\s*$/i;

function readPage(wikitext: string, title: string, template: 'entry9' | 'entryla' | 'entryza'): SpawnPage {
  const where = `${title} ${template}`;
  const entry = new RegExp(`^\\{\\{\\s*catch/${template}\\s*\\|(.*)\\}\\}\\s*$`, 'i');
  const rows: SpawnRow[] = [];
  const skipped: Record<string, number> = {};
  let division: { kind: SpawnKind; terrain?: WildTerrain } | string = { kind: 'wild' };
  let table = new Set<WildWeather>();
  for (const line of wikitext.replace(/<!--[\s\S]*?-->/g, '').split('\n')) {
    const header = HEADER.exec(line);
    if (header) {
      const { named } = read(header[1]!);
      table = new Set(HISUI_WEATHER.flatMap(([key, w]) => (named.get(key) === 'no' ? [] : [w])));
      division = { kind: 'wild' };
      continue;
    }
    const label = DIVISION.exec(line);
    if (label && template !== 'entry9') {
      const text = label[1]!.replace(/\{\{color2\|[^|]*\|[^|{}]*\|?([^{}]*)\}\}/g, (m, shown: string) => shown || m.split('|')[2]!.replace(/\}\}$/, ''));
      division = template === 'entryla' ? hisuiDivision(text) : zaDivision(text);
      continue;
    }
    const match = entry.exec(line.trim());
    if (!match) continue;
    if (typeof division === 'string') { skipped[division] = (skipped[division] ?? 0) + 1; continue; }
    const { kind, terrain } = division;
    if (template === 'entry9') rows.push(...paldeaRow(match[1]!, where));
    else if (template === 'entryza') rows.push(...zaRow(match[1]!, where));
    else rows.push(...hisuiRow(match[1]!, table, where).map(r => ({ ...r, kind, ...(r.fixedAlpha ? { kind: 'fixed' as const } : {}), ...(terrain ? { terrain: [terrain] } : {}) })));
  }
  return { page: squash(title), rows, skipped };
}

/** The Great Crater's page has no catch template: its one list is a table of fixed encounters, each a species, its levels and the games. */
function readFixedTable(wikitext: string, title: string): SpawnPage {
  const table = /\|\+\s*Fixed Encounters([\s\S]*?)\n\|\}/.exec(wikitext)?.[1] ?? fail(title, 'has no Fixed Encounters table');
  const rows = [...table.matchAll(/\|\s*\{\{p\|([^}|]+)\}\}\s*\|\|\s*([\d, ]+?)\s*\|\|\s*S\/V/g)]
    .flatMap(m => m[2]!.split(',').map(level => ({ dex: squash(m[1]!), kind: 'fixed' as const, level: Number(level.trim()) })));
  if (rows.length === 0) fail(title, 'has no rows in its Fixed Encounters table');
  return { page: squash(title), rows, skipped: {} };
}

/** A course of the Pokéwalker and how the page says it unlocks. */
export interface WalkerCourseRow {
  course: string;
  watts?: number;
  nationalDex?: true;
  special?: 'foreign-pokemon' | 'jirachi' | 'event';
}

export function extractPokewalkerCourses(wikitext: string, where: string): WalkerCourseRow[] {
  const areas = /\n==\s*Areas\s*==([\s\S]*?)\n==[^=]/.exec(wikitext)?.[1] ?? fail(where, 'has no Areas section');
  let post = false;
  const rows: WalkerCourseRow[] = [];
  for (const block of areas.split(/\n(?=\|[-+])/)) {
    if (/Post-\[\[National/.test(block)) post = true;
    if (/'''Special'''/.test(block)) post = false;
    const match = /\{\{pw\|([^}]+)\}\}\s*\n\|\s*(?:style="[^"]*"\s*\|)?\s*([^\n]*)/.exec(block);
    if (!match) continue;
    const course = squash(match[1]!);
    const how = match[2]!;
    const watts = /^([\d,]+) watts/.exec(how)?.[1];
    const special = /Global Trade System/.test(how) ? 'foreign-pokemon' : /Jirachi/.test(how) ? 'jirachi' : /^Event download/.test(how) ? 'event' : undefined;
    if (!watts && !special && !/^Default/.test(how)) fail(where, `the course ${course} unlocks by ${JSON.stringify(how.slice(0, 30))}`);
    rows.push({ course, ...(watts ? { watts: Number(watts.replaceAll(',', '')) } : {}), ...(post ? { nationalDex: true as const } : {}), ...(special ? { special } : {}) });
  }
  return rows;
}

const spawns = (titles: readonly string[], template: 'entry9' | 'entryla' | 'entryza'): BulbapediaPage => ({
  title: `Template:Catch/${template}`,
  version: 1,
  titles,
  extract: () => [],
  extractMembers: pages => pages.map(p => (p.title === 'Great Crater of Paldea' ? readFixedTable(p.wikitext, p.title) : readPage(p.wikitext, p.title, template))),
});

export const SPAWN_PAGES: Readonly<Record<string, BulbapediaPage>> = {
  [PALDEA_SPAWNS_PAGE]: spawns(PALDEA_TITLES, 'entry9'),
  [HISUI_SPAWNS_PAGE]: spawns(HISUI_TITLES, 'entryla'),
  [ZA_SPAWNS_PAGE]: spawns(ZA_TITLES, 'entryza'),
  [POKEWALKER_PAGE]: { title: 'Pokéwalker', version: 1, extract: extractPokewalkerCourses },
};

export { readPage as readSpawnPage };
