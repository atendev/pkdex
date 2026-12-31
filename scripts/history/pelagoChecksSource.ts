/**
 * What the Poké Pelago build reads beside Bulbapedia (ticket 032): Serebii's Sun and Moon Poké Pelago page, to check Bulbapedia's copy of
 * the Isle Aphun path texts and the Isle Avue lines. No Serebii text ships: it is kept only in its comparison form.
 */
import { sourceAdapter, type Fetched } from '../pipeline/adapter';
import type { SourceCache } from '../pipeline/cache';
import { sha256 } from '../pipeline/hash';
import { comparable } from '../build/lib/secondSource';
import { decodedPage } from './eateryChecksSource';
import { robotsDisallowed, SEREBII_DELAY_MS, SEREBII_SITE, SEREBII_USER_AGENT } from './serebiiSource';

export const SEREBII_PELAGO_PATH = '/sunmoon/pokepelago.shtml';

export interface PelagoChecks {
  retrieved: string;
  sha256: Record<string, string>;
  /** Comparable path name and path text. */
  paths: [string, string][];
  /** Comparable lines of the Isle Avue table. */
  statements: string[];
}

const fail = (where: string, why: string): never => { throw new Error(`Pelago checks, ${where}: ${why}`); };

export function extractSerebiiPelago(html: string): Pick<PelagoChecks, 'paths' | 'statements'> {
  const paths = new Map([...html.matchAll(/<td class="fooinfo">(Path for [^<]+)<\/td>\s*<td class="fooinfo">([^<]+)<\/td>/g)].map(m => [comparable(m[1]!), comparable(m[2]!)]));
  const statements = [...html.matchAll(/<td width="80%" class="fooinfo">([^<]+)<\/td>/g)].map(m => comparable(m[1]!));
  if (paths.size !== 4 || statements.length < 5) fail(SEREBII_PELAGO_PATH, `${paths.size} paths and ${statements.length} lines read`);
  return { paths: [...paths], statements };
}

async function get(path: string): Promise<string> {
  const response = await fetch(`${SEREBII_SITE}${path}`, { headers: { 'user-agent': SEREBII_USER_AGENT } });
  if (response.status !== 200) fail(path, `answered ${response.status}. The source is not read any further.`);
  return decodedPage(await response.arrayBuffer());
}

async function readChecks(): Promise<Pick<PelagoChecks, 'paths' | 'statements'>> {
  const disallowed = robotsDisallowed(await get('/robots.txt'));
  if (disallowed.some(prefix => SEREBII_PELAGO_PATH.startsWith(prefix))) fail('robots.txt', `disallows ${SEREBII_PELAGO_PATH}`);
  await new Promise<void>(resolve => setTimeout(resolve, SEREBII_DELAY_MS));
  return extractSerebiiPelago(await get(SEREBII_PELAGO_PATH));
}

export async function fetchPelagoChecks(cache: SourceCache, read = readChecks): Promise<{ value: PelagoChecks; fetchedAt: string }> {
  const entry = await cache.get('pelagochecks', 'extract', `GET ${SEREBII_PELAGO_PATH} v1`, null, async () => JSON.stringify(await read()));
  const data = JSON.parse(entry.body) as Pick<PelagoChecks, 'paths' | 'statements'>;
  return {
    value: { ...data, retrieved: entry.fetchedAt.slice(0, 10), sha256: Object.fromEntries(Object.entries(data).map(([key, value]) => [key, sha256(JSON.stringify(value))])) },
    fetchedAt: entry.fetchedAt,
  };
}

export const pelagoChecksAdapter = sourceAdapter({
  refresh: 'pelagochecks',
  seed: 'rawPelagoChecks',
  fixture: 'pelagoChecks',
  fetch: cache => fetchPelagoChecks(cache),
  check(_: PelagoChecks) {},
  record: ({ value }: Fetched<PelagoChecks>) => ({ serebii: { site: SEREBII_SITE, paths: [SEREBII_PELAGO_PATH] }, retrieved: value.retrieved, sha256: value.sha256 }),
});
