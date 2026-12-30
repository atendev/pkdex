import { toId } from '../ids/toId';
import type { BulbapediaPage } from './bulbapediaSource';

/** The eighteen Grand Underground biome caves, which have no PokeAPI area: their species ship as `WildZone` rows. */
export const BDSP_CAVE_TITLES: readonly string[] = [
  'Spacious Cave', 'Grassland Cave', 'Sunlit Cavern', 'Still-Water Cavern', 'Riverbank Cave', 'Big Bluff Cavern', 'Bogsunk Cavern', 'Typhlo Cavern', 'Glacial Cavern', 'Stargleam Cavern',
  'Dazzling Cave', 'Fountainspring Cave', 'Icy Cave', 'Sandsear Cave', 'Rocky Cave', 'Volcanic Cave', 'Whiteout Cave', 'Swampy Cave',
];

/**
 * The Bulbapedia pages that hold a Brilliant Diamond and Shining Pearl wild table: the 88 pages that use `Template:Catch/entrybdsp` (the Sinnoh routes, cities, caves, lakes, the Great
 * Marsh, Solaceon Ruins, the Honey Tree and the eighteen Grand Underground biome caves). Ticket 127 read the list from one `list=embeddedin` call.
 */
export const BDSP_PAGE_TITLES: readonly string[] = [
  'Twinleaf Town', 'Canalave City', 'Oreburgh City', 'Floaroma Town', 'Eterna City', 'Snowpoint City', 'Celestic Town', 'Hearthome City', 'Pastoria City', 'Sunyshore City',
  'Sinnoh Route 201', 'Sinnoh Route 202', 'Sinnoh Route 203', 'Sinnoh Route 204', 'Sinnoh Route 205', 'Sinnoh Route 206', 'Sinnoh Route 207', 'Sinnoh Route 208', 'Sinnoh Route 209',
  'Sinnoh Route 210', 'Sinnoh Route 211', 'Sinnoh Route 212', 'Sinnoh Route 213', 'Sinnoh Route 214', 'Sinnoh Route 215', 'Sinnoh Route 216', 'Sinnoh Route 217', 'Sinnoh Route 218',
  'Sinnoh Route 219', 'Sinnoh Route 220', 'Sinnoh Route 221', 'Sinnoh Route 222', 'Sinnoh Route 223', 'Sinnoh Route 224', 'Sinnoh Route 225', 'Sinnoh Route 226', 'Sinnoh Route 227',
  'Sinnoh Route 228', 'Sinnoh Route 229', 'Sinnoh Route 230',
  'Lake Verity', 'Lake Valor', 'Lake Acuity', 'Pokémon League (Sinnoh)', 'Turnback Cave', 'Stark Mountain', 'Old Chateau', 'Mount Coronet', 'Victory Road (Sinnoh)', 'Iron Island',
  'Eterna Forest', 'Snowpoint Temple', 'Great Marsh', 'Solaceon Ruins', 'Honey Tree', 'Oreburgh Mine', 'Valley Windworks', 'Fuego Ironworks', 'Wayward Cave', 'Acuity Lakefront',
  'Valor Lakefront', 'Sendoff Spring', 'Oreburgh Gate', 'Ravaged Path', 'Resort Area', 'Maniac Tunnel', 'Lost Tower', 'Trophy Garden', 'Oreburgh Mining Museum', 'Eterna Condominiums',
  ...BDSP_CAVE_TITLES,
];

/** The id of a page's entry in `BULBAPEDIA_PAGES` and in the build's extracts. */
export const bdspPageId = (title: string): string => `bdsp-${toId(title)}`;

/** One `Catch/entrybdsp` row: a species, the versions it is in (a cell that is not `yes` is `no`: one cell of the Glacial Cavern page reads `np`), how it is met, its level cell and its rate cells. */
export interface BdspRow {
  /** The headings under "Generation VIII", outermost first, joined with " > ". Empty when the page has no heading under it. */
  section: string;
  /** The national number. */
  dex: number;
  /** The form: the letters after the number in the number cell (Unown's letters, a Shellos sea) or the `form` argument. Empty for a row with neither. */
  form: string;
  versions: 'both' | 'bd' | 'sp';
  method: string;
  /** The lowest and highest number of the level cell, which is a range ("2-3") or a list ("22, 24, 26"). Both are 0 when the cell has none. */
  min: number;
  max: number;
  /** Whether the level cell is a list of separate levels. */
  list: boolean;
  /** The rate cells in percent: one for every time of day, or morning, day and night. Empty when the cell is no whole percent. */
  rates: number[];
  /** The rate cell as written when it is no whole percent ("3/32", "2.5%", "One"). */
  other: string;
  /** The ID of the last `{{catch/div}}` label above the row in its section ("Pre–National Pokédex only"), left out when there is none. Only the pages the build reads labels from keep it. */
  div?: string;
}

export interface BdspExtract {
  rows: BdspRow[];
  /** The level table of a Grand Underground page, by badges earned (0 is after the Elite Four). */
  levels?: [badges: number, min: number, max: number][];
}

/** The level table of a cave page. */
export function extractCaveLevels(wikitext: string): NonNullable<BdspExtract['levels']> {
  return [...wikitext.matchAll(/^\|[^\n]*?(?:(\d) Badges?|\[\[Elite Four\]\] defeated)\s*(?:\|\||\n\|)\s*(?:style="[^"]*"\s*\|)?\s*(\d+)\s*[-–]\s*(\d+)/gm)]
    .map(m => [Number(m[1] ?? 0), Number(m[2]), Number(m[3])]);
}

const fail = (where: string, why: string): never => { throw new Error(`Bulbapedia ${where}: ${why}`); };

/** Splits template arguments at the pipes outside nested `{{ }}` and `[[ ]]`. */
function splitArguments(body: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < body.length; i++) {
    const two = body.slice(i, i + 2);
    if (two === '{{' || two === '[[') { depth++; i++; }
    else if (two === '}}' || two === ']]') { depth--; i++; }
    else if (body[i] === '|' && depth === 0) { out.push(body.slice(from, i)); from = i + 1; }
  }
  out.push(body.slice(from));
  return out;
}

const DIVISION = /^\{\{\s*catch\/div\s*\|[^|]*\|([^|}]*)/i;
const ENTRY = /^\{\{\s*catch\/entrybdsp\s*\|(.*)\}\}\s*$/i;
const HEADING = /^(={2,6})\s*(.*?)\s*\1\s*$/;
const GENERATION = 'Generation VIII';
/** The heading the Grand Underground pages put their table under, as they have no "Generation VIII" heading. */
const POKEMON = 'Pokémon';
/** A heading that only names the two games, which the table's pages put between "Generation VIII" and the area headings. */
const GAME_HEADING = /^(Pokémon )?Brilliant Diamond and Shining Pearl$/;
const unlink = (text: string): string => text.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1');

/**
 * The Brilliant Diamond and Shining Pearl rows of a page: every `{{Catch/entrybdsp|number|name|BD|SP|method|levels|rates ...}}` line under the page's "Generation VIII" heading (a Grand
 * Underground page has none and its rows sit under its "Pokémon" heading), with the headings below it as the row's section. A parenthesis in a heading, and a heading that only names the two games, is left out of the section. The cells are `yes` or `no` for each game, then the level cell, then either three rates (morning, day, night) or `all=` one rate. The `type1`, `type2` and
 * `tradenum` arguments are left out and the species name is not kept: the number joins the row to a species.
 */
export function extractBdsp(wikitext: string, where: string): BdspExtract {
  const rows: BdspRow[] = [];
  const stack: { level: number; text: string }[] = [];
  let division = '';
  let generation: number | undefined;
  const root = wikitext.split('\n').some(line => HEADING.exec(line)?.[2] === GENERATION) ? GENERATION : POKEMON;
  for (const line of wikitext.split('\n')) {
    const heading = HEADING.exec(line);
    if (heading) {
      const level = heading[1]!.length;
      const text = unlink(heading[2]!).replace(/\s*\([^)]*\)/g, '').trim();
      if (generation !== undefined && level <= generation) generation = undefined;
      if (text === root) generation = level;
      while (stack.length > 0 && stack[stack.length - 1]!.level >= level) stack.pop();
      stack.push({ level, text });
      division = '';
      continue;
    }
    const divider = DIVISION.exec(line.replace(/\{\{\s*color2\s*\|[^|}]*\|([^|}]*)\}\}/gi, '$1').replace(/\{\{\s*(?:TM\|\d+|badge)\|([^|}]*)\}\}/gi, '$1').replace(/\{\{\s*pcolor\s*\|([^|}]*)\|[^}]*\}\}/gi, '$1'));
    if (divider) { division = toId(unlink(divider[1]!).replace(/^Added after obtaining (?:the )?/i, '')); continue; }
    const entry = ENTRY.exec(line);
    if (!entry) continue;
    if (generation === undefined) fail(where, `a Brilliant Diamond and Shining Pearl row is outside a "${root}" section: ${line.slice(0, 60)}`);
    const args = splitArguments(unlink(entry[1]!));
    const positional = args.filter(a => !/^\s*[a-z0-9]+\s*=/i.test(a));
    const named = new Map(args.filter(a => /^\s*[a-z0-9]+\s*=/i.test(a)).map(a => [a.slice(0, a.indexOf('=')).trim().toLowerCase(), a.slice(a.indexOf('=') + 1).trim()] as const));
    const [dexCell, , bd, sp, method, levels, ...timed] = positional.map(a => a.trim());
    const dex = /^(\d{1,4})([A-Z]*)$/.exec(dexCell ?? '');
    if (!dex) return fail(where, `a row has the number cell ${JSON.stringify(dexCell)}`);
    if (method === undefined || method === '' || levels === undefined) fail(where, `${dexCell} has no method or level cell`);
    if (bd !== 'yes' && sp !== 'yes') fail(where, `${dexCell} is in neither game`);
    const numbers = [...levels!.matchAll(/\d+/g)].map(m => Number(m[0]));
    const all = named.get('all');
    const cells = all !== undefined ? [all] : timed;
    if (cells.length !== 1 && cells.length !== 3) fail(where, `${dexCell} has ${cells.length} rate cells`);
    const whole = cells.map(c => /^(\d{1,3})%$/.exec(c));
    const wholeRates = whole.every(m => m !== null) ? whole.map(m => Number(m![1])) : [];
    const form = (dex[2] || named.get('form')?.replace(/&nbsp;|\s+/g, ' ').trim()) ?? '';
    rows.push({
      section: stack.filter(h => h.level > generation! && !GAME_HEADING.test(h.text)).map(h => h.text).join(' > '),
      dex: Number(dex[1]),
      form,
      versions: bd === 'yes' && sp === 'yes' ? 'both' : bd === 'yes' ? 'bd' : 'sp',
      method: method!,
      min: numbers.length > 0 ? Math.min(...numbers) : 0,
      max: numbers.length > 0 ? Math.max(...numbers) : 0,
      list: /,/.test(levels!),
      rates: wholeRates,
      other: wholeRates.length > 0 ? '' : cells.join(' ').replace(/\{\{tt\|([^|}]*)[^}]*\}\}/gi, '$1'),
      ...(division === '' ? {} : { div: division }),
    });
  }
  if (rows.length === 0) fail(where, 'the page holds no Brilliant Diamond and Shining Pearl row');
  return { rows };
}

/** The pages whose `{{catch/div}}` labels the build reads (tickets 145, 146 and 147), at version 2: their labels are not in a version 1 extract. Other labels can be long enough to read as prose. */
const DIVISION_PAGES: ReadonlySet<string> = new Set(['Great Marsh', 'Honey Tree', 'Maniac Tunnel', 'Oreburgh Mine', 'Snowpoint Temple', 'Solaceon Ruins']);

/** The pages of the build, by id. */
export const BDSP_PAGES: Readonly<Record<string, BulbapediaPage>> = Object.fromEntries(
  BDSP_PAGE_TITLES.map(title => [bdspPageId(title), BDSP_CAVE_TITLES.includes(title)
    ? { title, version: 3, extract: (wikitext: string, where: string) => ({ ...extractBdsp(wikitext, where), levels: extractCaveLevels(wikitext) }) }
    : DIVISION_PAGES.has(title)
    ? { title, version: 2, extract: extractBdsp }
    : { title, version: 1, extract: (wikitext: string, where: string) => ({ rows: extractBdsp(wikitext, where).rows.map(({ div: _, ...row }) => row) }) },
  ] as const),
);
