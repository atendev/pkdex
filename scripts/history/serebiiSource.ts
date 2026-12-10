import { toId } from '../ids/toId';
import type { SourceCache } from '../pipeline/cache';
import { sha256 } from '../pipeline/hash';

export const SEREBII_SITE = 'https://www.serebii.net';
/** The client name sent with every request. It names the tool and carries nothing about the project or its maintainers. */
export const SEREBII_USER_AGENT = 'pkdex-data-build';
/** The pause between two requests, in milliseconds. */
export const SEREBII_DELAY_MS = 3000;

/**
 * The pages the build reads, by id: the two Legends: Arceus move pages, the two wild held item lists (Brilliant Diamond and Shining Pearl, Scarlet and
 * Violet) and the two zone lists (Legends: Z-A wild zones, Legends: Arceus mass outbreaks). The Arceus items, new items and items carried pages hold effect
 * text, locations and drop chances, none of which has a pkdex field, and the Z-A pages hold no PP or accuracy: they were read by hand once (ADR 0005,
 * 2026-12-10) and are not read by the build.
 */
export const SEREBII_PAGES = {
  'arceus/attacks': '/legendsarceus/attacks.shtml',
  'arceus/movemastery': '/legendsarceus/movemastery.shtml',
  'bdsp/holditems': '/brilliantdiamondshiningpearl/holditems.shtml',
  'sv/wildholditems': '/scarletviolet/wildholditems.shtml',
  'za/wildzones': '/legendsz-a/wildzones.shtml',
  'arceus/massoutbreaks': '/legendsarceus/massoutbreaks.shtml',
} as const;
export type SerebiiPage = keyof typeof SEREBII_PAGES;

export const serebiiUrl = (page: SerebiiPage): string => `${SEREBII_SITE}${SEREBII_PAGES[page]}`;

/** A name as a join key: lower case, letters and digits only. The page's own link names are the keys, so no displayed name is kept. */
export const squash = (name: string): string => {
  try {
    return toId(name).replace(/-/g, '');
  } catch {
    return '';
  }
};

/** One row of the attacks page. `power` is 0 where the page gives none. `accuracy` is 101 where the move never misses, as the page writes it. */
export interface SerebiiArceusMove {
  key: string;
  type: string;
  category: 'physical' | 'special' | 'status';
  pp: number;
  power: number;
  accuracy: number;
}

/** The standard-style power and accuracy of the move mastery page, which holds them for the moves that deal damage or can miss. 0 is none. */
export interface SerebiiMastery {
  key: string;
  power: number;
  accuracy: number;
}

/** One row of a wild held item list: the species' national number and join key, and each item with the chance the page gives, in percent. */
export interface SerebiiHeldRow {
  dex: number;
  key: string;
  items: { item: string; rarity: number }[];
}

/** One zone of a zone list, with the join keys of its species. The zone is a number or a short key, never a name the page shows. */
export interface SerebiiZone {
  zone: string;
  species: string[];
}

/** The compact extract that the cache holds and the build reads. Numbers and join keys only: no effect text, name or page. */
export interface SerebiiData {
  site: string;
  retrieved: string;
  /** SHA-256 of each page's extracted numbers (canonical JSON of what the page contributed), keyed by page id. The pages themselves are not kept. */
  pages: Record<string, string>;
  arceus: { moves: SerebiiArceusMove[]; mastery: SerebiiMastery[]; outbreaks: SerebiiZone[] };
  heldItems: { bdsp: SerebiiHeldRow[]; sv: SerebiiHeldRow[] };
  za: { zones: SerebiiZone[] };
}

export interface SerebiiDeps {
  cache: SourceCache;
  /** Replaceable for tests. Resolves to the extract. */
  fetchSerebii?: () => Promise<SerebiiData>;
}

const fail = (where: string, why: string): never => { throw new Error(`Serebii ${where}: ${why}`); };

const TYPES: ReadonlySet<string> = new Set([
  'normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel', 'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark', 'fairy',
]);
const CATEGORIES: Readonly<Record<string, SerebiiArceusMove['category']>> = { physical: 'physical', special: 'special', other: 'status' };

const cell = (value: string | undefined, where: string, what: string, min: number, max: number): number => {
  const trimmed = value?.trim();
  if (trimmed === '--') return 0;
  const n = trimmed === undefined || !/^\d+$/.test(trimmed) ? NaN : Number(trimmed);
  if (!Number.isInteger(n) || n < min || n > max) return fail(where, `${what} is ${JSON.stringify(value)}, outside ${min} to ${max}`);
  return n;
};

const pageHash = (value: unknown): string => sha256(JSON.stringify(value));

const ANCHOR = /<a href="\/attackdex-swsh\/([a-z0-9-]+)\.shtml">/g;

/** The attacks page: one table row per move, with its type and category icons and the PP, power and accuracy cells. The effect text is not read. */
export function parseAttacks(html: string, where: string): SerebiiArceusMove[] {
  const anchors = [...html.matchAll(ANCHOR)].length;
  const out: SerebiiArceusMove[] = [];
  const row = /<a href="\/attackdex-swsh\/([a-z0-9-]+)\.shtml">[^<]*<\/a>\s*<\/td>\s*<td class="cen">\s*<img src="[^"]*\/type\/([a-z]+)\.\w+">\s*<\/td>\s*<td class="cen">\s*<img src="[^"]*\/type\/([a-z]+)\.\w+">\s*<\/td>\s*<td class="cen">\s*([^<]*?)\s*<\/td>\s*<td class="cen">\s*([^<]*?)\s*<\/td>\s*<td class="cen">\s*([^<]*?)\s*<\/td>/g;
  for (const [, slug, type, category, pp, power, accuracy] of html.matchAll(row)) {
    const at = `${where} ${JSON.stringify(slug)}`;
    if (!TYPES.has(type!)) fail(at, `type ${JSON.stringify(type)} is unknown`);
    const cat = CATEGORIES[category!] ?? fail(at, `category ${JSON.stringify(category)} is unknown`);
    out.push({ key: squash(slug!), type: type!, category: cat, pp: cell(pp, at, 'the PP', 1, 64), power: cell(power, at, 'the power', 0, 255), accuracy: cell(accuracy, at, 'the accuracy', 0, 101) });
  }
  // A row the pattern skips would silently leave a move out, so the count of rows must equal the count of move links.
  if (anchors === 0 || out.length !== anchors) fail(where, `${anchors} move links but ${out.length} rows read`);
  if (new Set(out.map(m => m.key)).size !== out.length) fail(where, 'lists a move twice');
  return out;
}

/** The move mastery page: per move, a Power and Accuracy table in the order Agile, Std, Strong power, then Std and Strong accuracy. Only the standard values are read. */
export function parseMastery(html: string, where: string): SerebiiMastery[] {
  const parts = html.split(ANCHOR);
  const out: SerebiiMastery[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    const chunk = parts[i + 1]!;
    // The next move's row starts the next part, so a table before the next link belongs to this move.
    const start = chunk.indexOf('Power & Accuracy');
    if (start < 0) continue;
    const table = chunk.slice(start, chunk.indexOf('</table>', start));
    const heads = [...table.matchAll(/<td class="fooevo">([^<]*)<\/td>/g)].map(m => m[1]!.trim());
    const values = [...table.matchAll(/<td class="cen">([^<]*)<\/td>/g)].map(m => m[1]!.trim());
    if (heads.join('|') !== 'Agile Power|Std Power|Strong Power|Std Accuracy|Strong Accuracy' || values.length !== 5) fail(`${where} ${parts[i]}`, `Power & Accuracy table reads ${JSON.stringify(heads)} with ${values.length} values`);
    const at = `${where} ${JSON.stringify(parts[i])}`;
    out.push({ key: squash(parts[i]!), power: cell(values[1], at, 'the Std Power', 0, 255), accuracy: cell(values[3], at, 'the Std Accuracy', 0, 101) });
  }
  if (new Set(out.map(m => m.key)).size !== out.length) fail(where, 'lists a move twice');
  return out;
}

const HELD_ROW = /<td align="center" class="fooinfo">\s*#(\d+)\s*<\/td>/g;

/**
 * A wild held item list: one table row per species, opened by its `#number` cell, with the species' link (`/<dex>/<name>/`), and the items as
 * `/itemdex/<name>.shtml` links each followed by ` - <chance>%`. The abilities, types and names the row also shows are not read.
 */
export function parseHeldItems(html: string, where: string, dexFolder: string): SerebiiHeldRow[] {
  const parts = html.split(HELD_ROW);
  const link = new RegExp(`<a href="/${dexFolder}/([^"/]+)/?">`);
  const out: SerebiiHeldRow[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    const dex = Number(parts[i]);
    const body = parts[i + 1]!;
    const at = `${where} #${parts[i]}`;
    const key = squash(link.exec(body)?.[1] ?? fail(at, 'has no species link'));
    const items = [...body.matchAll(/<a href="\/itemdex\/([a-z0-9-]+)\.shtml">[\s\S]*?<\/a>\s*-\s*(\d+)%/g)].map(m => ({ item: squash(m[1]!), rarity: cell(m[2], at, 'the chance', 1, 100) }));
    if (items.length === 0) fail(at, 'holds no item');
    out.push({ dex, key, items });
  }
  if (!Number.isInteger(out.length) || (parts.length - 1) / 2 !== out.length) fail(where, 'reads a different number of rows than it has');
  return out;
}

/** The Legends: Z-A wild zones: one row per zone whose first link is `/pokearth/lumiosecity/wildzone<N>.shtml`. */
export function parseWildZones(html: string, where: string): SerebiiZone[] {
  const rows = html.split('<tr>').filter(r => /\/pokearth\/lumiosecity\/wildzone\d+\.shtml/.test(r));
  const out: SerebiiZone[] = [];
  for (const row of rows) {
    const zone = /wildzone(\d+)\.shtml/.exec(row)![1]!;
    const species = [...new Set([...row.matchAll(/<a href="\/pokedex-sv\/([^"/]+)\/?">[A-Za-z]/g)].map(m => squash(m[1]!)))];
    if (species.length === 0) fail(`${where} ${zone}`, 'holds no species');
    out.push({ zone, species });
  }
  if (new Set(out.map(z => z.zone)).size !== out.length) fail(where, 'lists a zone twice');
  return out;
}

/**
 * The Legends: Arceus mass outbreaks: one block per area, opened by the area's heading cell, with a link to each species under it. The area's join key
 * is its heading squashed, and no other text is kept.
 */
export function parseOutbreaks(html: string, where: string): SerebiiZone[] {
  const list = html.slice(Math.max(0, html.indexOf('List of Pok')));
  const out: SerebiiZone[] = [];
  for (const part of list.split('<td class="fooblack" colspan="6"><h3 style="font-size:10pt">').slice(1)) {
    const zone = squash(/^([^<]+)</.exec(part)?.[1] ?? fail(where, 'an area has no heading'));
    const species = [...new Set([...part.matchAll(/<a href="\/pokedex-swsh\/([^"/]+)\/?">[A-Za-z]/g)].map(m => squash(m[1]!)))];
    if (zone === '' || species.length === 0) fail(`${where} ${zone}`, 'holds no species');
    out.push({ zone, species });
  }
  if (new Set(out.map(z => z.zone)).size !== out.length) fail(where, 'lists an area twice');
  return out;
}

/**
 * Reads the pages into the extract. `pages` maps a page id to its HTML. A page that does not parse, a list that is empty, or a value outside its range
 * fails with the page and entry. The page text is read only to take numbers and join keys, and none of it is kept.
 */
export function extractSerebii(pages: Readonly<Record<string, string>>, retrieved: string): SerebiiData {
  const hashes: Record<string, string> = {};
  const read = <T>(page: SerebiiPage, parse: (html: string, where: string) => T[]): T[] => {
    const html = pages[page] ?? fail(page, 'is missing');
    const rows = parse(html, page);
    if (rows.length === 0) fail(page, 'holds no entries');
    hashes[page] = pageHash(rows);
    return rows;
  };
  const moves = read('arceus/attacks', parseAttacks);
  const mastery = read('arceus/movemastery', parseMastery);
  const bdsp = read('bdsp/holditems', (html, where) => parseHeldItems(html, where, 'pokedex-swsh'));
  const sv = read('sv/wildholditems', (html, where) => parseHeldItems(html, where, 'pokedex-sv'));
  const zones = read('za/wildzones', parseWildZones);
  const outbreaks = read('arceus/massoutbreaks', parseOutbreaks);
  return {
    site: SEREBII_SITE, retrieved, pages: Object.fromEntries(Object.entries(hashes).sort(([a], [b]) => (a < b ? -1 : 1))),
    arceus: { moves, mastery, outbreaks }, heldItems: { bdsp, sv }, za: { zones },
  };
}

/** The `Disallow` prefixes of the `*` group of a robots.txt. Only the plain prefix rules the site uses are understood. */
export function robotsDisallowed(robots: string): string[] {
  const out: string[] = [];
  let applies = false;
  for (const raw of robots.split('\n')) {
    const line = raw.replace(/#.*/, '').trim();
    const m = /^([A-Za-z-]+):\s*(.*)$/.exec(line);
    if (!m) continue;
    const [, key, value] = m;
    if (key!.toLowerCase() === 'user-agent') applies = value === '*';
    else if (applies && key!.toLowerCase() === 'disallow' && value) out.push(value);
  }
  return out;
}

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/**
 * Reads every page, one request at a time with a pause between, under a generic client name. The site's robots.txt is read first and a page under a
 * disallowed prefix is refused. Any status other than 200 stops the whole fetch: a refusal is never retried or worked around.
 */
export async function fetchSerebiiPages(now: () => string = () => new Date().toISOString().slice(0, 10), delayMs = SEREBII_DELAY_MS): Promise<SerebiiData> {
  const get = async (url: string): Promise<string> => {
    const response = await fetch(url, { headers: { 'user-agent': SEREBII_USER_AGENT } });
    if (response.status !== 200) throw new Error(`Serebii answered ${response.status} for ${url}. The source is not read any further.`);
    return response.text();
  };
  const disallowed = robotsDisallowed(await get(`${SEREBII_SITE}/robots.txt`));
  const pages: Record<string, string> = {};
  for (const page of Object.keys(SEREBII_PAGES) as SerebiiPage[]) {
    if (disallowed.some(prefix => SEREBII_PAGES[page].startsWith(prefix))) throw new Error(`Serebii robots.txt disallows ${SEREBII_PAGES[page]}`);
    await sleep(delayMs);
    pages[page] = await get(serebiiUrl(page));
  }
  return extractSerebii(pages, now());
}

export async function fetchSerebiiSource(deps: SerebiiDeps): Promise<{ value: SerebiiData; fetchedAt: string }> {
  const entry = await deps.cache.get('serebii', 'extract', `GET ${SEREBII_SITE} ${Object.keys(SEREBII_PAGES).join(',')}`, null, async () =>
    JSON.stringify(await (deps.fetchSerebii ?? (() => fetchSerebiiPages()))()),
  );
  const value = JSON.parse(entry.body) as SerebiiData;
  if (!value.arceus?.moves?.length || !value.arceus.mastery?.length) throw new Error('Serebii cache holds no Legends: Arceus lists');
  if (!value.heldItems?.bdsp?.length || !value.heldItems.sv?.length) throw new Error('Serebii cache holds no wild held item lists');
  if (!value.za?.zones?.length || !value.arceus.outbreaks?.length) throw new Error('Serebii cache holds no zone lists');
  return { value, fetchedAt: entry.fetchedAt };
}
