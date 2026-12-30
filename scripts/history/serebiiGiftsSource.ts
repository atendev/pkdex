import { sourceAdapter, type Fetched } from '../pipeline/adapter';
import type { SourceCache } from '../pipeline/cache';
import { sha256 } from '../pipeline/hash';
import type { Stat } from '../../src/records';
import type { ChampionsGift, StatPoints } from './bulbapediaGiftsSource';
import { robotsDisallowed, SEREBII_DELAY_MS, SEREBII_SITE, SEREBII_USER_AGENT, squash } from './serebiiSource';

export const CHAMPIONS_GIFTS_PATH = '/pokemonchampions/giftpokemon.shtml';

/** One gift of Serebii's Champions gift page, which gives no gender and no ball other than in its picture. */
export interface SerebiiGift {
  dex: number;
  species: string;
  ability: string;
  nature: string;
  moves: string[];
  statPoints: StatPoints;
  /** Absent where the page leaves the cell blank. */
  startDate?: string;
  endDate?: string;
}

export interface SerebiiGiftsData {
  site: string;
  retrieved: string;
  sha256: string;
  gifts: SerebiiGift[];
}

const fail = (why: string): never => { throw new Error(`Serebii ${CHAMPIONS_GIFTS_PATH}: ${why}`); };

const STATS: Readonly<Record<string, Stat>> = { HP: 'hp', Atk: 'atk', Def: 'def', SAtk: 'spa', SDef: 'spd', Speed: 'spe' };

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function readDate(cell: string): string | undefined {
  const text = cell.replace(/&nbsp;/g, ' ').trim();
  // A blank cell, or one the page filled with a year alone, gives no date.
  if (!text || /^\d{4}$/.test(text)) return undefined;
  const [, day, month, year] = /^(\d{1,2}) ([A-Z][a-z]+) (\d{4})$/.exec(text) ?? fail(`the date ${JSON.stringify(text)} is not understood`);
  const index = MONTHS.indexOf(month!);
  if (index < 0) fail(`the month ${month} is not known`);
  return `${year}-${String(index + 1).padStart(2, '0')}-${day!.padStart(2, '0')}`;
}

export function extractSerebiiGifts(html: string): SerebiiGift[] {
  const [, ...tables] = html.split('<table class="eventpoke">');
  if (tables.length === 0) fail('no gift table');
  return tables.map(table => {
    const read = (pattern: RegExp, what: string): string => pattern.exec(table)?.[1] ?? fail(`a gift has no ${what}`);
    const dex = Number(read(/\/pokemonhome\/pokemon\/(\d+)(?:-[a-z]+)?\.png/, 'picture'));
    const species = squash(read(/\/pokemonhome\/pokemon\/[^"]+" loading="lazy" alt="([^"(]+)/, 'name').trim());
    const statPoints = Object.fromEntries([...table.matchAll(/<tr><td>(HP|Atk|Def|SAtk|SDef|Speed)<\/td><td>\+(\d+)<\/td><\/tr>/g)].map(m => [STATS[m[1]!]!, Number(m[2])]));
    if (Object.keys(statPoints).length !== 6) fail(`the gift of ${species} has not six stat points`);
    const moves = [...table.matchAll(/<a href="\/attackdex-champions\/[a-z0-9-]+\.shtml">([^<]+)<\/a>/g)].map(m => squash(m[1]!));
    if (moves.length === 0 || moves.length > 4) fail(`the gift of ${species} has ${moves.length} moves`);
    const [, start, end] = /End Date<\/td>\s*<\/tr>\s*<tr>\s*<td>([^<]*)<\/td>\s*<td>([^<]*)<\/td>\s*<\/tr>\s*<\/table>/.exec(table) ?? fail(`the gift of ${species} has no dates`);
    const startDate = readDate(start!);
    const endDate = readDate(end!);
    return {
      dex,
      species,
      ability: squash(read(/Ability:<\/td><td>(?:<a [^>]*>)?(?:<u>)?([^<]+)/, 'ability')),
      nature: squash(read(/Nature:<\/td><td>([^<]+)/, 'nature')),
      moves,
      statPoints: Object.fromEntries(Object.entries(statPoints).filter(([, value]) => value !== 0)),
      ...(startDate ? { startDate } : {}),
      ...(endDate ? { endDate } : {}),
    };
  });
}

export interface GiftDifference {
  dex: number;
  /** Bulbapedia's. */
  startDate: string;
  field: 'ability' | 'nature' | 'moves' | 'statPoints' | 'startDate' | 'endDate';
  bulbapedia: unknown;
  serebii: unknown;
}

export interface MergedGifts {
  /** Every Bulbapedia gift, with Serebii's end date where Bulbapedia has none. */
  gifts: ChampionsGift[];
  /** Serebii's gifts that match none of Bulbapedia's. */
  serebiiOnly: SerebiiGift[];
  differences: GiftDifference[];
}

const canonical = (value: unknown): string =>
  JSON.stringify(value, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));

const days = (a: string, b: string): number => Math.abs(Date.parse(a) - Date.parse(b)) / 86_400_000;

/**
 * How far apart two gifts of one species are, or nothing where they are different gifts. One page may date a competition reward by the competition, so near dates match.
 * The same moves match at any distance, since a page can also give a battle pass the wrong season's dates.
 */
function distance(b: ChampionsGift, s: SerebiiGift): number | undefined {
  const moves = canonical(b.moves) === canonical(s.moves);
  const apart = s.startDate === undefined ? undefined : days(b.startDate, s.startDate);
  if (apart !== undefined && apart <= 10) return apart + (moves ? 0 : 0.5);
  return moves ? 11 + (apart ?? 0) : undefined;
}

/** Bulbapedia ships and Serebii fills (ticket 012). Of the gifts of one species the nearest pair is matched first. */
export function mergeChampionsGifts(bulbapedia: readonly ChampionsGift[], serebii: readonly SerebiiGift[]): MergedGifts {
  const pairs = bulbapedia.flatMap((b, i) => serebii.flatMap((s, j) => {
    const score = b.dex === s.dex ? distance(b, s) : undefined;
    return score === undefined ? [] : [{ i, j, score }];
  })).sort((a, b) => a.score - b.score);
  const matched = new Map<number, number>();
  const used = new Set<number>();
  for (const { i, j } of pairs) {
    if (matched.has(i) || used.has(j)) continue;
    matched.set(i, j);
    used.add(j);
  }
  const differences: GiftDifference[] = [];
  const gifts = bulbapedia.map((gift, i) => {
    const other = matched.has(i) ? serebii[matched.get(i)!]! : undefined;
    if (!other) return gift;
    for (const field of ['ability', 'nature', 'moves', 'statPoints', 'startDate', 'endDate'] as const) {
      if (other[field] !== undefined && gift[field] !== undefined && canonical(gift[field]) !== canonical(other[field])) {
        differences.push({ dex: gift.dex, startDate: gift.startDate, field, bulbapedia: gift[field], serebii: other[field] });
      }
    }
    return gift.endDate === undefined && other.endDate !== undefined ? { ...gift, endDate: other.endDate } : gift;
  });
  return { gifts, serebiiOnly: serebii.filter((_, j) => !used.has(j)), differences };
}

/** robots.txt first, then the one page, under the generic client name. Any status other than 200 stops it. */
export async function fetchSerebiiGiftsPage(delayMs = SEREBII_DELAY_MS): Promise<string> {
  const get = async (url: string): Promise<string> => {
    const response = await fetch(url, { headers: { 'user-agent': SEREBII_USER_AGENT } });
    if (response.status !== 200) throw new Error(`Serebii ${url} answered ${response.status}. The source is not read any further.`);
    return new TextDecoder('windows-1252').decode(await response.arrayBuffer());
  };
  if (robotsDisallowed(await get(`${SEREBII_SITE}/robots.txt`)).some(prefix => CHAMPIONS_GIFTS_PATH.startsWith(prefix))) fail('robots.txt disallows the page');
  await new Promise<void>(resolve => setTimeout(resolve, delayMs));
  return get(`${SEREBII_SITE}${CHAMPIONS_GIFTS_PATH}`);
}

/** The cache holds the extract, never the page. */
export async function fetchSerebiiGifts(
  cache: SourceCache, fetchPage: () => Promise<string> = fetchSerebiiGiftsPage,
): Promise<{ value: SerebiiGiftsData; fetchedAt: string }> {
  const entry = await cache.get('serebiigifts', 'extract', `GET ${SEREBII_SITE}${CHAMPIONS_GIFTS_PATH} v1`, null, async () => JSON.stringify(extractSerebiiGifts(await fetchPage())));
  const gifts = JSON.parse(entry.body) as SerebiiGift[];
  return { value: { site: SEREBII_SITE, retrieved: entry.fetchedAt.slice(0, 10), sha256: sha256(entry.body), gifts }, fetchedAt: entry.fetchedAt };
}

export const serebiiGiftsAdapter = sourceAdapter({
  refresh: 'serebiigifts',
  seed: 'rawSerebiiGifts',
  fixture: 'serebiigifts',
  fetch: cache => fetchSerebiiGifts(cache),
  check(_: SerebiiGiftsData) {},
  record: ({ value }: Fetched<SerebiiGiftsData>) => ({ site: value.site, path: CHAMPIONS_GIFTS_PATH, retrieved: value.retrieved, sha256: value.sha256 }),
});
