import pages from '../../tables/description-pages.json';
import type { Generation, VersionGroupId } from '../../src/records';
import type { BulbapediaPage, BulbapediaRevision } from './bulbapediaSource';

export type DescriptionKind = 'move' | 'ability' | 'item';

/** One description as a page gives it: for one version group (moves, items), or for a whole generation (abilities). */
export interface DescriptionRow {
  group?: VersionGroupId;
  generation?: Generation;
  text: string;
}

export interface DescriptionExtract {
  /** The record id. */
  id: string;
  revision: number;
  rows: DescriptionRow[];
}

/** The game codes of a `gameabbrev` template and the version groups each names. Codes of games pkdex does not model give none. */
const GAMES: Readonly<Record<string, readonly VersionGroupId[]>> = {
  Stad: [], Stad2: [], PBR: [], Conq: [], Rumble: [], RanS: [], RanGS: [],
  GSC: ['gold-silver', 'crystal'], GS: ['gold-silver'], C: ['crystal'],
  RSE: ['ruby-sapphire', 'emerald'], RS: ['ruby-sapphire'], E: ['emerald'], FRLG: ['firered-leafgreen'],
  Colo: ['colosseum'], XD: ['xd'],
  DPPtHGSS: ['diamond-pearl', 'platinum', 'heartgold-soulsilver'], DPPt: ['diamond-pearl', 'platinum'], DP: ['diamond-pearl'], Pt: ['platinum'], HGSS: ['heartgold-soulsilver'],
  BWB2W2: ['black-white', 'black-2-white-2'], BW: ['black-white'], B2W2: ['black-2-white-2'],
  XYORAS: ['x-y', 'omega-ruby-alpha-sapphire'], XY: ['x-y'], ORAS: ['omega-ruby-alpha-sapphire'],
  SMUSUMPE: ['sun-moon', 'ultra-sun-ultra-moon', 'lets-go-pikachu-lets-go-eevee'], SMUSUM: ['sun-moon', 'ultra-sun-ultra-moon'],
  SM: ['sun-moon'], USUM: ['ultra-sun-ultra-moon'], PE: ['lets-go-pikachu-lets-go-eevee'],
  SwShBDSPLA: ['sword-shield', 'brilliant-diamond-shining-pearl', 'legends-arceus'], SwShBDSP: ['sword-shield', 'brilliant-diamond-shining-pearl'],
  SwSh: ['sword-shield'], BDSP: ['brilliant-diamond-shining-pearl'], LA: ['legends-arceus'],
  SVZA: ['scarlet-violet', 'legends-za'], SV: ['scarlet-violet'], ZA: ['legends-za'],
  Champ: ['champions'], Champions: ['champions'],
};

const GENERATIONS: Readonly<Record<string, Generation>> = { III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9 };

const fail = (where: string, why: string): never => { throw new Error(`Bulbapedia ${where}: ${why}`); };

/** The arguments of each call of the template `name`, split at the `|`s that belong to it. */
function templates(wikitext: string, name: RegExp): string[][] {
  const out: string[][] = [];
  for (const start of wikitext.matchAll(name)) {
    const args: string[] = [];
    let current = '';
    let depth = 0;
    for (let i = start.index + start[0].length; i < wikitext.length; i++) {
      const pair = wikitext.slice(i, i + 2);
      if (depth === 0 && pair === '}}') break;
      if (pair === '{{' || pair === '[[' || pair === '}}' || pair === ']]') {
        depth += pair === '{{' || pair === '[[' ? 1 : -1;
        current += pair;
        i++;
      } else if (depth === 0 && wikitext[i] === '|') {
        args.push(current);
        current = '';
      } else current += wikitext[i];
    }
    args.push(current);
    out.push(args);
  }
  return out;
}

/** The wiki markup of one description as the plain text the game shows. A template it does not know is an error. */
function plain(cell: string, where: string): string {
  let text = cell.replace(/<!--[\s\S]*?-->/g, '').replace(/\{\{tt\|\*\|[^{}]*\}\}/g, '');
  // A cell can hold the move's text and then its TM's, or a battle text and then a contest text: the first is the description.
  if (/<small>\s*\(/.test(text) || /\{\{tt\|\*\|/.test(cell)) text = text.split(/<br\s*\/?>/)[0]!;
  text = text
    .replace(/<small>\s*\([\s\S]*?<\/small>/g, '')
    .replace(/<br\s*\/?>/g, ' ')
    .replace(/<\/?(?:sc|small|nowiki|span)[^<>]*>/g, '')
    .replace(/\{\{ScPkmn\}\}/g, 'Pokémon')
    .replace(/\{\{PDollar\}\}/g, '$')
    .replace(/\{\{sc\|([^{}|]*)\}\}/g, '$1')
    .replace(/\{\{(?:m|a|t|i|type|stat|status|DL|color2?|tt)\|(?:[^{}]*\|)?([^{}|]*)\}\}/g, '$1')
    .replace(/\[\[(?:[^\[\]|]*\|)?([^\[\]|]*)\]\]/g, '$1')
    .replace(/'{2,}/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (/[{}<>\[\]]/.test(text)) fail(where, `unread markup in ${JSON.stringify(text)}`);
  return text;
}

/** The descriptions of a move or item page: its `movedescentry` rows. Spin-off rows name their game with `gameabbrevmd` and are left out. */
export function extractEntryRows(wikitext: string, where: string): DescriptionRow[] {
  return templates(wikitext, /\{\{movedescentry\|/g).flatMap(([codes, ...cell]) => {
    const groups = [...codes!.matchAll(/\{\{gameabbrev(?:ss|\d)\|([^{}|]+)\}\}/g)].flatMap(([, code]) => GAMES[code!] ?? fail(where, `no version group for the game code ${code}`));
    if (groups.length === 0) return [];
    const text = plain(cell.join('|'), where);
    return groups.map(group => ({ group, text }));
  });
}

/** The descriptions of an ability page: one per generation in its infobox, and Champions' own. `form` picks the line of one of an ability's variants. */
export function extractAbilityRows(wikitext: string, where: string, form?: string): DescriptionRow[] {
  const pick = (cell: string): string => {
    if (form === undefined) return plain(cell, where);
    const line = cell.split(/<br\s*\/?>/).find(part => part.includes(form)) ?? fail(where, `no line for ${form}`);
    return plain(line.replace(/\(?'*\{*[^()<>]*Mask[^()<>]*\)?/g, ''), where);
  };
  const champions = templates(wikitext, /\{\{AbilityInfobox\/desc\/Champions\|/g).map(args => ({ group: 'champions', text: pick(args.join('|')) }));
  const generations = templates(wikitext, /\{\{AbilityInfobox\/desc\|/g).map(([numeral, ...cell]) => ({
    generation: GENERATIONS[numeral!.trim()] ?? fail(where, `no generation ${numeral}`),
    text: pick(cell.join('|')),
  }));
  return [...champions, ...generations];
}

/** An entry of `tables/description-pages.json`: a page title, or a title and the variant of a shared ability page. */
type PageRef = string | { title: string; form: string };

export const DESCRIPTION_PAGES_TABLE = pages as unknown as Readonly<Record<DescriptionKind, Readonly<Record<string, PageRef>>>>;

export const titleOf = (ref: PageRef): string => (typeof ref === 'string' ? ref : ref.title);

export const descriptionPageId = (kind: DescriptionKind) => `description-${kind}`;

/**
 * The description pages of one kind, read as one entry. Their extract is the games' own text, which ADR 0008 ships, so it is not held to the "numbers and join keys" rule.
 * Only the description templates are read, never the wiki's own writing.
 */
function descriptionPage(kind: DescriptionKind): BulbapediaPage {
  const table = DESCRIPTION_PAGES_TABLE[kind];
  const titles = [...new Set(Object.values(table).map(titleOf))].sort();
  return {
    title: descriptionPageId(kind),
    version: 1,
    gameText: true,
    titles,
    extract: () => [],
    extractMembers: (revisions: readonly (BulbapediaRevision & { title: string })[]): DescriptionExtract[] => Object.entries(table).map(([id, ref]) => {
      const { title, revision, wikitext } = revisions.find(r => r.title === titleOf(ref))!;
      const rows = kind === 'ability' ? extractAbilityRows(wikitext, id, typeof ref === 'string' ? undefined : ref.form) : extractEntryRows(wikitext, id);
      if (rows.length === 0) fail(id, `${title} holds no description`);
      return { id, revision, rows };
    }),
  };
}

export const DESCRIPTION_PAGES: Readonly<Record<string, BulbapediaPage>> = Object.fromEntries(
  (['move', 'ability', 'item'] as const).map(kind => [descriptionPageId(kind), descriptionPage(kind)]),
);
