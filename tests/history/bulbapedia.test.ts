import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import {
  BULBAPEDIA_API, BULBAPEDIA_DELAY_MS, BULBAPEDIA_PAGES, BULBAPEDIA_ROBOTS, BULBAPEDIA_SITE, BULBAPEDIA_USER_AGENT, bulbapediaApiUrl, createRequester, createThrottle,
  fetchBulbapediaSource, parseRevision, parseRevisions, proseProblems, robotsRules, type BulbapediaData, type BulbapediaPage,
} from '../../scripts/history/bulbapediaSource';
import { CATCH_TITLES } from '../../scripts/history/catchExtract';
import { Bulbapedia } from '../../scripts/history/bulbapedia';
import { SourceCache } from '../../scripts/pipeline/cache';
import { buildSourceManifest } from '../../scripts/pipeline/manifest';
import { SOURCE_TRUST } from '../../scripts/pipeline/sourceTrust';
import { cleanupTempDirs, tempDir } from '../pipeline/helpers';

cleanupTempDirs();

const root = join(import.meta.dirname, '../..');
const fixture = JSON.parse(gunzipSync(readFileSync(join(root, 'tests/fixtures/pipeline/bulbapedia.json.gz'))).toString('utf-8')) as BulbapediaData;

const answer = (revid: number, content: string) => JSON.stringify({ query: { pages: [{ title: 'Page', revisions: [{ revid, slots: { main: { content } } }] }] } });
const ROBOTS = 'User-agent: *\nCrawl-delay: 5\nDisallow: /w/index.php\nDisallow: /wiki/Special:\n';

/** A clock that only moves when `sleep` is called, so a test sees the pauses without waiting for them. */
function fakeClock() {
  let now = 1_000;
  const sleeps: number[] = [];
  return { clock: { now: () => now, sleep: async (ms: number) => { sleeps.push(ms); now += ms; } }, sleeps, advance: (ms: number) => { now += ms; } };
}

const countPage: BulbapediaPage = {
  title: 'Shadow move', version: 1,
  extract: wikitext => ({ moves: [...wikitext.matchAll(/\d+/g)].map(m => Number(m[0])) }),
};

describe('the page list', () => {
  test('lists the Arceus, Action speed, Z-A, Shadow move, Shadow Pokémon, Shadow Rush, Effort level, Grit and Effort values pages; the fixture holds every page\'s extract at pinned revisions', () => {
    expect(Object.keys(BULBAPEDIA_PAGES).filter(id => !id.startsWith('bdsp-') && !id.startsWith('catch-') && !id.startsWith('price-') && !id.startsWith('description-') && !id.startsWith('entity-') && !id.startsWith('trainers-') && !id.startsWith('places-') && !id.startsWith('facilities-'))).toEqual(['champions-roster-ranch', 'champions-event-distributions', 'champions-game-distributions', 'in-game-trades', 'pelago', 'petting', 'affection-lines', 'amie-decor', 'amie-berry-picker', 'amie-head-it', 'amie-tile-puzzle', 'amie-supreme-puffs', 'legends-arceus-moves', 'legends-arceus-move-pages', 'action-speed', 'legends-za-moves', 'legends-za-move-pages', 'shadow-moves', 'shadow-pokemon', 'shadow-rush', 'effortLevel', 'grit', 'effortValues', 'berry-pages', 'berry-curry', 'arceus-farm', 'super-contest-show', 'spectacular-combos', 'spectacular-moves', 'spawns-paldea', 'spawns-hisui', 'spawns-za', 'pokewalker-courses', 'sandwich-recipes', 'sandwich-ingredients', 'curry-dex', 'donut-powers', 'pokeblock-npc', 'paldea-eateries', 'za-cafes', 'juice-berries', 'alola-cafes', 'alola-cafe-items', 'battle-cafe', 'battle-buffet', 'mauville-food-court']);
    expect(BULBAPEDIA_PAGES['shadow-moves']).toMatchObject({ title: 'Shadow move' });
    expect(fixture.site).toBe(BULBAPEDIA_SITE);
    const kept = (ids: string[]) => ids.filter(id => !id.startsWith('bdsp-') && !id.startsWith('catch-') && !id.startsWith('price-') && !id.startsWith('description-') && !id.startsWith('entity-') && !id.startsWith('trainers-') && !id.startsWith('places-') && !id.startsWith('facilities-')).sort();
    expect(kept(Object.keys(fixture.extracts))).toEqual(['action-speed', 'affection-lines', 'alola-cafe-items', 'alola-cafes', 'amie-berry-picker', 'amie-decor', 'amie-head-it', 'amie-supreme-puffs', 'amie-tile-puzzle', 'arceus-farm', 'battle-buffet', 'battle-cafe', 'berry-curry', 'berry-pages', 'champions-event-distributions', 'champions-game-distributions', 'champions-roster-ranch', 'curry-dex', 'donut-powers', 'effortLevel', 'effortValues', 'grit', 'in-game-trades', 'juice-berries', 'legends-arceus-move-pages', 'legends-arceus-moves', 'legends-za-move-pages', 'legends-za-moves', 'mauville-food-court', 'paldea-eateries', 'pelago', 'petting', 'pokeblock-npc', 'pokewalker-courses', 'sandwich-ingredients', 'sandwich-recipes', 'shadow-moves', 'shadow-pokemon', 'shadow-rush', 'spawns-hisui', 'spawns-paldea', 'spawns-za', 'spectacular-combos', 'spectacular-moves', 'super-contest-show', 'za-cafes']);
    expect(kept(Object.keys(fixture.pages))).toEqual(['action-speed', 'affection-lines', 'alola-cafe-items', 'alola-cafes', 'amie-berry-picker', 'amie-decor', 'amie-head-it', 'amie-supreme-puffs', 'amie-tile-puzzle', 'arceus-farm', 'battle-buffet', 'battle-cafe', 'berry-curry', 'berry-pages', 'champions-event-distributions', 'champions-game-distributions', 'champions-roster-ranch', 'curry-dex', 'donut-powers', 'effortLevel', 'effortValues', 'grit', 'in-game-trades', 'juice-berries', 'legends-arceus-move-pages', 'legends-arceus-moves', 'legends-za-move-pages', 'legends-za-moves', 'mauville-food-court', 'paldea-eateries', 'pelago', 'petting', 'pokeblock-npc', 'pokewalker-courses', 'sandwich-ingredients', 'sandwich-recipes', 'shadow-moves', 'shadow-pokemon', 'shadow-rush', 'spawns-hisui', 'spawns-paldea', 'spawns-za', 'spectacular-combos', 'spectacular-moves', 'super-contest-show', 'za-cafes']);
    expect(Object.keys(fixture.extracts).filter(id => id.startsWith('bdsp-'))).toHaveLength(88);
    expect(Object.keys(fixture.extracts).filter(id => id.startsWith('catch-'))).toHaveLength(CATCH_TITLES.length);
    expect(Object.keys(fixture.extracts).filter(id => id.startsWith('price-'))).toHaveLength(26);
    expect(fixture.revisions['shadow-moves']).toBeGreaterThan(0);
    expect(fixture.pages['shadow-moves']).toMatch(/^[0-9a-f]{64}$/);
    // Description and name extracts and the Spectacular effect sentences are the games' own text (ADR 0008).
    expect(proseProblems(Object.fromEntries(Object.entries(fixture.extracts).filter(([id]) => !id.startsWith('description-') && !id.startsWith('entity-') && !id.startsWith('trainers-') && !['spectacular-moves', 'sandwich-recipes', 'curry-dex', 'donut-powers', 'paldea-eateries', 'za-cafes', 'battle-buffet', 'pelago', 'affection-lines'].includes(id))))).toEqual([]);
  });
});

describe('bulbapediaApiUrl', () => {
  test('asks the MediaWiki API for the main slot of the current revision, as JSON', () => {
    const url = new URL(bulbapediaApiUrl('List of moves in Pokémon Legends: Arceus'));
    expect(`${url.origin}${url.pathname}`).toBe(BULBAPEDIA_API);
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      action: 'query', prop: 'revisions', rvprop: 'ids|content', rvslots: 'main', titles: 'List of moves in Pokémon Legends: Arceus', format: 'json', formatversion: '2',
    });
  });
});

describe('parseRevision', () => {
  test('reads the revision and the wikitext', () => {
    expect(parseRevision(answer(7, '{{x}}'), 'p')).toEqual({ revision: 7, wikitext: '{{x}}' });
  });

  test('refuses a missing page, an API error, a non-JSON answer and an answer without a revision', () => {
    expect(() => parseRevision(JSON.stringify({ query: { pages: [{ title: 'X', missing: true }] } }), 'p')).toThrow('does not exist');
    expect(() => parseRevision(JSON.stringify({ error: { code: 'maxlag' } }), 'p')).toThrow('maxlag');
    expect(() => parseRevision('<html>', 'p')).toThrow('not JSON');
    expect(() => parseRevision(JSON.stringify({ query: { pages: [{ title: 'X' }] } }), 'p')).toThrow('no revision');
    expect(() => parseRevision(JSON.stringify({ query: { pages: [] } }), 'p')).toThrow('single page');
  });
});

describe('parseRevisions', () => {
  const page = (title: string, revid: number) => ({ title, revisions: [{ revid, slots: { main: { content: title } } }] });
  const body = JSON.stringify({ query: { redirects: [{ from: 'Old (move)', to: 'New (move)' }], pages: [page('New (move)', 2), page('A (move)', 1)] } });

  test('answers in the order of the titles and follows a redirect', () => {
    expect(parseRevisions(body, ['A (move)', 'Old (move)']).map(r => r.revision)).toEqual([1, 2]);
    expect(() => parseRevisions(body, ['B (move)'])).toThrow('does not exist');
  });
});

describe('robotsRules', () => {
  test('reads the Disallow prefixes and the Crawl-delay of the * group only', () => {
    const rules = robotsRules('User-agent: Googlebot\nDisallow: /all\nCrawl-delay: 99\n\nUser-agent: *\nCrawl-delay: 5 # polite\nDisallow: /w/\n');
    expect(rules).toEqual({ disallowed: ['/w/'], crawlDelay: 5 });
    expect(robotsRules('User-agent: *\n')).toEqual({ disallowed: [], crawlDelay: 0 });
  });

  test('treats consecutive User-agent lines as one group and an empty Crawl-delay as none', () => {
    expect(robotsRules('User-agent: *\nUser-agent: Bingbot\nCrawl-delay: 5\nDisallow: /w/\n')).toEqual({ disallowed: ['/w/'], crawlDelay: 5 });
    expect(robotsRules('User-agent: Bingbot\nUser-agent: *\nCrawl-delay: 5\n')).toEqual({ disallowed: [], crawlDelay: 5 });
    expect(robotsRules('User-agent: *\nCrawl-delay:\nDisallow: /a\nUser-agent: Bingbot\nDisallow: /b\n')).toEqual({ disallowed: ['/a'], crawlDelay: 0 });
  });
});

describe('proseProblems', () => {
  test('accepts numbers, short join keys and nested lists of them', () => {
    expect(proseProblems({ moves: [{ key: 'poison-sting', power: 15, tags: ['shadow'] }], flag: true, none: null })).toEqual([]);
  });

  test('reports a long string, a sentence and wiki or HTML markup', () => {
    expect(proseProblems({ a: 'x'.repeat(41) })).toHaveLength(1);
    expect(proseProblems(['It hits hard. Then it stops'])).toHaveLength(1);
    expect(proseProblems(['[[Pound]]', '{{type|Fire}}', '<b>x</b>'])).toHaveLength(3);
  });
});

describe('createThrottle', () => {
  test('lets the first call through and spaces the rest by the delay, even when callers wait together', async () => {
    const { clock, sleeps } = fakeClock();
    const throttle = createThrottle(5000, clock);
    await Promise.all([throttle(), throttle(), throttle()]);
    expect(sleeps).toEqual([5000, 5000]);
  });

  test('does not wait again once the delay has already passed', async () => {
    const { clock, sleeps, advance } = fakeClock();
    const throttle = createThrottle(5000, clock);
    await throttle();
    advance(6000);
    await throttle();
    expect(sleeps).toEqual([]);
  });

  test('defaults to the 5 seconds of robots.txt', () => {
    expect(BULBAPEDIA_DELAY_MS).toBe(5000);
  });
});

describe('createRequester', () => {
  const server = (routes: Record<string, string | number>) => {
    const calls: { url: string; agent: string | null }[] = [];
    const fetchImpl = (async (url: string, init?: { headers?: Record<string, string> }) => {
      calls.push({ url, agent: init?.headers?.['user-agent'] ?? null });
      const route = Object.entries(routes).find(([prefix]) => url.startsWith(prefix))?.[1];
      if (typeof route === 'number') return new Response('no', { status: route });
      return new Response(route ?? '', { status: route === undefined ? 404 : 200 });
    }) as unknown as typeof fetch;
    return { fetchImpl, calls };
  };

  test('reads robots.txt once, then each page, every request 5 seconds apart under the generic client name', async () => {
    const { clock, sleeps } = fakeClock();
    const { fetchImpl, calls } = server({ [BULBAPEDIA_ROBOTS]: ROBOTS, [BULBAPEDIA_API]: answer(3, 'wikitext') });
    const requester = createRequester(fetchImpl, createThrottle(5000, clock));
    expect(await requester.page('A')).toEqual({ revision: 3, wikitext: 'wikitext' });
    await requester.page('B');
    expect(calls.map(c => c.url.split('?')[0])).toEqual([BULBAPEDIA_ROBOTS, BULBAPEDIA_API, BULBAPEDIA_API]);
    expect(sleeps).toEqual([5000, 5000]);
    expect(new Set(calls.map(c => c.agent))).toEqual(new Set([BULBAPEDIA_USER_AGENT]));
    expect(BULBAPEDIA_USER_AGENT).toBe('pkdex-data-build');
  });

  test('refuses the API when robots.txt disallows it or asks for a longer delay', async () => {
    const throttle = createThrottle(0, fakeClock().clock);
    await expect(createRequester(server({ [BULBAPEDIA_ROBOTS]: 'User-agent: *\nDisallow: /w/\n' }).fetchImpl, throttle).page('A')).rejects.toThrow('disallows /w/api.php');
    await expect(createRequester(server({ [BULBAPEDIA_ROBOTS]: 'User-agent: *\nCrawl-delay: 10\n' }).fetchImpl, throttle).page('A')).rejects.toThrow('delay of 10 seconds');
  });

  test('stops at any status other than 200 and does not retry it', async () => {
    const { fetchImpl, calls } = server({ [BULBAPEDIA_ROBOTS]: ROBOTS, [BULBAPEDIA_API]: 429 });
    const requester = createRequester(fetchImpl, createThrottle(0, fakeClock().clock));
    await expect(requester.page('A')).rejects.toThrow('answered 429');
    expect(calls.filter(c => c.url.startsWith(BULBAPEDIA_API))).toHaveLength(1);
  });
});

describe('fetchBulbapediaSource', () => {
  const fetchPageOf = (counter: { n: number }) => async (_title: string) => { counter.n++; return { revision: 42, wikitext: '|10|20|' }; };

  test('with an empty page list it requests nothing and records no retrieval date', async () => {
    const counter = { n: 0 };
    const { value } = await fetchBulbapediaSource({ cache: new SourceCache({ dir: await tempDir() }), fetchPage: fetchPageOf(counter), pages: {} });
    expect(counter.n).toBe(0);
    expect(value).toEqual({ site: BULBAPEDIA_SITE, retrieved: null, pages: {}, revisions: {}, extracts: {} });
  });

  test('caches the extract and the revision of each page, never the wikitext, and reads them again offline', async () => {
    const dir = await tempDir();
    const counter = { n: 0 };
    const pages = { shadow: countPage };
    const first = await fetchBulbapediaSource({ cache: new SourceCache({ dir, now: () => new Date('2026-12-14T10:00:00Z') }), fetchPage: fetchPageOf(counter), pages });
    expect(first.value.extracts.shadow).toEqual({ moves: [10, 20] });
    expect(first.value.revisions.shadow).toBe(42);
    expect(first.value.retrieved).toBe('2026-12-14');
    expect(first.value.pages.shadow).toHaveLength(64);
    const again = await fetchBulbapediaSource({ cache: new SourceCache({ dir, mode: 'offline' }), fetchPage: fetchPageOf(counter), pages });
    expect(again.value).toEqual(first.value);
    expect(counter.n).toBe(1);
    const files = await Array.fromAsync(new Bun.Glob('**/*.json').scan(dir));
    expect(files).toHaveLength(1);
    expect(readFileSync(join(dir, files[0]!), 'utf-8')).not.toContain('|10|20|');
  });

  test('reads only the page that is new, and a new extractor version reads its page again', async () => {
    const dir = await tempDir();
    const counter = { n: 0 };
    await fetchBulbapediaSource({ cache: new SourceCache({ dir }), fetchPage: fetchPageOf(counter), pages: { a: countPage } });
    await fetchBulbapediaSource({ cache: new SourceCache({ dir }), fetchPage: fetchPageOf(counter), pages: { a: countPage, b: { ...countPage, title: 'Status condition' } } });
    expect(counter.n).toBe(2);
    await fetchBulbapediaSource({ cache: new SourceCache({ dir }), fetchPage: fetchPageOf(counter), pages: { a: { ...countPage, version: 2 } } });
    expect(counter.n).toBe(3);
  });

  test('refuses an extract that holds prose, and keeps nothing of it', async () => {
    const dir = await tempDir();
    const prose: BulbapediaPage = { title: 'X', version: 1, extract: () => ({ text: 'This move hits the target hard. It may flinch.' }) };
    const deps = { cache: new SourceCache({ dir }), fetchPage: fetchPageOf({ n: 0 }), pages: { prose } };
    await expect(fetchBulbapediaSource(deps)).rejects.toThrow('not numbers and join keys');
    expect(await Array.fromAsync(new Bun.Glob('**/*.json').scan(dir))).toEqual([]);
  });

});

describe('the source manifest', () => {
  test('records the site, licence and terms, with no page and no date while none is read', () => {
    const none: BulbapediaData = { site: BULBAPEDIA_SITE, retrieved: null, pages: {}, revisions: {}, extracts: {} };
    const manifest = buildSourceManifest({ '@pkmn/mods': '0.11.3' }, { paged: {}, bulbapedia: { value: none, fetchedAt: '' } } as never);
    expect(manifest.bulbapedia).toMatchObject({
      site: BULBAPEDIA_SITE, api: BULBAPEDIA_API, retrieved: null, license: { spdx: 'CC-BY-NC-SA-2.5' }, pages: {},
    });
    expect(manifest.bulbapedia?.terms.finding).toContain('Crawl-delay: 5');
  });

  test('pins each page by title, revision and extract hash', () => {
    const value: BulbapediaData = { site: BULBAPEDIA_SITE, retrieved: '2026-12-14', pages: { shadow: 'abc' }, revisions: { shadow: 42 }, extracts: { shadow: {} } };
    const manifest = buildSourceManifest({ '@pkmn/mods': '0.11.3' }, { paged: {}, bulbapedia: { value, fetchedAt: '2026-12-14T00:00:00Z' } } as never);
    expect(manifest.bulbapedia?.pages).toEqual({ shadow: { title: 'shadow', revision: 42, sha256: 'abc' } });
    expect(manifest.bulbapedia?.retrieved).toBe('2026-12-14');
  });

  test('is community-compiled with manual updates, and is null when the source was not fetched', () => {
    expect(SOURCE_TRUST.bulbapedia).toMatchObject({ tier: 'community-compiled', updates: 'manual' });
    const manifest = buildSourceManifest({ '@pkmn/mods': '0.11.3' }, { paged: {} } as never);
    expect(manifest.bulbapedia).toBeNull();
    expect(manifest.trust.bulbapedia).toEqual(SOURCE_TRUST.bulbapedia);
  });
});

describe('the Bulbapedia reader', () => {
  test('reads every kind of page of the committed build', () => {
    const reader = new Bulbapedia(fixture);
    const reads = [reader.arceusMove('fire-punch'), reader.arceusMovePage('fire-punch'), reader.actionTime('fire-punch'), reader.zaMoves(), reader.shadowMoves(), reader.shadowRush(), reader.shadowPokemon(), reader.effortLevel(), reader.grit(), reader.effortValues(), reader.materialPrice('wood')];
    for (const read of reads) expect(read).toBeDefined();
    expect(reader.bdspPages()).toHaveLength(88);
    expect(reader.bdspCaves()).toHaveLength(18);
  });

  test('a page of the build that is missing fails it, by name', () => {
    const { 'action-speed': _, 'price-wood': __, ...extracts } = fixture.extracts;
    expect(() => new Bulbapedia({ ...fixture, extracts })).toThrow("the build's pages were not all read: action-speed, price-wood");
  });

  test('a page that was not read is an error to ask for, never an empty list', () => {
    const none = new Bulbapedia({ ...fixture, extracts: {} }, []);
    expect(() => none.arceusMove('pound')).toThrow('Bulbapedia legends-arceus-moves: the page was not read');
    expect(() => none.zaMoves()).toThrow('the page was not read');
    expect(() => none.bdspCaves()).toThrow('the page was not read');
    expect(() => none.materialPrice('wood')).toThrow('Bulbapedia price-wood: the page was not read');
  });
});
