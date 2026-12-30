import pages from '../../tables/entity-pages.json';
import type { Generation, VersionGroupId } from '../../src/records';
import type { BulbapediaPage, BulbapediaRevision } from './bulbapediaSource';
import { groupsOf, templates, type DescriptionKind } from './bulbapediaText';

/** A name the games used from one generation to another, both included. */
export interface OldName {
  name: string;
  from: Generation;
  to: Generation;
}

/** The bag pocket one generation's row gives, for the version groups it names or, with none, for the generation. */
export interface PocketRow {
  generation: Generation;
  groups?: VersionGroupId[];
  pocket: string;
}

export interface EntityExtract {
  /** The record id. */
  id: string;
  revision: number;
  oldNames: OldName[];
  pockets: PocketRow[];
}

const ROMAN: Readonly<Record<string, Generation>> = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9 };
/** The first generation of each game a name sentence dates a spelling by. */
const GAME_GENERATION: Readonly<Record<string, Generation>> = {
  'X and Y': 6, 'Omega Ruby and Alpha Sapphire': 6, 'Sword and Shield': 8, 'Brilliant Diamond and Shining Pearl': 8, 'Scarlet and Violet': 9,
};

/** Bulbapedia's pocket names as PokeAPI's pocket slugs. A pocket PokeAPI has none of keeps its own name as a slug. */
const POCKETS: Readonly<Record<string, string>> = {
  Items: 'misc', 'Other Items': 'misc', Medicine: 'medicine', Medicines: 'medicine', 'Poké Balls': 'pokeballs', Berries: 'berries', 'Berry Pouch': 'berries',
  TMs: 'machines', 'TMs and HMs': 'machines', 'TM Case': 'machines', Mail: 'mail', 'Battle Items': 'battle', 'Key items': 'key', 'Key Items': 'key',
  Treasures: 'treasures', Ingredients: 'ingredients', 'Mega Stones': 'mega-stones', 'Z-Crystals': 'z-crystals', 'Candy Jar': 'candy-jar',
  'Catching Pocket': 'catching', 'Rotom Powers': 'rotom-powers', 'Picnic Items': 'picnic', 'TM Materials': 'tm-materials',
};

const fail = (where: string, why: string): never => { throw new Error(`Bulbapedia ${where}: ${why}`); };

const NUMERAL = '(?:Generations? )?([IVX]+)';
const NAMED = /(?:spelled|formatted|named|known|called|referred to)(?: as)?(?: the)? '''([^']+)'''(?: as an item)?|and (?:as )?'''([^']+)'''/g;
const SPAN = new RegExp([
  `^ (?:prior to|until) (?:Pokémon )?(?:Generation ([IVX]+)|(${Object.keys(GAME_GENERATION).join('|')}))`,
  `^ from ${NUMERAL} to ${NUMERAL}`,
  `^ in (?:the )?${NUMERAL}(?: and (?:Generations? )?([IVX]+))?`,
].join('|'));

/**
 * The older names the first sentence of an entity page gives: a bold name followed by the generations or the game that date it.
 * A spelling dated by something else, such as a spin-off series, is not read.
 */
export function extractOldNames(wikitext: string): OldName[] {
  const lead = /^(?:(?:The|A|An) )?'''.*$/m.exec(wikitext)?.[0].split(/ (?:is|are) /)[0];
  if (lead === undefined) return [];
  const text = lead
    .replace(/<\/?sc>/g, '')
    .replace(/\{\{(?:gen|g)\|([^{}|]*)\}\}/g, '$1')
    .replace(/\[\[(?:[^\[\]|]*\|)?([^\[\]|]*)\]\]/g, '$1');
  const out: OldName[] = [];
  for (const match of text.matchAll(NAMED)) {
    const span = SPAN.exec(text.slice(match.index + match[0].length));
    if (!span) continue;
    const [, before, game, first, last, only, and] = span;
    const range: [Generation | undefined, Generation | undefined] = before !== undefined || game !== undefined
      ? [1, ((before !== undefined ? ROMAN[before]! : GAME_GENERATION[game!]!) - 1) as Generation]
      : first !== undefined ? [ROMAN[first], ROMAN[last!]] : [ROMAN[only!], ROMAN[and ?? only!]];
    const [from, to] = range;
    if (from !== undefined && to !== undefined) out.push({ name: (match[1] ?? match[2])!, from, to });
  }
  return out;
}

/** The bag rows of an item page's infobox. A row of one side game is left out. */
export function extractPocketRows(wikitext: string, where: string): PocketRow[] {
  return templates(wikitext, /\{\{ItemInfobox\/BagRow(?:Bottom)?\|/g).flatMap((args): PocketRow[] => {
    const named = new Map(args.filter(a => a.includes('=') && !a.startsWith('{{')).map(a => [a.slice(0, a.indexOf('=')).trim(), a.slice(a.indexOf('=') + 1)]));
    const [numeral, label] = args.filter(a => !/^[a-z]+=/.test(a)).map(a => a.replace(/<!--[\s\S]*?-->/g, '').trim());
    const game = named.get('game')?.trim();
    const generation = ROMAN[numeral ?? ''];
    if (generation === undefined || !label || label === 'None' || (game !== undefined && game !== 'SV')) return [];
    const pocket = POCKETS[label] ?? fail(where, `no pocket for ${JSON.stringify(label)}`);
    const codes = [...(named.get('group') ?? '').matchAll(/\{\{gameabbrev(?:ss|\d)\|([^{}|]+)\}\}/g)].map(m => m[1]!);
    return [codes.length > 0 ? { generation, groups: groupsOf(codes, where), pocket } : { generation, pocket }];
  });
}

type PageTable = Readonly<Record<DescriptionKind, Readonly<Record<string, string>>>>;
const TABLE = pages as PageTable;

export const entityPageId = (kind: DescriptionKind) => `entity-${kind}`;

function entityPage(kind: DescriptionKind): BulbapediaPage {
  const table = TABLE[kind];
  return {
    title: entityPageId(kind),
    version: 1,
    gameText: true,
    titles: [...new Set(Object.values(table))].sort(),
    extract: () => [],
    extractMembers: (revisions: readonly (BulbapediaRevision & { title: string })[]): EntityExtract[] => Object.entries(table).map(([id, title]) => {
      const { revision, wikitext } = revisions.find(r => r.title === title)!;
      return { id, revision, oldNames: extractOldNames(wikitext), pockets: kind === 'item' ? extractPocketRows(wikitext, id) : [] };
    }),
  };
}

export const ENTITY_PAGES: Readonly<Record<string, BulbapediaPage>> = Object.fromEntries(
  (['move', 'ability', 'item'] as const).map(kind => [entityPageId(kind), entityPage(kind)]),
);
