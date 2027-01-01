import { SPAWN_PAGES } from './bulbapediaSpawns';
import { sortKeys, sourceAdapter, type Fetched } from '../pipeline/adapter';
import type { SourceCache } from '../pipeline/cache';
import { sha256 } from '../pipeline/hash';
import { readEffect } from './arceusEffects';
import { ACTION_SPEED_PAGE, accuracyCell, ARCEUS_MOVES_PAGE, powerCell, timeCell, type ActionTimeRow, type ArceusMoveRow } from './arceusStyles';
import { SHADOW_MOVES_PAGE, SHADOW_RUSH_PAGE } from './bulbapediaShadow';
import { SHADOW_POKEMON_PAGE } from './bulbapediaShadowPokemon';
import { EFFORT_LEVEL_PAGE, EFFORT_VALUES_PAGE, GRIT_PAGE } from './bulbapediaEffort';
import { BERRY_AND_CONTEST_PAGES } from './bulbapediaBerryPages';
import { COOKING_PAGES } from './bulbapediaCooking';
import { CATCH_PAGES } from './catchExtract';
import { EATERY_PAGES } from './bulbapediaEateries';
import { PELAGO_PAGES } from './bulbapediaPelago';
import { AMIE_PAGES } from './bulbapediaAmie';
import { TRAINER_PAGES } from './bulbapediaTrainers';
import { PLACE_PAGES } from './bulbapediaPlaces';
import { FACILITY_PAGES } from './bulbapediaFacilityPages';
import { BDSP_PAGES } from './bdspExtract';
import { MATERIAL_PRICE_PAGES } from './bulbapediaPrices';
import { DESCRIPTION_PAGES } from './bulbapediaText';
import { ENTITY_PAGES } from './bulbapediaNames';
import { squash } from './serebiiSource';
import { GIFT_PAGES } from './bulbapediaGiftsSource';
import { ARCEUS_MOVE_PAGES, readMovePage, type ArceusMovePageRow } from './arceusNumbers';
import { extractZaMovePages, ZA_MOVE_PAGES } from './zaEffects';
import { extractZaMoves, ZA_MOVES_PAGE } from './zaMoves';

export const BULBAPEDIA_SITE = 'https://bulbapedia.bulbagarden.net';
export const BULBAPEDIA_API = `${BULBAPEDIA_SITE}/w/api.php`;
export const BULBAPEDIA_ROBOTS = `${BULBAPEDIA_SITE}/robots.txt`;
/** The client name sent with every request. It names the tool and carries nothing about the project or its maintainers. */
export const BULBAPEDIA_USER_AGENT = 'pkdex-data-build';
/** The pause between two requests, in milliseconds. The site's robots.txt sets `Crawl-delay: 5`. */
export const BULBAPEDIA_DELAY_MS = 5000;

/** A page the build reads: its title, a version that changes with its extractor, and the extractor that turns the page's wikitext into numbers and join keys. */
export interface BulbapediaPage {
  title: string;
  /** Bump when `extract` changes what it returns, so the cached extract of the old reading is not reused. */
  version: number;
  /** Reads the wikitext into numbers and join keys. It must not return prose; `proseProblems` checks the result. */
  extract(wikitext: string, where: string): unknown;
  /** For an extract that spans many pages: the titles `title`'s wikitext lists. They are requested together and `extractMembers` reads them in place of `extract`. */
  members?(wikitext: string, where: string): string[];
  extractMembers?(pages: readonly (BulbapediaRevision & { title: string })[]): unknown;
  /** A fixed list of titles to read in place of `title`, which then only names the entry. */
  titles?: readonly string[];
  /** The extract is the games' own text, so it is not held to numbers and join keys. */
  gameText?: true;
}

/**
 * The pages the build reads, by id. Ticket 119 left it empty; ticket 121 adds the Legends: Arceus moves page, ticket 126 the Legends: Z-A moves page and ticket 125 the Shadow move page and ticket 128 the List of Shadow Pokémon and ticket 124 the Effort level and Grit pages, ticket 155 the Effort values page and ticket 127 the 88 Brilliant Diamond and Shining Pearl wild pages and ticket 159 the 26 pages of the Legends: Arceus drop materials, and the Berry, farm and contest pages. A ticket that fills a gap from a page adds the page here with its
 * extractor, and a test of the extractor. ADR 0005's 2026-12-14 update lists the pages known to exist.
 */
export const BULBAPEDIA_PAGES: Readonly<Record<string, BulbapediaPage>> = {
  ...GIFT_PAGES,
  ...PELAGO_PAGES,
  ...AMIE_PAGES,
  [ARCEUS_MOVES_PAGE]: {
    title: 'List of moves in Pokémon Legends: Arceus',
    version: 3,
    extract: (wikitext, where) => extractArceusMoves(wikitext, where),
  },
  [ARCEUS_MOVE_PAGES]: {
    title: 'List of moves in Pokémon Legends: Arceus',
    version: 5,
    extract: () => [],
    members: (wikitext, where) => arceusMoveNames(wikitext, where).map(name => `${name} (move)`),
    extractMembers: pages => extractMovePages(pages),
  },
  [ACTION_SPEED_PAGE]: {
    title: 'Action speed',
    version: 1,
    extract: (wikitext, where) => extractActionTimes(wikitext, where),
  },
  [ZA_MOVES_PAGE]: {
    title: 'List of moves in Pokémon Legends: Z-A',
    version: 3,
    extract: (wikitext, where) => extractZaMoves(wikitext, where),
  },
  [ZA_MOVE_PAGES]: {
    title: 'List of moves in Pokémon Legends: Z-A',
    version: 2,
    extract: () => [],
    members: (wikitext, where) => zaMoveNames(wikitext, where).map(name => `${name} (move)`),
    extractMembers: pages => extractZaMovePages(pages),
  },
  'shadow-moves': SHADOW_MOVES_PAGE,
  'shadow-pokemon': SHADOW_POKEMON_PAGE,
  'shadow-rush': SHADOW_RUSH_PAGE,
  effortLevel: EFFORT_LEVEL_PAGE,
  grit: GRIT_PAGE,
  effortValues: EFFORT_VALUES_PAGE,
  ...BDSP_PAGES,
  ...CATCH_PAGES,
  ...MATERIAL_PRICE_PAGES,
  ...DESCRIPTION_PAGES,
  ...ENTITY_PAGES,
  ...BERRY_AND_CONTEST_PAGES,
  ...SPAWN_PAGES,
  ...COOKING_PAGES,
  ...EATERY_PAGES,
  ...TRAINER_PAGES,
  ...PLACE_PAGES,
  ...FACILITY_PAGES,
};

/** The move names of the Legends: Arceus move list, in page order. */
export function arceusMoveNames(wikitext: string, where: string): string[] {
  const names = wikitext.split(/\n\|-/).flatMap(chunk => /\{\{m\|([^}|]+)\}\}/.exec(chunk)?.[1] ?? []);
  if (names.length < 100) fail(where, `${names.length} move rows read`);
  return names;
}

/** The move names of the Legends: Z-A move list, which repeats a name for each variant of a move. */
export function zaMoveNames(wikitext: string, where: string): string[] {
  const names = [...new Set(wikitext.split(/\n\|-/).flatMap(chunk => /\{\{m\|([^}|]+)\}\}/.exec(chunk)?.[1] ?? []))];
  if (names.length < 200) fail(where, `${names.length} move rows read`);
  return names;
}

/** One row per move page: the numbers of its Legends: Arceus block (ticket 169). */
export function extractMovePages(pages: readonly (BulbapediaRevision & { title: string })[]): ArceusMovePageRow[] {
  return pages.map(p => readMovePage(p.wikitext, squash(p.title.replace(/ \(move\)$/, '')), p.revision))
    .sort((a, b) => (a.key < b.key ? -1 : 1));
}

/**
 * The move list of Legends: Arceus: one table row per move, whose cells are the index number, the name with its type and category templates, the PP, three powers (Standard, Agile, Strong), two accuracies (Standard and Agile share one, Strong has the other) and
 * the description. Each row's description is read by `readEffect` (ticket 121) and only the reading is returned, with the five power and accuracy cells (ticket 123).
 */
export function extractArceusMoves(wikitext: string, where: string): ArceusMoveRow[] {
  const out: ArceusMoveRow[] = [];
  for (const chunk of wikitext.split(/\n\|-/)) {
    const name = /\{\{m\|([^}|]+)\}\}/.exec(chunk)?.[1];
    if (name === undefined) continue;
    const cells = chunk.split('\n').filter(line => line.startsWith('| ')).map(line => line.slice(2));
    if (cells.length !== 9) fail(where, `the row of ${JSON.stringify(name)} has ${cells.length} cells, not 9`);
    const at = `${where} ${JSON.stringify(name)}`;
    out.push({
      ...readEffect(cells[cells.length - 1]!, squash(name)),
      power: [powerCell(cells[3]!.trim(), at), powerCell(cells[4]!.trim(), at), powerCell(cells[5]!.trim(), at)],
      accuracy: [accuracyCell(cells[6]!.trim(), at), accuracyCell(cells[7]!.trim(), at)],
    });
  }
  if (out.length < 100) fail(where, `${out.length} move rows read`);
  if (new Set(out.map(m => m.key)).size !== out.length) fail(where, 'lists a move twice');
  return out;
}

/**
 * The list of moves by action time modifier on the Action speed page (ticket 142): one table row per move, whose cells are the name with its type and category templates, the user's Regular,
 * Agile and Strong modifiers and the target's Regular/Strong and Agile modifiers. Only the five numbers and the name's join key are returned.
 */
export function extractActionTimes(wikitext: string, where: string): ActionTimeRow[] {
  const out: ActionTimeRow[] = [];
  for (const chunk of wikitext.split(/\n\|-/)) {
    const name = /\{\{m\|([^}|]+)\}\}/.exec(chunk)?.[1];
    if (name === undefined) continue;
    const cells = chunk.split('\n').filter(line => line.startsWith('| ')).map(line => line.slice(2));
    if (cells.length !== 6) fail(where, `the row of ${JSON.stringify(name)} has ${cells.length} cells, not 6`);
    const at = `${where} ${JSON.stringify(name)}`;
    const [regular, agile, strong, target, agileTarget] = cells.slice(1).map(cell => timeCell(cell.trim(), at));
    out.push({ key: squash(name), user: [regular!, agile!, strong!], target: [target!, agileTarget!] });
  }
  if (out.length < 100) fail(where, `${out.length} move rows read`);
  if (new Set(out.map(m => m.key)).size !== out.length) fail(where, 'lists a move twice');
  return out;
}

/** What the build keeps of Bulbapedia: for each page, the extract (numbers and join keys), the revision it was read at and the hash of the extract. */
export interface BulbapediaData {
  site: string;
  /** The date of the newest request behind the extracts, or null when no page is read. */
  retrieved: string | null;
  /** The SHA-256 of each page's extract. The wikitext is never kept. */
  pages: Record<string, string>;
  /** The id of the revision each page was read at. */
  revisions: Record<string, number>;
  extracts: Record<string, unknown>;
}

export interface BulbapediaDeps {
  cache: SourceCache;
  /** Replaceable for tests. Resolves to the wikitext and revision of one page, in place of a request to the API. */
  fetchPage?: (title: string) => Promise<BulbapediaRevision>;
  /** Replaceable for tests. Resolves to the wikitext and revision of each title, in the titles' order. */
  fetchTitles?: (titles: readonly string[]) => Promise<BulbapediaRevision[]>;
  /** The pages to read. Defaults to `BULBAPEDIA_PAGES`. */
  pages?: Readonly<Record<string, BulbapediaPage>>;
}

export interface BulbapediaRevision {
  revision: number;
  wikitext: string;
}

const fail = (where: string, why: string): never => { throw new Error(`Bulbapedia ${where}: ${why}`); };

/** The API URL of one page's current wikitext. A redirect is followed, so a renamed page still resolves. */
export function bulbapediaApiUrl(title: string): string {
  const query = new URLSearchParams({
    action: 'query', prop: 'revisions', rvprop: 'ids|content', rvslots: 'main', titles: title, redirects: '1', format: 'json', formatversion: '2',
  });
  return `${BULBAPEDIA_API}?${query.toString()}`;
}

/** The most titles one API request may name for a client without a bot flag is 50; 20 keeps an answer small. */
const TITLES_PER_REQUEST = 20;

interface ApiPage { title?: string; missing?: boolean; revisions?: { revid?: number; slots?: { main?: { content?: string } } }[] }
interface ApiAnswer { error?: { code?: string }; query?: { pages?: ApiPage[]; redirects?: { from: string; to: string }[] } }

function parseAnswer(body: string, where: string): ApiAnswer {
  let json: ApiAnswer;
  try {
    json = JSON.parse(body);
  } catch {
    return fail(where, 'the answer is not JSON');
  }
  if (json.error) return fail(where, `the API answered an error (${json.error.code ?? 'no code'})`);
  return json;
}

function revisionOf(page: ApiPage, where: string): BulbapediaRevision {
  if (page.missing) return fail(where, 'the page does not exist');
  const revision = page.revisions?.[0];
  const wikitext = revision?.slots?.main?.content;
  if (!Number.isInteger(revision?.revid) || typeof wikitext !== 'string') return fail(where, 'the page has no revision with content');
  return { revision: revision!.revid!, wikitext };
}

/** Reads one API answer. A missing page, an API error or an answer without a revision is an error. */
export function parseRevision(body: string, where: string): BulbapediaRevision {
  const pages = parseAnswer(body, where).query?.pages;
  if (!Array.isArray(pages) || pages.length !== 1) return fail(where, 'the answer holds no single page');
  return revisionOf(pages[0]!, where);
}

/** Reads an API answer for several titles into their revisions, in the titles' order. The API orders pages by its own rule and names a redirect's target. */
export function parseRevisions(body: string, titles: readonly string[]): BulbapediaRevision[] {
  const query = parseAnswer(body, titles[0]!).query;
  const pages = new Map((query?.pages ?? []).map(p => [p.title, p] as const));
  const redirects = new Map((query?.redirects ?? []).map(r => [r.from, r.to] as const));
  return titles.map(title => revisionOf(pages.get(redirects.get(title) ?? title) ?? { missing: true }, title));
}

/** The `Disallow` prefixes and the `Crawl-delay` of the `*` group of a robots.txt. Only the plain rules the site uses are understood. */
export function robotsRules(robots: string): { disallowed: string[]; crawlDelay: number } {
  const disallowed: string[] = [];
  let crawlDelay = 0;
  let applies = false;
  let inAgents = false;
  for (const raw of robots.split('\n')) {
    const line = raw.replace(/#.*/, '').trim();
    const m = /^([A-Za-z-]+):\s*(.*)$/.exec(line);
    if (!m) continue;
    const key = m[1]!.toLowerCase();
    const value = m[2]!;
    if (key === 'user-agent') {
      // Consecutive User-agent lines share one group: the group is ours if any of them is `*`.
      applies = (inAgents && applies) || value === '*';
      inAgents = true;
      continue;
    }
    inAgents = false;
    if (applies && key === 'disallow' && value) disallowed.push(value);
    else if (applies && key === 'crawl-delay' && value !== '' && Number.isFinite(Number(value))) crawlDelay = Number(value);
  }
  return { disallowed, crawlDelay };
}

/**
 * Strings in an extract that look like prose, for the rule "numbers and rules only" (ADR 0005, 2026-12-14). A join key is a short name, so a string over 40 characters, with a
 * sentence break, or with wiki or HTML markup is reported. This is a guard against a careless extractor, not a proof that nothing is copied.
 */
export function proseProblems(value: unknown, path = 'extract', titles: ReadonlySet<string> = new Set()): string[] {
  if (typeof value === 'string') {
    // A title the build asked for is a join key, however long.
    if (titles.has(value)) return [];
    if (value.length > 40) return [`${path} is a string of ${value.length} characters`];
    if (/[.!?] |\[\[|\{\{|<[a-z/]/i.test(value)) return [`${path} holds a sentence or markup`];
    return [];
  }
  if (Array.isArray(value)) return value.flatMap((v, i) => proseProblems(v, `${path}[${i}]`, titles));
  if (value !== null && typeof value === 'object') return Object.entries(value).flatMap(([k, v]) => proseProblems(v, `${path}.${k}`, titles));
  return [];
}

export interface Throttle {
  /** Resolves once at least `delayMs` has passed since the previous call resolved. The first call resolves at once. Calls queue in order. */
  (): Promise<void>;
}

/** One request every `delayMs`, however many callers wait: they queue on one chain, so two calls never overlap. */
export function createThrottle(
  delayMs = BULBAPEDIA_DELAY_MS,
  clock: { now: () => number; sleep: (ms: number) => Promise<void> } = { now: () => Date.now(), sleep: ms => new Promise<void>(resolve => setTimeout(resolve, ms)) },
): Throttle {
  let last = -Infinity;
  let chain: Promise<void> = Promise.resolve();
  return () => {
    const turn = chain.then(async () => {
      const wait = last + delayMs - clock.now();
      if (wait > 0) await clock.sleep(wait);
      last = clock.now();
    });
    chain = turn.catch(() => undefined);
    return turn;
  };
}

/** The throttle of this process: every request to the site goes through it, so the pause holds across fetches. */
const processThrottle = createThrottle();

export interface BulbapediaRequester {
  /** The wikitext and revision of one page. */
  page(title: string): Promise<BulbapediaRevision>;
  /** The wikitext and revision of each title, in order, several to a request. */
  titles(titles: readonly string[]): Promise<BulbapediaRevision[]>;
}

/**
 * Requests to the API, one at a time and 5 seconds apart, under the generic client name. robots.txt is read first (once) and the API path is refused if it is
 * disallowed or if the site asks for a longer delay than ours. Any status other than 200 stops the fetch: a refusal is never retried or worked around.
 */
export function createRequester(
  fetchImpl: typeof fetch = fetch,
  throttle: Throttle = processThrottle,
  delayMs = BULBAPEDIA_DELAY_MS,
): BulbapediaRequester {
  const get = async (url: string): Promise<string> => {
    await throttle();
    const response = await fetchImpl(url, { headers: { 'user-agent': BULBAPEDIA_USER_AGENT } });
    if (response.status !== 200) return fail(url, `answered ${response.status}. The source is not read any further.`);
    return response.text();
  };
  let checked: Promise<void> | undefined;
  const robots = () => checked ??= (async () => {
    const rules = robotsRules(await get(BULBAPEDIA_ROBOTS));
    const path = new URL(BULBAPEDIA_API).pathname;
    if (rules.disallowed.some(prefix => path.startsWith(prefix))) fail('robots.txt', `disallows ${path}`);
    if (rules.crawlDelay * 1000 > delayMs) fail('robots.txt', `asks for a delay of ${rules.crawlDelay} seconds, more than the ${delayMs / 1000} the build waits`);
  })();
  return {
    async page(title) {
      await robots();
      return parseRevision(await get(bulbapediaApiUrl(title)), title);
    },
    async titles(titles) {
      await robots();
      const out: BulbapediaRevision[] = [];
      for (let i = 0; i < titles.length; i += TITLES_PER_REQUEST) {
        const batch = titles.slice(i, i + TITLES_PER_REQUEST);
        out.push(...parseRevisions(await get(bulbapediaApiUrl(batch.join('|'))), batch));
      }
      return out;
    },
  };
}

/** Reads one page into its extract. The extract is checked for prose before it is kept. */
export async function readPage(
  id: string, page: BulbapediaPage, fetchPage: (title: string) => Promise<BulbapediaRevision>, fetchTitles?: (titles: readonly string[]) => Promise<BulbapediaRevision[]>,
): Promise<{ revision: number; extract: unknown }> {
  let revision: number;
  let extract: unknown;
  if (page.titles) {
    if (!fetchTitles) fail(id, 'needs a reader of several titles');
    const revisions = page.titles.length > 0 ? await fetchTitles!(page.titles) : [];
    revision = Math.max(0, ...revisions.map(r => r.revision));
    extract = page.extractMembers!(revisions.map((r, i) => ({ ...r, title: page.titles![i]! })));
  } else {
    const read = await fetchPage(page.title);
    const { wikitext } = read;
    revision = read.revision;
    if (page.members) {
      const titles = page.members(wikitext, id);
      if (!fetchTitles) fail(id, 'needs a reader of several titles');
      const revisions = await fetchTitles!(titles);
      extract = page.extractMembers!(revisions.map((r, i) => ({ ...r, title: titles[i]! })));
    } else extract = page.extract(wikitext, id);
  }
  const problems = page.gameText ? [] : proseProblems(extract, 'extract', new Set(page.titles));
  if (problems.length > 0) fail(id, `the extract is not numbers and join keys: ${problems.slice(0, 3).join('; ')}`);
  return { revision, extract };
}

/**
 * Reads every page of the list, each one cached on its own (source `bulbapedia`, query `extract`) so adding a page requests only that page. The cache holds the
 * extract and the revision, never the wikitext.
 */
export async function fetchBulbapediaSource(deps: BulbapediaDeps): Promise<{ value: BulbapediaData; fetchedAt: string }> {
  const list = deps.pages ?? BULBAPEDIA_PAGES;
  let requester: BulbapediaRequester | undefined;
  const fetchPage = deps.fetchPage ?? (title => (requester ??= createRequester()).page(title));
  const fetchTitles = deps.fetchTitles ?? (titles => (requester ??= createRequester()).titles(titles));
  const value: BulbapediaData = { site: BULBAPEDIA_SITE, retrieved: null, pages: {}, revisions: {}, extracts: {} };
  let newest = '';
  for (const id of Object.keys(list).sort()) {
    const page = list[id]!;
    const entry = await deps.cache.get('bulbapedia', 'extract', `GET ${bulbapediaApiUrl(page.title)} v${page.version}${page.members ? ' members' : ''}${page.titles ? ` titles ${sha256(page.titles.join('|'))}` : ''}`, null, async () =>
      JSON.stringify(await readPage(id, page, fetchPage, fetchTitles)),
    );
    const read = JSON.parse(entry.body) as { revision: number; extract: unknown };
    value.extracts[id] = read.extract;
    value.revisions[id] = read.revision;
    value.pages[id] = sha256(JSON.stringify(read.extract));
    if (entry.fetchedAt > newest) newest = entry.fetchedAt;
  }
  value.retrieved = newest ? newest.slice(0, 10) : null;
  return { value, fetchedAt: newest };
}

/** What Bulbapedia says about being read by a program, as found by hand when the source was added (ADR 0005, 2026-12-14). */
const BULBAPEDIA_TERMS = {
  checked: '2026-12-14',
  url: `${BULBAPEDIA_SITE}/robots.txt`,
  finding: 'robots.txt sets Crawl-delay: 5 and allows the API; the text is CC BY-NC-SA 2.5; the user decided to read it through the API only, numbers and rules only, one request every 5 seconds.',
};

export const bulbapediaAdapter = sourceAdapter({
  refresh: 'bulbapedia',
  seed: 'rawBulbapedia',
  fixture: 'bulbapedia',
  fetch: cache => fetchBulbapediaSource({ cache }),
  check(_: BulbapediaData) {},
  /**
   * Bulbapedia, read through its MediaWiki API on `retrieved` (ticket 119), which is null while no page is read. The pin of a page is its revision id and the SHA-256 of its
   * extracted numbers, and the wikitext is not kept. `license` is the site's, `terms` is what its robots.txt and licence say about reading it, as found on `checked`.
   */
  record: ({ value }: Fetched<BulbapediaData>) => ({
    site: value.site,
    api: BULBAPEDIA_API,
    retrieved: value.retrieved,
    license: { spdx: 'CC-BY-NC-SA-2.5', url: 'https://creativecommons.org/licenses/by-nc-sa/2.5/' },
    terms: BULBAPEDIA_TERMS,
    pages: sortKeys(Object.fromEntries(Object.entries(value.pages).map(([id, hash]) => [id, {
      title: BULBAPEDIA_PAGES[id]?.title ?? id, revision: value.revisions[id]!, sha256: hash,
    }]))),
  }),
});
