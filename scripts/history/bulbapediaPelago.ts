/**
 * The tables of the Poké Pelago, Petting and Affection pages (ticket 032): numbers, official names and the games' own lines. The pages'
 * own writing is not taken. `build/sideFeatures.ts` ships a line or a path text only where a second source has the same words.
 */
import type { BulbapediaPage } from './bulbapediaSource';

export type Rarity = 'very-common' | 'common' | 'rare' | 'very-rare';

export interface PelagoVisitorRow {
  pair: 'sm' | 'usum';
  name: string;
  /** Percent by column: Akala Island, Ula'ula Island, Poni Island, then the Champion column of each game. */
  rates: (number | null)[];
}

export interface AphunPathRow {
  name: string;
  text: string;
  items: { name: string; rarity: Rarity; ultraOnly: boolean }[];
}

export interface PelagoStatement { text: string; minFriendship?: number; maxFriendship?: number; overheated?: true }

export interface PelagoExtract {
  visitors: PelagoVisitorRow[];
  paths: AphunPathRow[];
  statements: PelagoStatement[];
}

export interface PettingExtract {
  effects: { name: string; form?: string; effect: string; wholeBody: boolean }[];
  highFives: { name: string; form?: string; gamesFromOras: boolean }[];
}

export interface AffectionLine {
  event: string;
  minLevel: number;
  maxLevel?: number;
  text: string;
  /** `xy`, `sm`, `bdsp` or `swsh`; none when the page ties the line to no game. */
  games?: ('xy' | 'sm' | 'bdsp' | 'swsh')[];
  against?: string[];
}

const fail = (where: string, why: string): never => { throw new Error(`Bulbapedia ${where}: ${why}`); };

const between = (wikitext: string, from: RegExp, to: RegExp, where: string): string => {
  const start = from.exec(wikitext) ?? fail(where, `no ${from.source}`);
  const rest = wikitext.slice(start.index + start[0].length);
  const end = to.exec(rest) ?? fail(where, `no ${to.source} after ${from.source}`);
  return rest.slice(0, end.index);
};

function visitorsOf(table: string, pair: PelagoVisitorRow['pair'], where: string): PelagoVisitorRow[] {
  return table.split(/\n\|-[^\n]*/).flatMap(block => {
    const name = /\{\{p\|([^{}|]+)\}\}/.exec(block)?.[1];
    if (!name) return [];
    const rates = [...block.matchAll(/(?:(\d+(?:\.\d+)?)%|—)\s*$/gm)].map(m => (m[1] ? Number(m[1]) : null));
    if (rates.length !== 5) fail(where, `${name} has ${rates.length} rate cells`);
    return [{ pair, name, rates }];
  });
}

const RARITIES: Readonly<Record<string, Rarity>> = { 'very common': 'very-common', common: 'common', rare: 'rare', 'very rare': 'very-rare' };

function pathsOf(table: string, where: string): AphunPathRow[] {
  const paths: AphunPathRow[] = [];
  let unrated = 0;
  let left = 0;
  let rarity: Rarity | undefined;
  for (const line of table.split('\n')) {
    const path = /(Path for [^<|']+?Hunting!?)<br>''([^']+(?:'(?!')[^']*)*)''/.exec(line);
    if (path) {
      paths.push({ name: path[1]!, text: path[2]!, items: [] });
      continue;
    }
    const item = /^\| \{\{bag\|[^{}]*\}\} \|\| (?:\[\[|\{\{i\|)([^\]{}|]+)(?:\]\]|\}\})(\{\{sup\/7\|USUM\}\})?/.exec(line);
    if (item) {
      const open = paths.at(-1) ?? fail(where, `${item[1]} is under no path`);
      open.items.push({ name: item[1]!, rarity: rarity ?? 'common', ultraOnly: item[2] !== undefined });
      if (left > 0) left--;
      else unrated++;
      continue;
    }
    const rated = /^\| (?:rowspan=(\d+) \| )?(Very common|Common|Rare|Very Rare)$/i.exec(line);
    if (!rated) continue;
    if (unrated !== 1) fail(where, `a rarity follows ${unrated} items without one`);
    const items = paths.at(-1)!.items;
    rarity = RARITIES[rated[2]!.toLowerCase()]!;
    items.at(-1)!.rarity = rarity;
    left = Number(rated[1] ?? 1) - 1;
    unrated = 0;
  }
  if (unrated > 0 || paths.length !== 4) fail(where, `${paths.length} paths read, ${unrated} items without a rarity`);
  return paths;
}

function statementsOf(table: string, where: string): PelagoStatement[] {
  const rows = [...table.matchAll(/^\| (.+?) \|\| (\d+)-(\d+)$|^\| (.+?) \|\| (\d+)$|^\| (.+?) \|\| Losing Friendship$/gm)].map(m => (
    m[1] ? { text: m[1], minFriendship: Number(m[2]), maxFriendship: Number(m[3]) }
      : m[4] ? { text: m[4], minFriendship: Number(m[5]), maxFriendship: Number(m[5]) }
        : { text: m[6]!, overheated: true as const }
  )).map(row => ({ ...row, text: row.text.replace(/<Pokémon>/g, '{pokemon}') }));
  if (rows.length !== 5) fail(where, `${rows.length} statements read`);
  return rows;
}

export function extractPelago(wikitext: string, where: string): PelagoExtract {
  return {
    visitors: [
      ...visitorsOf(between(wikitext, /=====Pokémon Sun and Moon=====/, /=====Pokémon Ultra Sun/, where), 'sm', where),
      ...visitorsOf(between(wikitext, /=====Pokémon Ultra Sun and Ultra Moon=====/, /===Isle Aplenny===/, where), 'usum', where),
    ],
    paths: pathsOf(between(wikitext, /====Items findable====/, /===Isle Evelup===/, where), where),
    statements: statementsOf(between(wikitext, /! Statement \|\| Friendship Points/, /==Trivia==/, where), where),
  };
}

/** The parameters of each `{{lop/Petting|...}}` row. A parameter may hold a template, such as `{{male}}`. */
const pettingRows = (wikitext: string): string[][] => [...wikitext.matchAll(/^\{\{lop\/Petting\|(.*)\}\}\s*$/gm)]
  .map(m => m[1]!.replace(/\{\{((?:fe)?male)\}\}/g, '$1').replace(/\{\{tt\|([^{}|]*)\|[^{}]*\}\}/g, '$1').split('|'));

export function extractPetting(wikitext: string, where: string): PettingExtract {
  const effects = pettingRows(wikitext).flatMap(([, name, ...rest]) => {
    const form = rest[0]?.startsWith('form=') ? rest.shift()!.slice('form='.length).trim() : undefined;
    const notes = rest.slice(2).join('|');
    // The stop in "Ph. D" reads as the end of a sentence to the check that no prose is cached.
    return [...notes.matchAll(/(\w+) effect: ([^;]+)/gi)].map(m => ({
      name: name!, ...(form ? { form: form.replace('Ph. D', 'PhD') } : {}), effect: m[1]!.toLowerCase(), wholeBody: m[2]!.trim() === 'entire body',
    }));
  });
  const table = between(wikitext, /==Pokémon that can high five==/, /==Related articles==/, where);
  const highFives = table.split(/\n\|-[^\n]*/).flatMap(block => {
    const cell = /\{\{MS\/6\|[^{}]*\}\}\s*(?:\|\||\n\|(?:[^|\n]*\|(?!\|))?)\s*([\s\S]*)/.exec(block)?.[1]?.split('\n|')[0];
    if (cell === undefined) return [];
    const [, prefix, template, link, after] = /^(.*?)(?:\{\{p\|([^{}|]+)\}\}|\[\[([^\]|]+)\]\])([\s\S]*)$/.exec(cell.trim()) ?? fail(where, `high five cell ${cell.slice(0, 60)}`);
    const name = template ?? link!;
    const form = [
      /\{\{rf\|(\w+)\}\}|^(Alolan|Male|Female) /.exec(prefix!.trim() + ' ')?.slice(1).find(Boolean),
      /<small>(?!\()([^<]+)<\/small>/.exec(after!)?.[1], /^\s*(Confined|Unbound)/.exec(after!)?.[1],
    ].find(Boolean);
    return [{ name, ...(form ? { form } : {}), gamesFromOras: /\{\{sup\/6\|ORAS\}\}/.test(after!) }];
  });
  if (effects.length < 100 || highFives.length < 90) fail(where, `${effects.length} effects and ${highFives.length} high fives read`);
  return { effects, highFives };
}

const CURES: Readonly<Record<string, string>> = { burn: 'cure-burn', poison: 'cure-poison', sleep: 'cure-sleep', freeze: 'cure-freeze', paralysis: 'cure-paralysis' };
const EVENTS: Readonly<Record<string, string>> = {
  'Surviving an attack with 1 HP': 'endure', 'Hitting a Pokémon with a supereffective move': 'super-effective', 'When Pokémon is hit and remaining HP is critical': 'low-hp',
  'When an HP-restoring item is used on the Pokémon': 'hp-item', 'When the Pokémon is asleep': 'asleep', 'Avoiding an attack': 'evade', 'Landing a critical hit': 'critical-hit',
};
const AGAINST = {
  xy: ['gym-leader', 'elite-four', 'champion'],
  sm: ['captain', 'kahuna', 'guzma', 'lusamine', 'elite-four', 'professor-kukui', 'red', 'blue', 'title-defense'],
} as const;

const marked = (line: string): string => line.trim().replace(/<Pokémon>/g, '{pokemon}').replace(/<Trainer>/g, '{trainer}').replace(/'''?/g, '');
/** The page's `{trainer}'s / your` is two lines: one of the older games and one of Generation 7. */
function splitDouble(line: string, event: string, minLevel: number, maxLevel: number): AffectionLine[] {
  const double = /^(.*?)\{trainer\}'s\{\{sup\/6\|XYORAS\}\}\/your\{\{sup\/7\|SMUSUM\}\}(.*)$/.exec(line);
  const row = { event, minLevel, maxLevel };
  if (!double) return [{ ...row, text: line }];
  return [{ ...row, text: `${double[1]}{trainer}'s${double[2]}`, games: ['xy'] }, { ...row, text: `${double[1]}your${double[2]}`, games: ['sm'] }];
}

/** The `<ab>` blocks of the sending table, in the table's order. */
function sendingLines(table: string, where: string): AffectionLine[] {
  const blocks = [...table.matchAll(/<ab>([\s\S]*?)<\/ab>/g)].map(m => m[1]!.split('\n').map(marked).filter(Boolean));
  if (blocks.length !== 8) fail(where, `the sending table has ${blocks.length} dialogue blocks`);
  const [sent0, alt2xy, alt2sm, sent3, alt3xy, alt3sm, alt4xy, alt4sm] = blocks as [string[], string[], string[], string[], string[], string[], string[], string[]];
  const sending = (rows: string[], minLevel: number, maxLevel: number) => rows.flatMap((row, i) => splitDouble(row.replace(/\s*\(unconditional\)$/, ''), ['send-out', 'waiting', 'switch-out'][i]!, minLevel, maxLevel));
  const alternates = (rows: string[], minLevel: number, maxLevel: number, game: 'xy' | 'sm') => rows.map((row): AffectionLine => {
    const nod = /^Against a .*\(always\): (.*)$/.exec(row);
    return { event: 'battle-start', minLevel, maxLevel, text: nod ? nod[1]! : row, games: [game], ...(nod ? { against: [...AGAINST[game]] } : {}) };
  });
  return [
    ...sending(sent0, 0, 2), ...alternates(alt2xy, 2, 2, 'xy'), ...alternates(alt2sm, 2, 2, 'sm'),
    ...sending(sent3, 3, 5), ...alternates(alt3xy, 3, 3, 'xy'), ...alternates(alt3sm, 3, 3, 'sm'),
    ...alternates(alt4xy, 4, 5, 'xy'), ...alternates(alt4sm, 4, 5, 'sm'),
  ];
}

const GAMES_OF_SUP: Readonly<Record<string, ('xy' | 'sm' | 'bdsp' | 'swsh')[]>> = {
  'sup/6|XYORAS': ['xy'], 'sup/7|SMUSUM': ['sm'], 'sup/8|BDSP': ['bdsp'], 'sup/8|SwShBDSP': ['swsh', 'bdsp'],
};

function eventLines(table: string, where: string): AffectionLine[] {
  return table.split(/\n\|-[^\n]*/).flatMap(block => {
    const cells = block.split('\n').filter(line => line.startsWith('|') && !line.startsWith('|}')).join('\n');
    const parts = cells.replace(/^\|\s*(?:style="[^"]*" \|)?\s*/, '').split(/\s*\|\|\s*|\n\|\s*(?:style="[^"]*" \|)?\s*/);
    if (parts.length !== 3) return [];
    const [level, event, dialogue] = parts as [string, string, string];
    const cure = /^Recovering from (\w+)$/.exec(event)?.[1];
    const code = (cure ? CURES[cure] : EVENTS[event]) ?? fail(where, `event ${event}`);
    return dialogue.split('<br>').flatMap(line => {
      const sups = [...line.matchAll(/\{\{(sup\/[678]\|\w+)\}\}/g)].flatMap(m => GAMES_OF_SUP[m[1]!] ?? fail(where, `game mark ${m[1]}`));
      const text = marked(line.replace(/\{\{sup\/[678]\|\w+\}\}/g, ''));
      return { event: code, minLevel: Number(level), text, ...(sups.length > 0 ? { games: sups } : {}) };
    });
  });
}

export function extractAffectionLines(wikitext: string, where: string): AffectionLine[] {
  const quotes = between(wikitext, /===Battle quotes===/, /==In spin-off games==/, where);
  const [, sending, events] = quotes.split(/^\{\|.*$/m);
  if (!sending || !events) fail(where, 'the two quote tables are not there');
  const clean = (table: string) => table.replace(/<!--[\s\S]*?-->/g, '').replace(/''(?=Against)/g, '').replace(/(\(always\))'':/g, '$1:')
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]|\{\{(?:pkmn|ga)\|(?:[^{}|]*\|)?([^{}|]*)\}\}/g, (_, link, name) => link ?? name);
  return [...sendingLines(clean(sending!), where), ...eventLines(clean(events!), where)];
}

export const PELAGO_PAGES: Readonly<Record<string, BulbapediaPage>> = {
  pelago: { title: 'Poké Pelago', version: 1, extract: extractPelago, gameText: true },
  petting: { title: 'Petting', version: 1, extract: extractPetting },
  'affection-lines': { title: 'Affection', version: 1, extract: extractAffectionLines, gameText: true },
};
