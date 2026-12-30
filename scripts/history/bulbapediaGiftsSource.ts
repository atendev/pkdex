import type { GameId, Stat } from '../../src/records';
import type { BulbapediaPage } from './bulbapediaSource';
import { squash } from './serebiiSource';

export const ROSTER_RANCH_PAGE_ID = 'champions-roster-ranch';
export const CHAMPIONS_EVENTS_PAGE_ID = 'champions-event-distributions';
export const CHAMPIONS_GAME_GIFTS_PAGE_ID = 'champions-game-distributions';
export const IN_GAME_TRADES_PAGE_ID = 'in-game-trades';

export type StatPoints = Partial<Record<Stat, number>>;
export type GiftGender = 'male' | 'female';

/** A Pokémon Champions Pokémon with every value fixed. Names are squashed join keys. */
export interface ChampionsBuild {
  dex: number;
  species: string;
  ability: string;
  nature: string;
  gender?: GiftGender;
  moves: string[];
  statPoints: StatPoints;
  heldItem?: string;
}

/** The tutorial's ten Pokémon, one of which is chosen, and for each the five more its choice brings. */
export interface RosterRanchExtract {
  lineup: ChampionsBuild[];
  /** `leadHeldItem` is the item the tutorial's autobuild gives the chosen Pokémon. */
  teams: { lead: string; leadHeldItem: string; members: ChampionsBuild[] }[];
}

export interface ChampionsGift extends ChampionsBuild {
  form?: 'alola' | 'curly' | 'battlebond' | 'female' | 'male';
  ball: string;
  shiny?: 'always';
  startDate: string;
  /** Absent where the gift has no end. A one-day distribution ends the day it starts. */
  endDate?: string;
}

export interface TradePokemon {
  dex: number;
  species: string;
  form?: 'alola' | 'galar' | 'paldea' | 'paldeacombat' | 'west';
}

export interface InGameTrade {
  game: GameId;
  gives: TradePokemon;
  /** Absent where any Pokémon is taken. */
  asks?: TradePokemon;
  /** The page's name of the place, a join key. */
  location: string;
}

const fail = (where: string, why: string): never => { throw new Error(`Bulbapedia ${where}: ${why}`); };

const uncomment = (wikitext: string): string => wikitext.replace(/<!--[\s\S]*?-->/g, '');

/** Splits a template's body at the pipes that are not inside a nested template or link. */
function params(body: string): string[] {
  const out = [''];
  let depth = 0;
  for (const token of body.split(/(\{\{|\}\}|\[\[|\]\]|\|)/)) {
    if (token === '{{' || token === '[[') depth++;
    else if (token === '}}' || token === ']]') depth--;
    if (token === '|' && depth === 0) out.push('');
    else out[out.length - 1] += token;
  }
  return out;
}

const STAT_ORDER: readonly Stat[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
const GENDERS: Readonly<Record<string, GiftGender>> = { male: 'male', female: 'female', m: 'male', f: 'female' };

function statValue(cell: string, where: string): number {
  if (!/^\d{1,2}$/.test(cell) || Number(cell) > 32) fail(where, `a stat point value is ${JSON.stringify(cell)}`);
  return Number(cell);
}

/** One `lop/Champions` row: number, name, ability, item, four move and type pairs, nature, six stat point cells and the gender. */
function readBuild(row: string, where: string): ChampionsBuild {
  const cells = params(row);
  if (cells.length !== 20) fail(where, `a row has ${cells.length} cells, not 20`);
  const [dex, name, ability, item, ...rest] = cells as [string, string, string, string, ...string[]];
  const nature = rest[8]!;
  const gender = /^gender=(male|female)$/.exec(rest[15]!)?.[1];
  if (!/^\d{4}$/.test(dex) || !name || !ability || !nature || !gender) fail(where, `the row of ${JSON.stringify(name)} is not understood`);
  return {
    dex: Number(dex),
    species: squash(name),
    ability: squash(ability),
    nature: squash(nature),
    gender: GENDERS[gender!]!,
    moves: [0, 2, 4, 6].map(i => squash(rest[i]!)),
    statPoints: Object.fromEntries(STAT_ORDER.flatMap((stat, i) => (rest[9 + i] ? [[stat, statValue(rest[9 + i]!, where)]] : []))),
    ...(item ? { heldItem: squash(item) } : {}),
  };
}

function readBuilds(section: string, where: string): ChampionsBuild[] {
  const rows = section.split('\n').filter(line => /^\{\{lop\/Champions\|/i.test(line));
  return rows.map(line => readBuild(/^\{\{lop\/Champions\|(.*)\}\}$/i.exec(line.trim())?.[1] ?? fail(where, 'a row does not end on its line'), where));
}

export function extractRosterRanch(wikitext: string, where: string): RosterRanchExtract {
  const sections = uncomment(wikitext).split(/^(?=={2,4}[^=])/m);
  const lineupSection = sections.find(s => s.startsWith('==First Pokémon==')) ?? fail(where, 'has no First Pokémon section');
  const lineup = readBuilds(lineupSection, where);
  if (lineup.length !== 10 || lineup.some(build => build.heldItem)) fail(where, `the lineup is not ten Pokémon without items (${lineup.length})`);

  const teams = sections.flatMap(section => {
    const heading = /^====(.+) team====/.exec(section)?.[1];
    if (heading === undefined) return [];
    const [lead, ...members] = readBuilds(section, `${where} ${heading}`);
    const chosen = lineup.find(build => build.species === squash(heading)) ?? fail(where, `${heading} is not in the lineup`);
    const { heldItem, ...fixed } = lead ?? fail(where, `the ${heading} team is empty`);
    if (members.length !== 5 || !heldItem || JSON.stringify(fixed) !== JSON.stringify(chosen)) fail(where, `the ${heading} team is not the chosen Pokémon and five more`);
    return [{ lead: chosen.species, leadHeldItem: heldItem!, members }];
  });
  if (new Set(teams.map(t => t.lead)).size !== 10 || teams.length !== 10) fail(where, `${teams.length} teams for ten choices`);
  return { lineup, teams };
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "April 8, 2026 Onwards", "December 29, 2026", "June 12 to 18, 2026", "December 2, 2026 to January 6, 2027" and their like. */
export function readDateRange(text: string, where: string): { startDate: string; endDate?: string } {
  const bad = (): never => fail(where, `the date ${JSON.stringify(text)} is not understood`);
  const m = /^([A-Z][a-z]+) (\d{1,2})(?:, (\d{4}))?(?: to (?:([A-Z][a-z]+) )?(\d{1,2}), (\d{4})| (Onwards))?$/.exec(text.trim()) ?? bad();
  const [, month, day, year, endMonth, endDay, endYear, onwards] = m;
  const iso = (y: string | undefined, name: string, d: string): string => {
    const index = MONTHS.indexOf(name);
    if (index < 0 || !y) return bad();
    return `${y}-${String(index + 1).padStart(2, '0')}-${d.padStart(2, '0')}`;
  };
  const startDate = iso(year ?? endYear, month!, day!);
  if (onwards) return { startDate };
  return { startDate, endDate: endDay ? iso(endYear, endMonth ?? month!, endDay) : startDate };
}

const EVENT_PARAMS: ReadonlySet<string> = new Set([
  'wctitle', 'ball', 'pokemon', 'form', 'lp', 'ndex', 'gender', 'type', 'type2', 'ability', 'nature', 'title', 'hpsp', 'atksp', 'defsp', 'spasp', 'spdsp', 'spesp',
  ...[1, 2, 3, 4].flatMap(i => [`move${i}`, `move${i}type`, `move${i}cat`]),
]);

const EVENT_FORMS: Readonly<Record<string, NonNullable<ChampionsGift['form']>>> = {
  'Alolan Form': 'alola', 'Curly Form': 'curly', 'Battle Bond': 'battlebond', Female: 'female', Male: 'male',
};

/** Every `Champsevent` block with the `entrybottom` under it. Item gifts use other templates and are not read. */
export function extractChampionsGifts(wikitext: string, where: string): ChampionsGift[] {
  const text = uncomment(wikitext);
  const heads = text.split('{{Champsevent/head').length - 1;
  const blocks = [...text.matchAll(/\{\{Champsevent\/head([\s\S]*?)\n\}\}\s*\{\{G9event\/entrybottom\|champs\|([^\n]*)\}\}\n/g)];
  if (blocks.length !== heads) fail(where, `${blocks.length} of ${heads} Pokémon gifts have a date line`);
  return blocks.map(([, body, bottom]) => {
    const values = new Map<string, string>();
    for (const part of body!.split('\n').flatMap(line => params(line))) {
      if (!part.trim()) continue;
      const eq = part.indexOf('=');
      const key = part.slice(0, eq).trim();
      if (eq < 0 || !EVENT_PARAMS.has(key)) fail(where, `a gift has the unknown parameter ${JSON.stringify(part.slice(0, 30))}`);
      values.set(key, part.slice(eq + 1).trim());
    }
    const need = (key: string): string => values.get(key) || fail(where, `a gift of ${values.get('pokemon')} has no ${key}`);
    const at = `${where} ${need('pokemon')}`;
    const formName = values.get('form');
    const genderCode = values.get('gender');
    const { startDate, endDate } = readDateRange(params(bottom!).at(-1)!, at);
    return {
      dex: Number(need('ndex')),
      species: squash(need('pokemon')),
      ...(formName ? { form: EVENT_FORMS[formName] ?? fail(at, `the form ${JSON.stringify(formName)} is not known`) } : {}),
      ball: squash(need('ball')),
      ...(genderCode ? { gender: GENDERS[genderCode] ?? fail(at, `the gender ${JSON.stringify(genderCode)} is not known`) } : {}),
      ability: squash(need('ability')),
      nature: squash(need('nature')),
      moves: [1, 2, 3, 4].flatMap(i => (values.get(`move${i}`) ? [squash(values.get(`move${i}`)!)] : [])),
      statPoints: Object.fromEntries(STAT_ORDER.flatMap(stat => (values.get(`${stat}sp`) ? [[stat, statValue(values.get(`${stat}sp`)!, at)]] : []))),
      startDate,
      ...(endDate ? { endDate } : {}),
    };
  });
}

const both = (a: string, b: string): GameId[] => [a, b];

/** The sections of the In-game trade page read, by heading, with the games each is for. */
const TRADE_SECTIONS: Readonly<Record<string, GameId[]>> = {
  'Pokémon X and Y': both('x', 'y'),
  'Pokémon Omega Ruby and Alpha Sapphire': both('omega-ruby', 'alpha-sapphire'),
  'Pokémon Sun and Moon': both('sun', 'moon'),
  'Pokémon Ultra Sun and Ultra Moon': both('ultra-sun', 'ultra-moon'),
  'Pokémon: Let\'s Go, Pikachu! and Let\'s Go, Eevee!': both('lets-go-pikachu', 'lets-go-eevee'),
  'Pokémon Brilliant Diamond and Shining Pearl': both('brilliant-diamond', 'shining-pearl'),
  'Pokémon Scarlet and Violet': both('scarlet', 'violet'),
  'The Indigo Disk': both('the-indigo-disk-scarlet', 'the-indigo-disk-violet'),
  'Pokémon Legends: Z-A': ['legends-za'],
  'Mega Dimension': ['mega-dimension'],
};

/** Sections from Generation VI on whose trades PokeAPI already has with the species asked. */
const COVERED_SECTIONS: ReadonlySet<string> = new Set(['Pokémon Sword and Shield', 'The Isle of Armor']);

interface Cell { attributes: string; text: string; }

/** The rows of the first table of a section, as cells, with each `rowspan` cell repeated into the rows it covers. */
function tableRows(section: string, where: string): Cell[][] {
  const table = /^\{\|[\s\S]*?^\|\}/m.exec(section)?.[0] ?? fail(where, 'has no table');
  const rows: Cell[][] = [];
  const pending: ({ cell: Cell; left: number } | undefined)[] = [];
  for (const chunk of table.split('\n').slice(1, -1).join('\n').split(/^\|-.*$/m)) {
    const raw: string[] = [];
    for (const line of chunk.split('\n')) {
      if (line.startsWith('!')) break;
      if (line.startsWith('|')) raw.push(line.slice(1));
      else if (raw.length > 0) raw[raw.length - 1] += `\n${line}`;
    }
    if (raw.length === 0) continue;
    const row: Cell[] = [];
    let next = 0;
    for (let column = 0; next < raw.length || (pending[column]?.left ?? 0) > 0; column++) {
      const spanned = pending[column];
      if (spanned && spanned.left > 0) {
        spanned.left--;
        row.push(spanned.cell);
        continue;
      }
      const [, attributes = '', text] = /^((?:\s*(?:rowspan|style)="[^"]*")+\s*\|)?([\s\S]*)$/.exec(raw[next++]!)!;
      const cell = { attributes, text: text!.trim() };
      const span = Number(/rowspan="(\d+)"/.exec(attributes)?.[1] ?? 1);
      if (span > 1) pending[column] = { cell, left: span - 1 };
      row.push(cell);
    }
    rows.push(row);
  }
  return rows;
}

function readLocation(text: string, where: string): string {
  const link = /^\[\[([^\]|]+)(?:\|[^\]]*)?\]\]$/.exec(text)?.[1];
  if (link) return link;
  const route = /^\{\{rt\|(\d+)\|([A-Z][a-z]+)\}\}$/.exec(text);
  if (route) return `${route[2]} Route ${route[1]}`;
  return /^\{\{OBP\|([^|}]+)\|[^|}]+\}\}$/.exec(text)?.[1] ?? fail(where, `the place ${JSON.stringify(text)} is not understood`);
}

const SPRITE_FORMS: Readonly<Record<string, NonNullable<TradePokemon['form']>>> = {
  Alola: 'alola', Galar: 'galar', Paldea: 'paldea', 'Paldea Combat': 'paldeacombat',
};
const REGION_FORMS: Readonly<Record<string, string>> = { Alolan: 'alola', Galarian: 'galar', Paldean: 'paldea' };

/** A Pokémon from its sprite cell, which carries the number and the form, and its name cell. An evolution on receipt, noted after an arrow, is not read. */
function readPokemon(sprite: string, label: string, where: string): TradePokemon {
  const image = /^\{\{MSP\/[^|}]+\|(\d+)(A|XY)?\|([^|}]+)(?:\|form=-([^|}]+))?\}\}$/.exec(sprite) ?? fail(where, `the sprite ${JSON.stringify(sprite)} is not understood`);
  const [, dex, suffix, name, formName] = image;
  let rest = label
    .replace(/<ref[^>]*\/>|<ref[^>]*>[\s\S]*?<\/ref>/g, '')
    .replace(/(?:<br>)?(?:<small>)?→.*$/s, '')
    .replace(/\{\{(?:p\|[^|}]+|TP\|[^|}]+\|[^|}]+|[Mm]ale|female|shinystar)\}\}|\(any form\)|\[\[Foreign Pokédex entries\|\(foreign\)\]\]|<br>|<\/?small>/g, '');
  let form: TradePokemon['form'] = suffix === 'A' ? 'alola' : formName ? SPRITE_FORMS[formName] ?? fail(where, `the form ${JSON.stringify(formName)} is not known`) : undefined;
  const region = /\{\{rf\|([A-Za-z]+)\}\}/.exec(rest);
  if (region) {
    if (REGION_FORMS[region[1]!] !== form) fail(where, `${name} is labelled ${region[1]} and pictured otherwise`);
    rest = rest.replace(region[0], '');
  }
  if (rest.includes('West Sea')) {
    form = 'west';
    rest = rest.replace(/\[\[[^\]|]+\|West Sea\]\]/, '');
  }
  if (rest.trim()) fail(where, `the name cell of ${name} holds ${JSON.stringify(rest.trim().slice(0, 40))}`);
  return { dex: Number(dex), species: squash(name!), ...(form ? { form } : {}) };
}

export function extractInGameTrades(wikitext: string, where: string): InGameTrade[] {
  const out: InGameTrade[] = [];
  const seen = new Set<string>();
  let generation = '';
  for (const section of uncomment(wikitext).split(/^(?==+)/m)) {
    const heading = /^(=+)\s*(.*?)\s*=+/.exec(section);
    if (!heading) continue;
    const [, level, name] = heading;
    if (level!.length === 2) generation = '';
    if (level!.length === 3) generation = name!;
    if (level!.length < 4 || !/^Generation (VI|VII|VIII|IX)$/.test(generation) || COVERED_SECTIONS.has(name!)) continue;
    const games = TRADE_SECTIONS[name!] ?? fail(where, `the section ${JSON.stringify(name)} is not known`);
    seen.add(name!);
    const at = `${where} ${name}`;
    const asksColumn = section.includes('Player\'s Pokémon');
    for (const row of tableRows(section, at)) {
      const text = (column: number): string => row[column]?.text ?? fail(at, `a row has ${row.length} cells`);
      const location = readLocation(text(0), at);
      const any = asksColumn && text(2) === 'Any Pokémon';
      const asks = asksColumn && !any ? readPokemon(text(1), text(2), at) : undefined;
      const gives = asksColumn ? readPokemon(text(3), text(4), at) : readPokemon(text(1), text(2), at);
      const only = ['Pikachu', 'Eevee'].find(v => row.some(cell => cell.attributes.includes(`Let's Go ${v} color`)));
      for (const game of only ? games.filter(g => g === `lets-go-${only.toLowerCase()}`) : games) {
        out.push({ game, gives, ...(asks ? { asks } : {}), location });
      }
    }
  }
  const missing = Object.keys(TRADE_SECTIONS).filter(name => !seen.has(name));
  if (missing.length > 0) fail(where, `sections not found: ${missing.join(', ')}`);
  return out;
}

/** The pages of the one-time gifts, to read with `BULBAPEDIA_PAGES`' reader. */
export const GIFT_PAGES: Readonly<Record<string, BulbapediaPage>> = {
  [ROSTER_RANCH_PAGE_ID]: { title: 'Roster Ranch', version: 1, extract: extractRosterRanch },
  [CHAMPIONS_EVENTS_PAGE_ID]: { title: 'List of event distributions in Pokémon Champions', version: 1, extract: extractChampionsGifts },
  [CHAMPIONS_GAME_GIFTS_PAGE_ID]: { title: 'List of game-based distributions in Pokémon Champions', version: 1, extract: extractChampionsGifts },
  [IN_GAME_TRADES_PAGE_ID]: { title: 'In-game trade', version: 1, extract: extractInGameTrades },
};
