/**
 * What the Pokémon-Amie build reads beside Bulbapedia (ticket 036): Serebii's Décor page, to check Bulbapedia's item names. No Serebii
 * text ships: a name is kept only in its comparison form.
 */
import { sourceAdapter, type Fetched } from '../pipeline/adapter';
import type { SourceCache } from '../pipeline/cache';
import { sha256 } from '../pipeline/hash';
import { comparable } from '../build/lib/secondSource';
import { decodedPage } from './eateryChecksSource';
import { robotsDisallowed, SEREBII_DELAY_MS, SEREBII_SITE, SEREBII_USER_AGENT } from './serebiiSource';

export const SEREBII_DECOR_PATH = '/xy/pokemonamiedecorations.shtml';

export interface AmieChecks {
  retrieved: string;
  sha256: Record<string, string>;
  /** Comparable Décor item names. */
  decor: string[];
}

const fail = (where: string, why: string): never => { throw new Error(`Amie checks, ${where}: ${why}`); };

export function extractSerebiiDecor(html: string): Pick<AmieChecks, 'decor'> {
  const decor = [...html.matchAll(/<td class="foo(?:info|content)" valign="top">([\s\S]*?)<\/td>/g)]
    .flatMap(m => m[1]!.split(/<br\s*\/?>/).map(comparable).filter(Boolean));
  if (decor.length < 180) fail(SEREBII_DECOR_PATH, `${decor.length} names read`);
  return { decor: [...new Set(decor)] };
}

async function get(path: string): Promise<string> {
  const response = await fetch(`${SEREBII_SITE}${path}`, { headers: { 'user-agent': SEREBII_USER_AGENT } });
  if (response.status !== 200) fail(path, `answered ${response.status}. The source is not read any further.`);
  return decodedPage(await response.arrayBuffer());
}

async function readChecks(): Promise<Pick<AmieChecks, 'decor'>> {
  const disallowed = robotsDisallowed(await get('/robots.txt'));
  if (disallowed.some(prefix => SEREBII_DECOR_PATH.startsWith(prefix))) fail('robots.txt', `disallows ${SEREBII_DECOR_PATH}`);
  await new Promise<void>(resolve => setTimeout(resolve, SEREBII_DELAY_MS));
  return extractSerebiiDecor(await get(SEREBII_DECOR_PATH));
}

export async function fetchAmieChecks(cache: SourceCache, read = readChecks): Promise<{ value: AmieChecks; fetchedAt: string }> {
  const entry = await cache.get('amiechecks', 'extract', `GET ${SEREBII_DECOR_PATH} v1`, null, async () => JSON.stringify(await read()));
  const data = JSON.parse(entry.body) as Pick<AmieChecks, 'decor'>;
  return {
    value: { ...data, retrieved: entry.fetchedAt.slice(0, 10), sha256: { decor: sha256(JSON.stringify(data.decor)) } },
    fetchedAt: entry.fetchedAt,
  };
}

export const amieChecksAdapter = sourceAdapter({
  refresh: 'amiechecks',
  seed: 'rawAmieChecks',
  fixture: 'amieChecks',
  fetch: cache => fetchAmieChecks(cache),
  check(_: AmieChecks) {},
  record: ({ value }: Fetched<AmieChecks>) => ({ serebii: { site: SEREBII_SITE, paths: [SEREBII_DECOR_PATH] }, retrieved: value.retrieved, sha256: value.sha256 }),
});
