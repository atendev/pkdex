import { toId } from '../ids/toId';
import { sortKeys, sourceAdapter, type Fetched } from '../pipeline/adapter';
import type { SourceCache } from '../pipeline/cache';
import { sha256 } from '../pipeline/hash';

export const ALMARS_SITE = 'https://almarsguides.com';
export const ALMARS_BASE = `${ALMARS_SITE}/retro/walkthroughs/gamecube/games`;
/** The client name sent with every request. It names the tool and carries nothing about the project or its maintainers. */
export const ALMARS_USER_AGENT = 'pkdex-data-build';
/** The pause between two requests, in milliseconds. */
export const ALMARS_DELAY_MS = 3000;

/** The two games the lists describe, with the folder each lives in. */
export const ALMARS_GAMES = { colosseum: 'pokemoncolosseum', xd: 'pokemonxd' } as const;
export type AlmarsGame = keyof typeof ALMARS_GAMES;

const range = (prefix: string, to: number): string[] => Array.from({ length: to }, (_, i) => `${prefix}-${i + 1}`);

/**
 * The pages the build reads, per game. Colosseum is read whole. For XD the tables of Pokemon-XD-Code are complete, so only the lists XD-Code lacks
 * are read whole (items, TMs, Shadow moves, Shadow Pokémon), and three of the ten species pages and three of the nine move pages are read as a sample
 * to check the lists against the table. The natures, abilities and key item pages were read once to verify the source and are not read by the build.
 */
export const ALMARS_PAGES: Readonly<Record<AlmarsGame, readonly string[]>> = {
  colosseum: [...range('pokemon', 10), ...range('moves', 9), 'tms', 'items-1', 'items-2', 'items-3', 'items-balls-berries', 'shadow-moves', 'shadow-pokemon-1', 'shadow-pokemon-2'],
  xd: ['pokemon-1', 'pokemon-5', 'pokemon-10', 'moves-1', 'moves-5', 'moves-9', 'tms', 'items-1', 'items-2', 'items-3', 'items-balls-berries', 'shadow-moves', 'shadow-pokemon-1', 'shadow-pokemon-2'],
};

export const almarsUrl = (game: AlmarsGame, page: string): string => `${ALMARS_BASE}/${ALMARS_GAMES[game]}/misc/lists/${page}/`;

/** A page's id in the extract's `pages` map. */
export const almarsPageId = (game: AlmarsGame, page: string): string => `${game}/${page}`;

export const ALMARS_STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;
export type AlmarsStat = (typeof ALMARS_STATS)[number];

/** Pokémon types by the name the lists use. `???` is the unknown type of Curse. */
const TYPES: Readonly<Record<string, string>> = {
  normal: 'normal', fighting: 'fighting', flying: 'flying', poison: 'poison', ground: 'ground', rock: 'rock', bug: 'bug', ghost: 'ghost', steel: 'steel',
  fire: 'fire', water: 'water', grass: 'grass', electric: 'electric', psychic: 'psychic', ice: 'ice', dragon: 'dragon', dark: 'dark', '???': 'unknown',
};
const GROWTH: Readonly<Record<string, string>> = {
  'medium fast': 'medium', erratic: 'slow-then-very-fast', fluctuating: 'fast-then-very-slow', 'medium slow': 'medium-slow', fast: 'fast', slow: 'slow',
};
const STAT_NAMES: Readonly<Record<string, AlmarsStat>> = { hp: 'hp', attack: 'atk', defense: 'def', 'sp. atk': 'spa', 'sp. def': 'spd', speed: 'spe' };

/** A name as a join key: lower case, letters and digits only. Names are never kept, only their keys. */
export const squash = (name: string): string => {
  try {
    return toId(name).replace(/-/g, '');
  } catch {
    return '';
  }
};

/** One species: the numbers and ids of a stats entry. The name is not kept. `female` is the chance of a female in eighths, or -1 for genderless. */
export interface AlmarsSpecies {
  dex: number;
  types: string[];
  abilities: string[];
  stats: Record<AlmarsStat, number>;
  catchRate: number;
  female: number;
  growth: string;
  baseExp: number;
  /** Effort yield per stat, in the order of `ALMARS_STATS`. */
  ev: number[];
  baseHappiness: number;
}

/** One move. `power` and `accuracy` are 0 where the list gives none. `type` is `null` where the list gives none (Curse and Hidden Power). */
export interface AlmarsMove {
  key: string;
  type: string | null;
  power: number;
  accuracy: number;
  pp: number;
}

/** One Shadow move of the Shadow move page. The page gives no type. */
export interface AlmarsShadowMove {
  key: string;
  power: number;
  accuracy: number;
  pp: number;
}

/** One entry of an item list. `price` is the buy price, or -1 where the list gives none. */
export interface AlmarsItem {
  key: string;
  price: number;
}

export interface AlmarsTm {
  tm: number;
  move: string;
  price: number;
}

/** One Shadow Pokémon. `species` is the join key of its name. `moves` and `purified` are move keys. `catchRate` and `heartGauge` are 0 where the page gives none (Colosseum's). */
export interface AlmarsShadowPokemon {
  species: string;
  level: number;
  heldItem: string | null;
  moves: string[];
  purified: string[];
  catchRate: number;
  heartGauge: number;
}

export interface AlmarsGameData {
  species: AlmarsSpecies[];
  moves: AlmarsMove[];
  shadowMoves: AlmarsShadowMove[];
  items: AlmarsItem[];
  tms: AlmarsTm[];
  shadowPokemon: AlmarsShadowPokemon[];
}

/** The compact extract that the cache holds and the build reads. Numbers and join keys only: no description, effect text or page. */
export interface AlmarsData {
  site: string;
  retrieved: string;
  /** SHA-256 of each page's extracted numbers (canonical JSON of what the page contributed), keyed by page id. The pages themselves are not kept. */
  pages: Record<string, string>;
  colosseum: AlmarsGameData;
  xd: AlmarsGameData;
}

export interface AlmarsDeps {
  cache: SourceCache;
  /** Replaceable for tests. Resolves to the extract. */
  fetchAlmars?: () => Promise<AlmarsData>;
}

const fail = (where: string, why: string): never => { throw new Error(`Almar's Guides ${where}: ${why}`); };

/** The plain text of an HTML fragment: tags dropped, entities for the few the pages use decoded. Used only to read numbers and keys. */
const text = (html: string): string => html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#0?39;|&apos;/g, '\'').replace(/&eacute;/g, 'é').replace(/\s+/g, ' ').trim();

const int = (value: string | undefined, where: string, what: string, min = 0, max = 65535): number => {
  const n = value === undefined ? NaN : Number(value.replace(/[, ]/g, ''));
  if (!Number.isInteger(n) || n < min || n > max) return fail(where, `${what} is ${JSON.stringify(value)}, outside ${min} to ${max}`);
  return n;
};

interface Block {
  heading: string;
  /** Label to value, for `<strong>Label:</strong> value` lines. */
  fields: Map<string, string>;
  /** The paragraph's plain text. */
  plain: string;
}

/** The paragraphs of a list page that hold a bold heading, in order. The navigation paragraph and headings without a label are left in: callers skip what they do not read. */
function blocks(html: string): Block[] {
  const out: Block[] = [];
  for (const [, body] of html.matchAll(/<p class="style1">([\s\S]*?)<\/p>/g)) {
    const bold = [...body!.matchAll(/<strong>([\s\S]*?)<\/strong>([^<]*(?:<br\s*\/?>)?)/g)];
    if (bold.length === 0) continue;
    const first = text(bold[0]![1]!);
    const fields = new Map<string, string>();
    for (const [, label, value] of bold.slice(1)) fields.set(text(label!).replace(/:$/, ''), text(value!.replace(/<br\s*\/?>/g, '')));
    out.push({ heading: first, fields, plain: text(body!) });
  }
  return out;
}

const pageHash = (value: unknown): string => sha256(JSON.stringify(value));

function parseSpecies(html: string, where: string): AlmarsSpecies[] {
  const out: AlmarsSpecies[] = [];
  for (const b of blocks(html)) {
    const f = b.fields;
    if (!f.has('National Dex number')) continue;
    const at = `${where} ${JSON.stringify(b.heading)}`;
    const types = f.get('Type')!.split('/').map(t => TYPES[t.trim().toLowerCase()] ?? fail(at, `type ${JSON.stringify(t)} is unknown`));
    const stats = /^HP (\d+), Attack (\d+), Defense (\d+), Sp\. Atk (\d+), Sp\. Def (\d+), Speed (\d+) \(total (\d+)\)$/.exec(f.get('Base stats') ?? '');
    if (!stats) fail(at, `base stats read ${JSON.stringify(f.get('Base stats'))}`);
    const [hp, atk, def, spa, spd, spe, total] = stats!.slice(1).map(Number) as [number, number, number, number, number, number, number];
    if (hp + atk + def + spa + spd + spe !== total) fail(at, 'base stats do not add up to the page\'s total');
    const gender = f.get('Gender') ?? '';
    const female = gender === 'Genderless' ? -1 : gender === 'Always female' ? 8 : gender === 'Always male' ? 0 : (() => {
      const m = /^([\d.]+)% male, ([\d.]+)% female$/.exec(gender);
      const eighths = m ? Number(m[2]) / 12.5 : NaN;
      return Number.isInteger(eighths) ? eighths : fail(at, `gender reads ${JSON.stringify(gender)}`);
    })();
    const ev = [0, 0, 0, 0, 0, 0];
    for (const part of (f.get('EV yield') ?? '').split(',')) {
      const m = /^(\d+) (HP|Attack|Defense|Sp\. Atk|Sp\. Def|Speed)$/.exec(part.trim());
      if (!m) fail(at, `EV yield reads ${JSON.stringify(f.get('EV yield'))}`);
      ev[ALMARS_STATS.indexOf(STAT_NAMES[m![2]!.toLowerCase()]!)] = Number(m![1]);
    }
    const growth = GROWTH[(f.get('Growth rate') ?? '').toLowerCase()] ?? fail(at, `growth rate reads ${JSON.stringify(f.get('Growth rate'))}`);
    out.push({
      dex: int(f.get('National Dex number'), at, 'the dex number', 1, 386),
      types, abilities: (f.get('Abilities') ?? '').split('/').map(a => squash(a)).filter(Boolean),
      stats: { hp, atk, def, spa, spd, spe }, catchRate: int(f.get('Catch rate'), at, 'the catch rate', 0, 255), female, growth,
      baseExp: int(f.get('Base EXP'), at, 'the base experience', 0, 255), ev, baseHappiness: int(f.get('Base happiness'), at, 'the base happiness', 0, 255),
    });
  }
  return out;
}

const percent = (value: string | undefined, at: string): number => (value === undefined ? 0 : int(value.replace('%', ''), at, 'the accuracy', 0, 100));

function parseMoves(html: string, where: string): AlmarsMove[] {
  const out: AlmarsMove[] = [];
  for (const b of blocks(html)) {
    const f = b.fields;
    if (!f.has('PP') || !f.has('Effect')) continue;
    const at = `${where} ${JSON.stringify(b.heading)}`;
    out.push({
      key: squash(b.heading), type: f.has('Type') ? TYPES[f.get('Type')!.toLowerCase()] ?? fail(at, `type ${JSON.stringify(f.get('Type'))} is unknown`) : null,
      power: f.has('Power') ? int(f.get('Power'), at, 'the power', 0, 255) : 0, accuracy: percent(f.get('Accuracy'), at), pp: int(f.get('PP'), at, 'the PP', 1, 64),
    });
  }
  return out;
}

function parseShadowMoves(html: string, where: string): AlmarsShadowMove[] {
  const out: AlmarsShadowMove[] = [];
  for (const b of blocks(html)) {
    const f = b.fields;
    if (!f.has('PP') || f.has('Type')) continue;
    const at = `${where} ${JSON.stringify(b.heading)}`;
    out.push({ key: squash(b.heading), power: f.has('Power') ? int(f.get('Power'), at, 'the power', 0, 255) : 0, accuracy: percent(f.get('Accuracy'), at), pp: int(f.get('PP'), at, 'the PP', 1, 64) });
  }
  return out;
}

/** An item paragraph is a bold name followed by labeled lines. `Price:` is left out for what the game does not sell. */
function parseItems(html: string, where: string): AlmarsItem[] {
  return blocks(html).filter(b => b.fields.has('Description')).map(b => ({ key: squash(b.heading), price: b.fields.has('Price') ? int(b.fields.get('Price'), where, `${b.heading}'s price`, 0, 999999) : -1 }));
}

function parseTms(html: string, where: string): AlmarsTm[] {
  const out: AlmarsTm[] = [];
  for (const b of blocks(html)) {
    const m = /^TM(\d{2})$/.exec(b.heading);
    if (!m) continue;
    out.push({ tm: Number(m[1]), move: squash(b.fields.get('Move') ?? fail(where, `${b.heading} has no move`)), price: b.fields.has('Price') ? int(b.fields.get('Price'), where, `${b.heading}'s price`, 0, 999999) : -1 });
  }
  return out;
}

function parseShadowPokemon(html: string, where: string): AlmarsShadowPokemon[] {
  const out: AlmarsShadowPokemon[] = [];
  for (const b of blocks(html)) {
    const f = b.fields;
    const movesLabel = [...f.keys()].find(k => k.startsWith('Moves'));
    if (!f.has('Level') || movesLabel === undefined) continue;
    const at = `${where} ${JSON.stringify(b.heading)}`;
    const listed = f.get(movesLabel)!.split(',').map(m => m.trim()).filter(Boolean);
    const moves: string[] = [];
    const purified: string[] = [];
    for (const move of listed) {
      const m = /^(.*?)\s*\((.+)\)$/.exec(move);
      moves.push(squash(m ? m[1]! : move));
      if (m) purified.push(squash(m[2]!));
    }
    out.push({
      species: squash(b.heading), level: int(f.get('Level'), at, 'the level', 1, 100), heldItem: f.has('Held item') ? squash(f.get('Held item')!) : null, moves, purified,
      catchRate: f.has('Catch rate') ? int(f.get('Catch rate'), at, 'the catch rate', 0, 255) : 0, heartGauge: f.has('Heart gauge') ? int(f.get('Heart gauge'), at, 'the heart gauge', 0, 20000) : 0,
    });
  }
  return out;
}

/**
 * Reads the pages into the extract. `pages` maps a page id (`<game>/<page>`) to its HTML. A page that does not parse, a list that is empty, or a value outside its range fails with the page and entry.
 * The page text is read only to take numbers and join keys, and none of it is kept. `retrieved` is the date the pages were read.
 */
export function extractAlmars(pages: Readonly<Record<string, string>>, retrieved: string): AlmarsData {
  const hashes: Record<string, string> = {};
  const read = <T>(game: AlmarsGame, page: string, parse: (html: string, where: string) => T[]): T[] => {
    const id = almarsPageId(game, page);
    const html = pages[id] ?? fail(id, 'is missing');
    const rows = parse(html, id);
    if (rows.length === 0) fail(id, 'holds no entries');
    hashes[id] = pageHash(rows);
    return rows;
  };
  const game = (g: AlmarsGame): AlmarsGameData => {
    const listed = ALMARS_PAGES[g];
    const some = (prefix: string) => listed.filter(p => p.startsWith(prefix));
    return {
      species: some('pokemon-').flatMap(p => read(g, p, parseSpecies)),
      moves: some('moves-').flatMap(p => read(g, p, parseMoves)),
      shadowMoves: read(g, 'shadow-moves', parseShadowMoves),
      items: [...some('items-')].flatMap(p => read(g, p, parseItems)),
      tms: read(g, 'tms', parseTms),
      shadowPokemon: some('shadow-pokemon-').flatMap(p => read(g, p, parseShadowPokemon)),
    };
  };
  const colosseum = game('colosseum');
  const xd = game('xd');
  return { site: ALMARS_SITE, retrieved, pages: Object.fromEntries(Object.entries(hashes).sort(([a], [b]) => (a < b ? -1 : 1))), colosseum, xd };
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
export async function fetchAlmarsPages(now: () => string = () => new Date().toISOString().slice(0, 10), delayMs = ALMARS_DELAY_MS): Promise<AlmarsData> {
  const get = async (url: string): Promise<string> => {
    const response = await fetch(url, { headers: { 'user-agent': ALMARS_USER_AGENT } });
    if (response.status !== 200) throw new Error(`Almar's Guides answered ${response.status} for ${url}. The source is not read any further.`);
    return response.text();
  };
  const disallowed = robotsDisallowed(await get(`${ALMARS_SITE}/robots.txt`));
  const pages: Record<string, string> = {};
  for (const game of Object.keys(ALMARS_GAMES) as AlmarsGame[]) {
    for (const page of ALMARS_PAGES[game]) {
      const url = almarsUrl(game, page);
      const path = new URL(url).pathname;
      if (disallowed.some(prefix => path.startsWith(prefix))) throw new Error(`Almar's Guides robots.txt disallows ${path}`);
      await sleep(delayMs);
      pages[almarsPageId(game, page)] = await get(url);
    }
  }
  return extractAlmars(pages, now());
}

/** What Almar's Guides says about being read by a program, as found by hand when the source was added (ADR 0005, 2026-12-10). */
const ALMARS_TERMS = {
  checked: '2026-12-10',
  url: 'https://almarsguides.com/register/terms/',
  finding: 'robots.txt disallows only /MembersOnly/ and /Search/, and the terms forbid reproducing the site\'s design, layout, graphics and text but say nothing about reading it by program; pkdex keeps numbers only.',
};

export async function fetchAlmarsSource(deps: AlmarsDeps): Promise<{ value: AlmarsData; fetchedAt: string }> {
  const entry = await deps.cache.get('almars', 'extract', `GET ${ALMARS_BASE} ${Object.entries(ALMARS_PAGES).map(([g, p]) => `${g}:${p.join(',')}`).join(' ')}`, null, async () =>
    JSON.stringify(await (deps.fetchAlmars ?? (() => fetchAlmarsPages()))()),
  );
  const value = JSON.parse(entry.body) as AlmarsData;
  return { value, fetchedAt: entry.fetchedAt };
}

export const almarsAdapter = sourceAdapter({
  refresh: 'almars',
  seed: 'rawAlmars',
  fixture: 'almars',
  fetch: cache => fetchAlmarsSource({ cache }),
  check(value: AlmarsData) {
    if (value.colosseum?.species.length !== 386 || !value.xd?.items.length || !value.colosseum.moves.length) throw new Error('Almar\'s Guides cache holds a list of another length');
  },
  /**
   * Almar's Guides' lists for Colosseum and XD, read as web pages on `retrieved`. A web page has no commit, so the pin is the SHA-256 of each page's extracted
   * numbers. The pages themselves are not kept. `terms` is what the site says about reading it, as found on `checked`.
   */
  record: ({ value }: Fetched<AlmarsData>) => ({ site: value.site, retrieved: value.retrieved, terms: ALMARS_TERMS, pages: sortKeys(value.pages) }),
});
