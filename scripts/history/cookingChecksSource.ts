/**
 * What the cooking build reads beside Bulbapedia (ticket 027): Serebii's recipe and curry descriptions, to check Bulbapedia's copy of the game
 * text; Serebii's donut power budgets; and PKHeX's donut Berry numbers, to check the values the Berry records hold. No Serebii or PKHeX text
 * ships: the descriptions are kept only in their comparison form.
 */
import { sourceAdapter, type Fetched } from '../pipeline/adapter';
import type { SourceCache } from '../pipeline/cache';
import { sha256 } from '../pipeline/hash';
import { comparable } from '../build/lib/secondSource';
import { PKHEX_COMMIT } from './pkhexSource';
import { robotsDisallowed, SEREBII_DELAY_MS, SEREBII_SITE, SEREBII_USER_AGENT } from './serebiiSource';

export const SEREBII_COOKING_PATHS = {
  sandwiches: '/scarletviolet/sandwich.shtml',
  curries: '/swordshield/currydex.shtml',
  donuts: '/legendsz-a/anshasdonuts.shtml',
} as const;
export const PKHEX_DONUT_FILE = 'PKHeX.Core/Saves/Substructures/Gen9/ZA/DonutPocket9a.cs';
export const PKHEX_DONUT_URL = `https://raw.githubusercontent.com/kwsch/PKHeX/${PKHEX_COMMIT}/${PKHEX_DONUT_FILE}`;

export interface DonutPowerRules {
  budgetByTotalFlavor: { min: number; budget: number }[];
  budgetBySingleFlavor: { min: number; budget: number }[];
  /** Percent chances that a power costs 1, 2 or 3 points, by the budget left. */
  levelChances: { budget: number; cost1?: number; cost2?: number; cost3?: number }[];
  /** A rainbow donut gets this much more budget for each flavor, up to `maxBudget`. */
  rainbowBonus: { perFlavor: number; maxBudget: number };
}

export interface PkhexDonutBerry {
  /** The game's item number. */
  item: number;
  sweet: number; spicy: number; sour: number; bitter: number; fresh: number;
  levelBoost: number;
  calories: number;
}

export interface CookingChecks {
  retrieved: string;
  sha256: Record<string, string>;
  /** Comparable description text, by comparable dish name. */
  sandwichTexts: [string, string][];
  curryTexts: [string, string][];
  donutRules: DonutPowerRules;
  donutBerries: PkhexDonutBerry[];
}

const fail = (where: string, why: string): never => { throw new Error(`Cooking checks, ${where}: ${why}`); };

const ENTITIES: Readonly<Record<string, string>> = { amp: '&', eacute: 'é', Eacute: 'É', nbsp: ' ', quot: '"', apos: "'", rsquo: '’' };
const decoded = (html: string) => html
  .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
  .replace(/&([A-Za-z]+);/g, (all, name: string) => ENTITIES[name] ?? all);

/** The cells of each table row, as text. */
export function htmlRows(html: string): string[][] {
  return [...html.matchAll(/<tr[^>]*>([\s\S]*?)(?=<\/tr>|<tr)/g)]
    .map(row => [...row[1]!.matchAll(/<td[^>]*>([\s\S]*?)(?=<\/td>|<td|$)/g)].map(cell => decoded(cell[1]!.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()));
}

export function extractSandwichTexts(html: string): [string, string][] {
  const rows = [...html.matchAll(/<img src="sandwich\/\d+\.\w+"[\s\S]*?<\/td>\s*<td[^>]*>([^<]+)<\/td>\s*<td class="fooinfo">([\s\S]*?)<\/td>/g)];
  if (rows.length < 100) fail('sandwiches', `${rows.length} recipes read`);
  return rows.map(([, name, text]) => [comparable(decoded(name!)), comparable(decoded(text!))]);
}

export function extractCurryTexts(html: string): [string, string][] {
  const rows = [...html.matchAll(/<td class="fooinfo">#\d+<\/td>\s*<td class="fooinfo">([^<]+)<\/td>\s*<td class="fooinfo">([\s\S]*?)<\/td>/g)];
  if (rows.length < 100) fail('curries', `${rows.length} curries read`);
  return rows.map(([, name, text]) => [comparable(decoded(name!)), comparable(decoded(text!))]);
}

export function extractDonutRules(html: string): DonutPowerRules {
  const tables = [...html.matchAll(/<table[^>]*>([\s\S]*?)<\/table>/g)].map(t => htmlRows(t[1]!));
  const table = (first: string) => tables.find(rows => rows[0]?.[0] === first)?.slice(1) ?? fail('donuts', `no table ${first}`);
  const budgets = (first: string) => table(first).map(([min, budget]) => ({ min: Number(min), budget: Number(/^\d+/.exec(budget!)?.[0]) }));
  const levelChances = table('Level Budget').flatMap(([budget, ...cells]) => {
    const chances = Object.fromEntries(cells.flatMap((cell, i) => (cell ? [[`cost${i + 1}`, Number(cell.replace('%', ''))]] : [])));
    const total = Object.values(chances).reduce((sum, n) => sum + n, 0);
    // The page rounds to two places. A row it leaves empty gives no chance, so it is left out.
    if (total === 0) return [];
    if (Math.abs(total - 100) > 0.05) fail('donuts', `the chances of budget ${budget} add to ${total}`);
    return [{ budget: Number(budget), ...chances }];
  });
  const rainbow = /adds an extra point to the budget for every flavou?r, but will never exceed (\d+)/.exec(html)?.[1] ?? fail('donuts', 'no rainbow bonus');
  const rules = {
    budgetByTotalFlavor: budgets('Total Flavors'), budgetBySingleFlavor: budgets('Flavor Points'), levelChances,
    rainbowBonus: { perFlavor: 1, maxBudget: Number(rainbow) },
  };
  if ([...rules.budgetByTotalFlavor, ...rules.budgetBySingleFlavor].some(r => !Number.isInteger(r.min) || !Number.isInteger(r.budget))) fail('donuts', 'a budget row is not two numbers');
  return rules;
}

/** `new(0149, 0, spicy, fresh, sweet, bitter, sour, boost, calories)`. Only the numbers are read. */
export function extractDonutBerries(source: string): PkhexDonutBerry[] {
  const rows = [...source.matchAll(/new\((\d{4}),\s*\d+\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/g)];
  if (rows.length < 60) fail(PKHEX_DONUT_FILE, `${rows.length} Berries read`);
  return rows.map(row => {
    const [item, spicy, fresh, sweet, bitter, sour, levelBoost, calories] = row.slice(1).map(Number) as [number, number, number, number, number, number, number, number];
    return { item, sweet, spicy, sour, bitter, fresh, levelBoost, calories };
  });
}

async function get(url: string, encoding: 'windows-1252' | 'utf-8'): Promise<string> {
  const response = await fetch(url, { headers: { 'user-agent': SEREBII_USER_AGENT } });
  if (response.status !== 200) fail(url, `answered ${response.status}. The source is not read any further.`);
  return new TextDecoder(encoding).decode(await response.arrayBuffer());
}

async function readChecks(): Promise<Omit<CookingChecks, 'retrieved' | 'sha256'>> {
  const disallowed = robotsDisallowed(await get(`${SEREBII_SITE}/robots.txt`, 'windows-1252'));
  const serebii = async (path: string) => {
    if (disallowed.some(prefix => path.startsWith(prefix))) fail('robots.txt', `disallows ${path}`);
    await new Promise<void>(resolve => setTimeout(resolve, SEREBII_DELAY_MS));
    return get(`${SEREBII_SITE}${path}`, 'windows-1252');
  };
  return {
    sandwichTexts: extractSandwichTexts(await serebii(SEREBII_COOKING_PATHS.sandwiches)),
    curryTexts: extractCurryTexts(await serebii(SEREBII_COOKING_PATHS.curries)),
    donutRules: extractDonutRules(await serebii(SEREBII_COOKING_PATHS.donuts)),
    donutBerries: extractDonutBerries(await get(PKHEX_DONUT_URL, 'utf-8')),
  };
}

export async function fetchCookingChecks(cache: SourceCache, read = readChecks): Promise<{ value: CookingChecks; fetchedAt: string }> {
  const query = `GET ${Object.values(SEREBII_COOKING_PATHS).join(' ')} ${PKHEX_DONUT_URL} v1`;
  const entry = await cache.get('cookingchecks', 'extract', query, null, async () => JSON.stringify(await read()));
  const data = JSON.parse(entry.body) as Omit<CookingChecks, 'retrieved' | 'sha256'>;
  return {
    value: { ...data, retrieved: entry.fetchedAt.slice(0, 10), sha256: Object.fromEntries(Object.entries(data).map(([key, value]) => [key, sha256(JSON.stringify(value))])) },
    fetchedAt: entry.fetchedAt,
  };
}

export const cookingChecksAdapter = sourceAdapter({
  refresh: 'cookingchecks',
  seed: 'rawCookingChecks',
  fixture: 'cookingChecks',
  fetch: cache => fetchCookingChecks(cache),
  check(_: CookingChecks) {},
  record: ({ value }: Fetched<CookingChecks>) => ({
    serebii: { site: SEREBII_SITE, paths: Object.values(SEREBII_COOKING_PATHS) }, pkhex: { commit: PKHEX_COMMIT, file: PKHEX_DONUT_FILE },
    retrieved: value.retrieved, sha256: value.sha256,
  }),
});
