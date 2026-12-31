/**
 * What the eatery build reads beside Bulbapedia (ticket 037): Serebii's Paldea meals page, to check Bulbapedia's copy of the dish
 * descriptions and to fill the Meal Power levels Bulbapedia lacks, and its Legends: Z-A cafés page, to compare the menus. For the reward
 * files (decision ticket 039) it reads the Battle Buffet, food court and Galar town pages. No Serebii text ships: a description is kept
 * only in its comparison form.
 */
import { sourceAdapter, type Fetched } from '../pipeline/adapter';
import type { SourceCache } from '../pipeline/cache';
import { sha256 } from '../pipeline/hash';
import { comparable } from '../build/lib/secondSource';
import { htmlRows } from './cookingChecksSource';
import { robotsDisallowed, SEREBII_DELAY_MS, SEREBII_SITE, SEREBII_USER_AGENT } from './serebiiSource';

export const SEREBII_EATERY_PATHS = { meals: '/scarletviolet/restaurantmeals.shtml', cafes: '/legendsz-a/cafes.shtml' } as const;
export const SEREBII_REWARD_PATHS = {
  buffet: '/sunmoon/battlebuffet.shtml', foodCourt: '/omegarubyalphasapphire/foodcourt.shtml',
  motostoke: '/pokearth/galar/motostoke.shtml', hammerlocke: '/pokearth/galar/hammerlocke.shtml', wyndon: '/pokearth/galar/wyndon.shtml',
} as const;
const TOWNS = ['motostoke', 'hammerlocke', 'wyndon'] as const;

export interface SerebiiMeal {
  name: string;
  /** Comparable description text. */
  text: string;
  price: number;
  mealPowers: { power: string; type?: string; level: number }[];
}

export interface SerebiiCafe { name: string; menu: { name: string; price: number }[] }

export interface EateryChecks {
  retrieved: string;
  sha256: Record<string, string>;
  meals: SerebiiMeal[];
  cafes: SerebiiCafe[];
  /** Comparable text of the Battle Buffet page above its trainers. */
  buffet: string;
  foodCourt: { name: string; price: number; turns: number }[];
  /** The items each town's page gives for beating its Café Master. */
  cafeRewards: { location: string; items: string[] }[];
}

const fail = (where: string, why: string): never => { throw new Error(`Eatery checks, ${where}: ${why}`); };

const decoded = (html: string) => html.replace(/&eacute;/g, 'é').replace(/&amp;/g, '&').replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code))).trim();

const number = (text: string) => Number(text.replace(/,|BP/g, ''));

export function extractSerebiiMeals(html: string): SerebiiMeal[] {
  const rows = [...html.matchAll(/<img src="meals\/\d+\.\w+"[\s\S]*?<\/td>\s*<td class="cen">([^<]+)<\/td>\s*<td class="fooinfo">([\s\S]*?)<\/td>\s*<td class="cen">([^<]+)<\/td>\s*<td class="fooinfo"[^>]*>([\s\S]*?)<\/td>/g)];
  if (rows.length < 80) fail('meals', `${rows.length} dishes read`);
  return rows.map(([, name, text, price, powers]) => ({
    name: decoded(name!), text: comparable(decoded(text!)), price: number(price!),
    mealPowers: powers!.split(/<br\s*\/?>/).flatMap(line => {
      const m = /^(.+? Power)(?:: ([A-Za-z]+))?\s+Lv\. (\d)$/.exec(decoded(line).replace(/\s+/g, ' '));
      return m ? [{ power: m[1]!, ...(m[2] ? { type: m[2] } : {}), level: Number(m[3]) }] : [];
    }),
  }));
}

export function extractSerebiiCafes(html: string): SerebiiCafe[] {
  const cafes = [...html.matchAll(/<td class="fooinfo" valign="top">([^<]*Caf[^<]*)<\/td>[\s\S]*?<table align="center">([\s\S]*?)<\/table>/g)].map(([, name, menu]) => ({
    name: decoded(name!),
    // The first row is the heading.
    menu: htmlRows(menu!).slice(1).map(([item, price]) => ({ name: decoded(item!), price: number(price!) })),
  }));
  if (cafes.length < 15) fail('cafés', `${cafes.length} menus read`);
  if (cafes.some(c => c.menu.length === 0 || c.menu.some(row => !Number.isInteger(row.price)))) fail('cafés', 'a menu row is not a name and a price');
  return cafes;
}

export function extractSerebiiBuffet(html: string): string {
  const intro = /<main>([\s\S]*?)Battle Buffet Trainers/.exec(html)?.[1] ?? fail('buffet', 'no text above the trainers');
  return comparable(decoded(intro.replace(/<[^>]+>/g, ' ')));
}

export function extractSerebiiFoodCourt(html: string): EateryChecks['foodCourt'] {
  const meals = [...html.matchAll(/<b><a name="\w+"><\/a>([^<]+)<\/b>[\s\S]*?<b>Cost<\/b>: ([\d,]+)<br \/>\s*<b>Turns to complete<\/b>[;:] (\d+)/g)]
    .map(([, name, price, turns]) => ({ name: decoded(name!), price: number(price!), turns: Number(turns) }));
  return meals.length === 3 ? meals : fail('food court', `${meals.length} meals read`);
}

export function extractSerebiiCafeRewards(html: string, location: string): string[] {
  const items = [...html.matchAll(/<a href="\/itemdex\/[^"]*">([^<]+)<\/a><\/td>\s*<td[^>]*>Defeat (?:the )?(?:Battle )?Caf(?:é|&eacute;)[^<]*<\/td>/g)].map(m => decoded(m[1]!));
  return items.length >= 10 ? [...new Set(items)] : fail(location, `${items.length} café rewards read`);
}

/** One Serebii page can mix UTF-8 and Windows-1252 bytes, so each UTF-8 sequence is read as UTF-8 and any other byte as Windows-1252. */
export function decodedPage(bytes: ArrayBuffer): string {
  const windows = new TextDecoder('windows-1252');
  return Buffer.from(bytes).toString('latin1')
    .replace(/[\xC2-\xDF][\x80-\xBF]|[\xE0-\xEF][\x80-\xBF]{2}|[\xF0-\xF4][\x80-\xBF]{3}|[\x80-\x9F]/g, m =>
      m.length > 1 ? Buffer.from(m, 'latin1').toString('utf8') : windows.decode(Buffer.from(m, 'latin1')));
}

async function get(path: string): Promise<string> {
  const response = await fetch(`${SEREBII_SITE}${path}`, { headers: { 'user-agent': SEREBII_USER_AGENT } });
  if (response.status !== 200) fail(path, `answered ${response.status}. The source is not read any further.`);
  return decodedPage(await response.arrayBuffer());
}

type ReadChecks = Pick<EateryChecks, 'meals' | 'cafes' | 'buffet' | 'foodCourt' | 'cafeRewards'>;

async function readChecks(): Promise<ReadChecks> {
  const disallowed = robotsDisallowed(await get('/robots.txt'));
  const page = async (path: string) => {
    if (disallowed.some(prefix => path.startsWith(prefix))) fail('robots.txt', `disallows ${path}`);
    await new Promise<void>(resolve => setTimeout(resolve, SEREBII_DELAY_MS));
    return get(path);
  };
  const meals = extractSerebiiMeals(await page(SEREBII_EATERY_PATHS.meals));
  const cafes = extractSerebiiCafes(await page(SEREBII_EATERY_PATHS.cafes));
  const buffet = extractSerebiiBuffet(await page(SEREBII_REWARD_PATHS.buffet));
  const foodCourt = extractSerebiiFoodCourt(await page(SEREBII_REWARD_PATHS.foodCourt));
  const cafeRewards: EateryChecks['cafeRewards'] = [];
  for (const location of TOWNS) cafeRewards.push({ location, items: extractSerebiiCafeRewards(await page(SEREBII_REWARD_PATHS[location]), location) });
  return { meals, cafes, buffet, foodCourt, cafeRewards };
}

export async function fetchEateryChecks(cache: SourceCache, read = readChecks): Promise<{ value: EateryChecks; fetchedAt: string }> {
  const entry = await cache.get('eaterychecks', 'extract', `GET ${Object.values({ ...SEREBII_EATERY_PATHS, ...SEREBII_REWARD_PATHS }).join(' ')} v2`, null, async () => JSON.stringify(await read()));
  const data = JSON.parse(entry.body) as ReadChecks;
  return {
    value: { ...data, retrieved: entry.fetchedAt.slice(0, 10), sha256: Object.fromEntries(Object.entries(data).map(([key, value]) => [key, sha256(JSON.stringify(value))])) },
    fetchedAt: entry.fetchedAt,
  };
}

export const eateryChecksAdapter = sourceAdapter({
  refresh: 'eaterychecks',
  seed: 'rawEateryChecks',
  fixture: 'eateryChecks',
  fetch: cache => fetchEateryChecks(cache),
  check(_: EateryChecks) {},
  record: ({ value }: Fetched<EateryChecks>) => ({ serebii: { site: SEREBII_SITE, paths: Object.values({ ...SEREBII_EATERY_PATHS, ...SEREBII_REWARD_PATHS }) }, retrieved: value.retrieved, sha256: value.sha256 }),
});
