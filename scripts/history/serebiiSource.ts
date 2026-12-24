import { toId } from '../ids/toId';
import { sortKeys, sourceAdapter, type Fetched } from '../pipeline/adapter';
import type { SourceCache } from '../pipeline/cache';
import { sha256 } from '../pipeline/hash';
import { readEffect, type ArceusReading } from './arceusEffects';
import type { SerebiiStyleRow } from './arceusStyles';
import { statChangesIn, statusesIn, type SerebiiEffectRow } from './arceusNumbers';

export const SEREBII_SITE = 'https://www.serebii.net';
/** The client name sent with every request. It names the tool and carries nothing about the project or its maintainers. */
export const SEREBII_USER_AGENT = 'pkdex-data-build';
/** The pause between two requests, in milliseconds. */
export const SEREBII_DELAY_MS = 3000;

/**
 * The pages the build reads, by id: the two Legends: Arceus move pages, the three wild held item lists (Brilliant Diamond and Shining Pearl, Scarlet and
 * Violet, Sword and Shield), the two zone lists (Legends: Z-A wild zones, Legends: Arceus mass outbreaks) and the three Pokémon Champions lists (usable moves, updated
 * attacks and the Pokémon index, ticket 117 and 118). The Arceus items, new items and items carried pages hold effect
 * text, locations and drop chances, none of which has a pkdex field, and the Z-A pages hold no PP or accuracy: they were read by hand once (ADR 0005,
 * 2026-12-10) and are not read by the build. The per-move pages of `ARCEUS_CRIT_MOVES` and the area pages of `PLACE_PAGES` are read as well, from their own lists.
 */
export const SEREBII_PAGES = {
  'arceus/attacks': '/legendsarceus/attacks.shtml',
  'arceus/movemastery': '/legendsarceus/movemastery.shtml',
  'bdsp/holditems': '/brilliantdiamondshiningpearl/holditems.shtml',
  'sv/wildholditems': '/scarletviolet/wildholditems.shtml',
  'swsh/holditems': '/swordshield/holditems.shtml',
  'za/wildzones': '/legendsz-a/wildzones.shtml',
  'arceus/massoutbreaks': '/legendsarceus/massoutbreaks.shtml',
  'champions/moves': '/pokemonchampions/moves.shtml',
  'champions/updatedattacks': '/pokemonchampions/updatedattacks.shtml',
  'champions/pokemon': '/pokemonchampions/pokemon.shtml',
} as const;
export type SerebiiPage = keyof typeof SEREBII_PAGES;

export const serebiiUrl = (page: SerebiiPage): string => `${SEREBII_SITE}${SEREBII_PAGES[page]}`;

/** A name as a join key: lower case, letters and digits only. The page's own link names are the keys, so no displayed name is kept. */
export const squash = (name: string): string => {
  try {
    return toId(name).replace(/-/g, '');
  } catch {
    return '';
  }
};

/** One row of the attacks page. `power` is 0 where the page gives none. `accuracy` is 101 where the move never misses, as the page writes it. */
export interface SerebiiArceusMove {
  key: string;
  type: string;
  category: 'physical' | 'special' | 'status';
  pp: number;
  power: number;
  accuracy: number;
}

/** The standard-style power and accuracy of the move mastery page, which holds them for the moves that deal damage or can miss. 0 is none. */
export interface SerebiiMastery {
  key: string;
  power: number;
  accuracy: number;
}

/**
 * The Sword and Shield pages of the Legends: Arceus moves whose crit ratio had no source (ticket 114): the page `/attackdex-swsh/<slug>.shtml` of each. A page holds two data
 * blocks, the move's Sword and Shield data and its "Legends: Arceus Data", each with a base critical hit rate. The slug is the page's own link name, which the Arceus attacks page
 * spells with a hyphen for some moves. Nine of the moves are not in Sword and Shield, whose page still holds the move's Arceus block.
 */
export const ARCEUS_CRIT_MOVES: readonly string[] = [
  'absorb', 'acidarmor', 'acidspray', 'aerialace', 'aircutter', 'airslash', 'ancientpower', 'aquajet', 'aquatail', 'astonish', 'aurasphere', 'baby-dolleyes', 'bite',
  'blizzard', 'bravebird', 'bubble', 'bugbuzz', 'bulkup', 'bulldoze', 'bulletpunch', 'calmmind', 'chargebeam', 'closecombat', 'confusion', 'crosspoison', 'crunch',
  'crushgrip', 'darkpulse', 'darkvoid', 'dazzlinggleam', 'double-edge', 'doublehit', 'dracometeor', 'dragonclaw', 'dragonpulse', 'drainingkiss', 'drainpunch',
  'earthpower', 'ember', 'energyball', 'extrasensory', 'fairywind', 'falseswipe', 'fireblast', 'firefang', 'firepunch', 'flamethrower', 'flamewheel', 'flareblitz',
  'flashcannon', 'focusenergy', 'gigaimpact', 'gust', 'headsmash', 'hex', 'hiddenpower', 'highhorsepower', 'hurricane', 'hydropump', 'hyperbeam', 'hypnosis', 'iceball',
  'icebeam', 'icefang', 'icepunch', 'iceshard', 'iciclecrash', 'icywind', 'irondefense', 'ironhead', 'irontail', 'judgment', 'leafage', 'leafblade', 'leafstorm',
  'leechlife', 'liquidation', 'machpunch', 'magicalleaf', 'magmastorm', 'megahorn', 'mimic', 'moonblast', 'mud-slap', 'mudbomb', 'mysticalfire', 'nastyplot',
  'nightslash', 'octazooka', 'ominouswind', 'outrage', 'overheat', 'petaldance', 'pinmissile', 'playrough', 'poisongas', 'poisonjab', 'poisonpowder', 'poisonsting',
  'powdersnow', 'powergem', 'psychic', 'psychocut', 'quickattack', 'recover', 'rest', 'roaroftime', 'rockslide', 'rocksmash', 'rollout', 'roost', 'seedflare',
  'self-destruct', 'shadowball', 'shadowclaw', 'shadowforce', 'shadowsneak', 'silverwind', 'slash', 'sleeppowder', 'sludgebomb', 'snarl', 'soft-boiled', 'spacialrend',
  'spark', 'spikes', 'splash', 'spore', 'stealthrock', 'steelbeam', 'stoneedge', 'struggle', 'strugglebug', 'stunspore', 'swift', 'swordsdance', 'tackle', 'teleport',
  'thunder', 'thunderbolt', 'thunderfang', 'thunderpunch', 'thundershock', 'thunderwave', 'triattack', 'twister', 'venoshock', 'volttackle', 'waterpulse', 'wildcharge',
  'woodhammer', 'x-scissor', 'zenheadbutt',
];
export const arceusCritPath = (slug: string): string => `/attackdex-swsh/${slug}.shtml`;

/** The Pokémon Champions species page of a slug the index lists (`/pokedex-champions/<slug>/`, with the trailing slash the site redirects to). */
export const championsSpeciesPath = (slug: string): string => `/pokedex-champions/${slug}/`;

/**
 * One Legends: Arceus move page: the type and category of its Arceus block (as the attacks page spells them), and the base critical hit rate of the Arceus block and of the
 * Sword and Shield block, each in percent as the page gives the standard style, or `null` where the page says None (a move that never crits, which every status move shows).
 */
export interface SerebiiArceusCrit {
  key: string;
  type: string;
  category: SerebiiArceusMove['category'];
  arceus: number | null;
  swsh: number | null;
}

/** One slot of a drop list: the item's join key and its chance in percent (1 to 100). */
export interface SerebiiDropItem {
  item: string;
  chance: number;
}

/**
 * A row of the Legends: Arceus items carried page (ticket 120): the species' national number from its icon, its join key, the suffix of the icon where it is a form, and the
 * slots of its two columns: the drops of a normal Pokémon and of an Alpha.
 */
export interface SerebiiDropRow {
  dex: number;
  key: string;
  tag?: string;
  normal: SerebiiDropItem[];
  alpha: SerebiiDropItem[];
}

/** One level tier of the page's table of items dropped after battle: the lowest level of the tier and its slots. */
export interface SerebiiDropTier {
  minLevel: number;
  items: SerebiiDropItem[];
}

export interface SerebiiDrops {
  rows: SerebiiDropRow[];
  tiers: SerebiiDropTier[];
}

/** One row of a wild held item list: the species' national number and join key, and each item with the chance the page gives, in percent. */
export interface SerebiiHeldRow {
  dex: number;
  key: string;
  /** The suffix of the row's icon file (`a` for an Alolan form, `g` for a Galarian one), on the lists that read forms. Absent for the species' plain row. */
  tag?: string;
  items: { item: string; rarity: number }[];
}

/** One zone of a zone list, with the join keys of its species. The zone is a number or a short key, never a name the page shows. */
export interface SerebiiZone {
  zone: string;
  species: string[];
}

/** The three Pokémon Scarlet and Violet maps of Serebii's Pokéarth: the base game, The Teal Mask (Kitakami) and The Indigo Disk (the Terarium). */
export const PLACE_FOLDERS = ['paldea', 'kitakami', 'terarium'] as const;
export type PlaceFolder = (typeof PLACE_FOLDERS)[number];

/**
 * The area pages the build reads, by map. Each is the join key of a PokeAPI location (letters and digits of its name), taken from the map's own index. Pages the index lists
 * and this list leaves out have no PokeAPI location: the Great Crater of Paldea, the Zero Gate, Research Stations 1 to 4 and Blueberry Academy. They are not fetched.
 */
export const PLACE_PAGES: Readonly<Record<PlaceFolder, readonly string[]>> = {
  paldea: [
    'alfornada', 'alfornadacavern', 'areazero', 'artazon', 'asadodesert', 'cabopoco', "caphsquad'sbase", 'cascarrafa', 'casseroyalake', 'cortondo', 'dalizapapassage', 'eastpaldeansea',
    'eastprovinceareaone', 'eastprovinceareathree', 'eastprovinceareatwo', 'glaseadomountain', 'inletgrotto', 'levincia', 'losplatos', 'medali', 'mesagoza', 'montenevera',
    'naranjaacademy', "navisquad'sbase", 'northpaldeansea', 'northprovinceareaone', 'northprovinceareathree', 'northprovinceareatwo', 'pocopath', 'pokemonleague', 'portomarinada',
    "ruchbahsquad'sbase", "schedarsquad'sbase", "seginsquad'sbase", 'socarrattrail', 'southpaldeansea', 'southprovinceareafive', 'southprovinceareafour', 'southprovinceareaone',
    'southprovinceareasix', 'southprovinceareathree', 'southprovinceareatwo', 'tagtreethicket', 'uvaacademy', 'westpaldeansea', 'westprovinceareaone', 'westprovinceareathree',
    'westprovinceareatwo', 'zapapico', 'zerolab',
  ],
  kitakami: [
    'applehills', 'chillingwaterhead', 'crystalpool', 'dreadedden', 'fellhorngorge', 'infernalpass', 'kitakamihall', 'kitakamiroad', 'kitakamiwilds', 'loyaltyplaza', 'mossfellconfluence',
    'mossuitown', "oni'smaw", 'onimountain', 'paradisebarrens', "reveler'sroad", 'timelesswoods', 'wistfulfields',
  ],
  terarium: ['canyonbiome', 'centralplaza', 'chargestonecavern', 'coastalbiome', 'polarbiome', 'savannabiome', 'torchlitlabyrinth'],
};

/** One Pokémon of a place page by the numbers the page gives: the national number and the page's own tag for its form (the sprite file's suffix, such as `p` for a Paldean form; none for the base form). */
export interface SerebiiPlaceMon {
  dex: number;
  /** The suffix of the sprite file name, or `''` for the plain one. */
  tag: string;
}

/**
 * One area page. `wild` is the page's species list for the area, each with the page's own number for its form (`form`, 0 for the base). `fixed` and `tera` are the fixed
 * spawns and the wild Tera Pokémon battles of the area, each with its one level. No name or text of the page is kept: the area is the page's own file name, which is also
 * the join key of its PokeAPI location.
 */
export interface SerebiiPlace {
  page: PlaceFolder;
  area: string;
  wild: (SerebiiPlaceMon & { form: number })[];
  fixed: (SerebiiPlaceMon & { level: number })[];
  tera: (SerebiiPlaceMon & { level: number })[];
}

/** National numbers of Pokémon that a map's own markers give to one version only, in that version's exclusive layer and in no standard layer. */
export interface SerebiiPlaceVersions {
  scarlet: number[];
  violet: number[];
}

/** One row of the Champions usable moves page, read as the Legends: Arceus attacks page is: `power` is 0 where the page gives none and `accuracy` is 101 for a move that never misses. */
export type SerebiiChampionsMove = SerebiiArceusMove;

/** The numbers the updated attacks page gives one game for one move: PP, power (0 where none) and accuracy (101 where the move never misses). */
export interface SerebiiChampionsNumbers {
  pp: number;
  power: number;
  accuracy: number;
}

/** One move of the updated attacks page: its Pokémon Champions row and its Scarlet and Violet row, side by side. */
export interface SerebiiChampionsUpdate {
  key: string;
  champions: SerebiiChampionsNumbers;
  sv: SerebiiChampionsNumbers;
}

/**
 * One block of a Champions species page that lists abilities: the page's first block (the species' base form, `form` is `''`) or one headed by a form (`form` is that heading squashed,
 * such as `megacharizardx`). `abilities` are the join keys of the abilitydex links in page order, with a repeat kept where a block shows two forms side by side. The page does not label a hidden slot.
 */
export interface SerebiiChampionsForm {
  form: string;
  abilities: string[];
}

/** One Champions species page: the index's join key and the ability blocks of the page. */
export interface SerebiiChampionsSpecies {
  key: string;
  slug: string;
  forms: SerebiiChampionsForm[];
}

/** The compact extract that the cache holds and the build reads. Numbers and join keys only: no effect text, name or page. */
export interface SerebiiData {
  site: string;
  retrieved: string;
  /** SHA-256 of each page's extracted numbers (canonical JSON of what the page contributed), keyed by page id. The pages themselves are not kept. */
  pages: Record<string, string>;
  arceus: { /** The Speed Value table of each move on the move mastery page (ticket 142) and the Agile and Strong power and the Strong accuracy of each move that has a Power & Accuracy table (ticket 123). Absent in a cache older than the ticket. */ styles?: SerebiiStyleRow[]; /** Each move's effect sentence read into statuses and effect names (ticket 121), from the attacks and new attacks pages. Absent in a cache older than the ticket. */ effects?: ArceusReading[]; /** What the approved per-move pages say of each effect (ticket 169). Absent in a cache older than that. */ moveEffects?: SerebiiEffectRow[]; moves: SerebiiArceusMove[]; mastery: SerebiiMastery[]; outbreaks: SerebiiZone[]; /** The items carried page (ticket 120), read on its own so the page list and the extract's cache key stay as they were. */ drops: SerebiiDrops; /** The per-move pages of `ARCEUS_CRIT_MOVES` (ticket 114). */ crit: SerebiiArceusCrit[] };
  heldItems: { bdsp: SerebiiHeldRow[]; sv: SerebiiHeldRow[]; swsh: SerebiiHeldRow[] };
  /** The Pokémon Champions usable moves page and updated attacks page (ticket 117), and the ability blocks of the species pages the Pokémon index lists (ticket 118). */
  champions: { moves: SerebiiChampionsMove[]; updated: SerebiiChampionsUpdate[]; species: SerebiiChampionsSpecies[] };
  za: { zones: SerebiiZone[] };
  /** Scarlet and Violet area pages (ticket 113): every page of `PLACE_PAGES`, with the version split of each map. */
  places: SerebiiPlace[];
  placeVersions: Record<PlaceFolder, SerebiiPlaceVersions>;
}

export interface SerebiiDeps {
  cache: SourceCache;
  /** Replaceable for tests. Resolves to the extract. */
  fetchSerebii?: () => Promise<SerebiiData>;
  /** Replaceable for tests. Resolves to the items carried page's rows, which the extract holds empty until the page is read. */
  fetchDrops?: () => Promise<SerebiiDrops>;
  /** Replaceable for tests. Resolves to the Agile and Strong style values of the move mastery page, which the extract does not hold. */
  fetchStyles?: () => Promise<SerebiiStyleRow[]>;
  /** Replaceable for tests. Resolves to what the approved per-move pages say of each effect, which the extract does not hold. */
  fetchMoveEffects?: () => Promise<SerebiiEffectRow[]>;
}

const fail = (where: string, why: string): never => { throw new Error(`Serebii ${where}: ${why}`); };

const TYPES: ReadonlySet<string> = new Set([
  'normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel', 'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark', 'fairy',
]);
const CATEGORIES: Readonly<Record<string, SerebiiArceusMove['category']>> = { physical: 'physical', special: 'special', other: 'status' };

const cell = (value: string | undefined, where: string, what: string, min: number, max: number): number => {
  const trimmed = value?.trim();
  if (trimmed === '--') return 0;
  const n = trimmed === undefined || !/^\d+$/.test(trimmed) ? NaN : Number(trimmed);
  if (!Number.isInteger(n) || n < min || n > max) return fail(where, `${what} is ${JSON.stringify(value)}, outside ${min} to ${max}`);
  return n;
};

/** A whole number cell that may be negative, as the Speed Value tables of the move mastery page write them. */
const signedCell = (value: string, where: string, what: string, bound: number): number => {
  const n = /^-?\d+$/.test(value) ? Number(value) : NaN;
  return Number.isInteger(n) && Math.abs(n) <= bound ? n : fail(where, `${what} is ${JSON.stringify(value)}, outside -${bound} to ${bound}`);
};

const pageHash = (value: unknown): string => sha256(JSON.stringify(value));

const ANCHOR = /<a href="\/attackdex-swsh\/([a-z0-9-]+)\.shtml">/g;

/**
 * The attacks page: one table row per move, with its type and category icons and the PP, power and accuracy cells. The effect text is not read. `dex` is the attackdex folder of
 * the move links: `attackdex-swsh` for the Legends: Arceus page, `attackdex-champions` for the Champions usable moves page, which has the same row layout.
 */
export function parseAttacks(html: string, where: string, dex = 'attackdex-swsh'): SerebiiArceusMove[] {
  const anchors = [...html.matchAll(new RegExp(String.raw`<a href="/${dex}/([a-z0-9-]+)\.shtml">`, 'g'))].length;
  const out: SerebiiArceusMove[] = [];
  const row = new RegExp(String.raw`<a href="/${dex}/([a-z0-9-]+)\.shtml">[^<]*<\/a>\s*<\/td>\s*<td class="cen">\s*<img src="[^"]*\/type\/([a-z]+)\.\w+">\s*<\/td>\s*<td class="cen">\s*<img src="[^"]*\/type\/([a-z]+)\.\w+">\s*<\/td>\s*<td class="cen">\s*([^<]*?)\s*<\/td>\s*<td class="cen">\s*([^<]*?)\s*<\/td>\s*<td class="cen">\s*([^<]*?)\s*<\/td>`, 'g');
  for (const [, slug, type, category, pp, power, accuracy] of html.matchAll(row)) {
    const at = `${where} ${JSON.stringify(slug)}`;
    if (!TYPES.has(type!)) fail(at, `type ${JSON.stringify(type)} is unknown`);
    const cat = CATEGORIES[category!] ?? fail(at, `category ${JSON.stringify(category)} is unknown`);
    out.push({ key: squash(slug!), type: type!, category: cat, pp: cell(pp, at, 'the PP', 1, 64), power: cell(power, at, 'the power', 0, 255), accuracy: cell(accuracy, at, 'the accuracy', 0, 101) });
  }
  // A row the pattern skips would silently leave a move out, so the count of rows must equal the count of move links.
  if (anchors === 0 || out.length !== anchors) fail(where, `${anchors} move links but ${out.length} rows read`);
  if (new Set(out.map(m => m.key)).size !== out.length) fail(where, 'lists a move twice');
  return out;
}

/** The two pages whose effect sentences are read (ticket 121). They are cached on their own, so the extract of the other pages is not requested again. */
export const SEREBII_EFFECT_PAGES = ['/legendsarceus/attacks.shtml', '/legendsarceus/newattacks.shtml'] as const;

/**
 * The effect sentence of each move row of an attacks page, read by `readEffect`. The description is the last cell of the row, a `fooinfo` cell after the name link. The text is
 * not kept, only the reading of it.
 */
export function parseAttackEffects(html: string, where: string): ArceusReading[] {
  const anchors = [...html.matchAll(ANCHOR)].length;
  const out: ArceusReading[] = [];
  for (const [, slug, text] of html.matchAll(/<a href="\/attackdex-swsh\/([a-z0-9-]+)\.shtml">[^<]*<\/a>[\s\S]*?<td class="fooinfo">([\s\S]*?)<\/td>\s*<\/tr>/g)) out.push(readEffect(text!, squash(slug!)));
  if (anchors === 0 || out.length !== anchors) fail(where, `${anchors} move links but ${out.length} descriptions read`);
  return out;
}

/** The readings of the two pages, the new attacks page after the attacks page, one reading per move. */
export async function fetchArceusEffects(delayMs = SEREBII_DELAY_MS): Promise<ArceusReading[]> {
  const get = async (url: string): Promise<string> => {
    const response = await fetch(url, { headers: { 'user-agent': SEREBII_USER_AGENT } });
    if (response.status !== 200) throw new Error(`Serebii answered ${response.status} for ${url}. The source is not read any further.`);
    return response.text();
  };
  const disallowed = robotsDisallowed(await get(`${SEREBII_SITE}/robots.txt`));
  const byKeyed = new Map<string, ArceusReading>();
  for (const path of SEREBII_EFFECT_PAGES) {
    if (disallowed.some(prefix => path.startsWith(prefix))) throw new Error(`Serebii robots.txt disallows ${path}`);
    await sleep(delayMs);
    for (const reading of parseAttackEffects(await get(`${SEREBII_SITE}${path}`), path)) byKeyed.set(reading.key, reading);
  }
  return [...byKeyed.values()];
}

/** The move mastery page: per move, a Power and Accuracy table in the order Agile, Std, Strong power, then Std and Strong accuracy. Only the standard values are read. */
export function parseMastery(html: string, where: string): SerebiiMastery[] {
  const parts = html.split(ANCHOR);
  const out: SerebiiMastery[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    const chunk = parts[i + 1]!;
    // The next move's row starts the next part, so a table before the next link belongs to this move.
    const start = chunk.indexOf('Power & Accuracy');
    if (start < 0) continue;
    const table = chunk.slice(start, chunk.indexOf('</table>', start));
    const heads = [...table.matchAll(/<td class="fooevo">([^<]*)<\/td>/g)].map(m => m[1]!.trim());
    const values = [...table.matchAll(/<td class="cen">([^<]*)<\/td>/g)].map(m => m[1]!.trim());
    if (heads.join('|') !== 'Agile Power|Std Power|Strong Power|Std Accuracy|Strong Accuracy' || values.length !== 5) fail(`${where} ${parts[i]}`, `Power & Accuracy table reads ${JSON.stringify(heads)} with ${values.length} values`);
    const at = `${where} ${JSON.stringify(parts[i])}`;
    out.push({ key: squash(parts[i]!), power: cell(values[1], at, 'the Std Power', 0, 255), accuracy: cell(values[3], at, 'the Std Accuracy', 0, 101) });
  }
  if (new Set(out.map(m => m.key)).size !== out.length) fail(where, 'lists a move twice');
  return out;
}

/**
 * The style values of the move mastery page (tickets 123 and 142): the Speed Value table of every move (the user's Agile, Standard and Strong values and, for a move that has them, the
 * target's two) and, for a move with a Power & Accuracy table, the Agile and Strong power and the Strong accuracy. A status move has no power table, and 21 of the 177 moves have no target values.
 */
export function parseMasteryStyles(html: string, where: string): SerebiiStyleRow[] {
  const parts = html.split(ANCHOR);
  const out: SerebiiStyleRow[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    const chunk = parts[i + 1]!;
    const at = `${where} ${JSON.stringify(parts[i])}`;
    const row: SerebiiStyleRow = { key: squash(parts[i]!) };
    const speed = masteryTable(chunk, 'Speed Value');
    if (speed) {
      const shape = speed.heads.join('|');
      if (shape !== 'Agile Speed|Std Speed|Strong Speed|Target Speed|Agile Target Speed' && shape !== 'Agile Speed|Std Speed|Strong Speed') fail(`${where} ${parts[i]}`, `Speed Value table reads ${JSON.stringify(speed.heads)}`);
      if (speed.values.length !== speed.heads.length) fail(`${where} ${parts[i]}`, `Speed Value table has ${speed.values.length} values for ${speed.heads.length} headings`);
      const [agile, standard, strong, target, agileTarget] = speed.values.map((value, n) => signedCell(value, at, speed.heads[n]!, 255));
      row.speed = { agile: agile!, standard: standard!, strong: strong!, ...(target === undefined ? {} : { target, agileTarget: agileTarget! }) };
    }
    const power = masteryTable(chunk, 'Power & Accuracy');
    if (power) {
      if (power.heads.join('|') !== 'Agile Power|Std Power|Strong Power|Std Accuracy|Strong Accuracy' || power.values.length !== 5) fail(`${where} ${parts[i]}`, `Power & Accuracy table reads ${JSON.stringify(power.heads)} with ${power.values.length} values`);
      row.power = { agile: cell(power.values[0], at, 'the Agile Power', 0, 255), strong: cell(power.values[2], at, 'the Strong Power', 0, 255), strongAccuracy: cell(power.values[4], at, 'the Strong Accuracy', 0, 101) };
    }
    if (row.speed || row.power) out.push(row);
  }
  if (new Set(out.map(m => m.key)).size !== out.length) fail(where, 'lists a move twice');
  return out;
}

/** The headings and values of the named table of a move's block on the move mastery page, or `undefined` where the block has none. */
function masteryTable(chunk: string, title: string): { heads: string[]; values: string[] } | undefined {
  const start = chunk.indexOf(`>${title}</td>`);
  if (start < 0) return undefined;
  const table = chunk.slice(start, chunk.indexOf('</table>', start));
  return {
    heads: [...table.matchAll(/<td class="fooevo">([^<]*)<\/td>/g)].map(m => m[1]!.trim()),
    values: [...table.matchAll(/<td class="cen">([^<]*)<\/td>/g)].map(m => m[1]!.trim()),
  };
}

const HELD_ROW = /<td align="center" class="fooinfo">\s*#(\d+)\s*<\/td>/g;
const HELD_ICON = /\/icon\/(?:new\/)?(\d{1,4})(?:-([a-z]+))?\.png/;

/**
 * A wild held item list: one table row per species, opened by its `#number` cell, with the species' link (`/<dex>/<name>/`), and the items as
 * `/itemdex/<name>.shtml` links each followed by ` - <chance>%`. The abilities, types and names the row also shows are not read. With `forms`, the row's icon
 * (`/icon/<number>[-<suffix>].png`) must carry the row's own number, and its suffix is kept as `tag`: the Sword and Shield list has a row for a regional form beside the plain row.
 */
export function parseHeldItems(html: string, where: string, dexFolder: string, forms = false): SerebiiHeldRow[] {
  const parts = html.split(HELD_ROW);
  const link = new RegExp(`<a href="/${dexFolder}/([^"/]+)/?">`);
  const out: SerebiiHeldRow[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    const dex = Number(parts[i]);
    const body = parts[i + 1]!;
    const at = `${where} #${parts[i]}`;
    const key = squash(link.exec(body)?.[1] ?? fail(at, 'has no species link'));
    const items = [...body.matchAll(/<a href="\/itemdex\/([a-z0-9-]+)\.shtml">[\s\S]*?<\/a>\s*-\s*(\d+)%/g)].map(m => ({ item: squash(m[1]!), rarity: cell(m[2], at, 'the chance', 1, 100) }));
    if (items.length === 0) fail(at, 'holds no item');
    let tag = '';
    if (forms) {
      const icon = HELD_ICON.exec(body) ?? fail(at, 'has no icon');
      if (Number(icon[1]) !== dex) fail(at, `has an icon of number ${icon[1]}`);
      tag = icon[2] ?? '';
    }
    out.push({ dex, key, ...(tag === '' ? {} : { tag }), items });
  }
  if (!Number.isInteger(out.length) || (parts.length - 1) / 2 !== out.length) fail(where, 'reads a different number of rows than it has');
  if (new Set(out.map(r => `${r.dex}-${r.tag ?? ''}`)).size !== out.length && forms) fail(where, 'lists a species and form twice');
  return out;
}

const CRIT_HEAD = 'Base Critical Hit Rate';
const ARCEUS_BLOCK = 'name="legendsdetails"';

/** The first cell under the base critical hit rate heading of a data block: the standard style's rate, then the Strong one after a line break where the page gives it. */
function critCell(block: string): string {
  const rest = block.slice(block.indexOf(CRIT_HEAD));
  const cellAt = rest.indexOf('</tr>');
  return /<td class="cen">([\s\S]*?)<\/td>/.exec(rest.slice(Math.max(cellAt, 0)))?.[1] ?? '';
}

/** The standard style's base critical hit rate of a data block: the number before `%` in the first cell under the heading, `null` where the cell says None. */
function critRate(block: string, where: string): number | null {
  if (!block.includes(CRIT_HEAD)) return fail(where, 'has no base critical hit rate');
  const first = critCell(block).split(/<br/i)[0]!.trim();
  if (first === 'None') return null;
  const m = /^(\d{1,3}(?:\.\d{1,2})?)%$/.exec(first);
  if (!m) return fail(where, `base critical hit rate is ${JSON.stringify(first)}`);
  const n = Number(m[1]);
  if (n <= 0 || n > 100) return fail(where, `base critical hit rate ${n} is outside 0 to 100`);
  return n;
}

/**
 * A per-move page: the move's Sword and Shield block (everything before the Arceus anchor) and its "Legends: Arceus Data" block (from the anchor on). From the Arceus block the
 * type and category icons, and the base critical hit rate of the standard style (a Strong style value after a line break is not read). No text is kept.
 */
export function parseArceusCrit(html: string, where: string, slug: string): SerebiiArceusCrit {
  const at = html.indexOf(ARCEUS_BLOCK);
  if (at < 0) return fail(where, 'has no Legends: Arceus block');
  const block = html.slice(at);
  const icons = [...block.slice(0, block.indexOf(CRIT_HEAD) < 0 ? undefined : block.indexOf(CRIT_HEAD)).matchAll(/\/type\/([a-z]+)\.(?:gif|png)/g)].map(m => m[1]!);
  if (icons.length < 2) return fail(where, `has ${icons.length} type icons in its Arceus block`);
  const [type, category] = icons as [string, string];
  if (!TYPES.has(type)) fail(where, `type ${JSON.stringify(type)} is unknown`);
  const cat = CATEGORIES[category] ?? fail(where, `category ${JSON.stringify(category)} is unknown`);
  return { key: squash(slug), type, category: cat, arceus: critRate(block, `${where} Arceus block`), swsh: critRate(html.slice(0, at), `${where} Sword and Shield block`) };
}

/** A line that gives a share of the damage or of maximum HP: other percentages of the effect cell (a damage boost) are not shares. */
const SHARE_LINE = /damages the user|damage inflicted|maximum hp|restores|heals/;

/**
 * The "Secondary Effect" cell and the effect rate cell of a per-move page's Legends: Arceus block (tickets 169 and 183), read into statuses, stat changes, shares, the Standard
 * and Strong style's rate, the Strong style's critical hit rate and the effect turns. No text is kept.
 */
export function parseArceusMoveEffect(html: string, where: string, slug: string): SerebiiEffectRow {
  const at = html.indexOf(ARCEUS_BLOCK);
  if (at < 0) return fail(where, 'has no Legends: Arceus block');
  const cells = /Secondary Effect:[\s\S]*?<td colspan="2" class="fooinfo">([\s\S]*?)<\/td>\s*<td class="cen">\s*(?:Standard:)?\s*(--|\d{1,3})\s*%/.exec(html.slice(at));
  if (!cells) return fail(where, 'has no effect and effect rate cells');
  const [, effect, rate] = cells;
  // After the Standard rate the cell may give the Strong one and the turns of each style.
  const cell = /^[\s\S]*?(?=<td\b|<tr\b|<\/td>)/.exec(html.slice(at + cells.index + cells[0].length))?.[0] ?? '';
  const strongChance = /Strong:\s*(?:[A-Za-z]+:\s*)?(\d{1,3})\s*%/.exec(cell.split('Turn Duration')[0]!)?.[1];
  const block = html.slice(at);
  const strongCrit = block.includes(CRIT_HEAD) ? /Strong:\s*(\d{1,3}(?:\.\d{1,2})?)\s*%/.exec(critCell(block))?.[1] : undefined;
  const turns = Object.fromEntries([...(cell.split('Turn Duration')[1] ?? '').matchAll(/(Standard|Agile|Strong):\s*(\d+)\s*Turns?/g)].map(([, style, n]) => [style!.toLowerCase(), Number(n)]));
  const lines = effect!.toLowerCase().split(/<br\s*\/?>/);
  const shares = lines
    .filter(line => SHARE_LINE.test(line))
    .flatMap(line => [...line.replace(/\([^)]*\)/g, '').matchAll(/(\d{1,3})%|1\/3/g)].map(m => (m[1] === undefined ? 33 : Number(m[1]))));
  return {
    key: squash(slug),
    ...(rate === '--' ? {} : { chance: Number(rate) }),
    statuses: [...new Set(lines.flatMap(statusesIn))],
    stats: lines.flatMap(statChangesIn),
    shares,
    ...(strongChance === undefined ? {} : { strongChance: Number(strongChance) }),
    strongShares: lines.filter(line => SHARE_LINE.test(line)).flatMap(line => [...line.matchAll(/\(([^)]*strong[^)]*)\)/g)].flatMap(m => [...m[1]!.matchAll(/(\d{1,3})%/g)].map(n => Number(n[1])))),
    ...(strongCrit === undefined ? {} : { strongCrit: Number(strongCrit) }),
    ...(Object.keys(turns).length > 0 ? { turns } : {}),
  };
}

const UPDATED_ANCHOR = /<a href="\/attackdex-champions\/([a-z0-9-]+)\.shtml">/g;

/** The first three numeric cells (PP, power, accuracy) of a piece of the updated attacks page. A power of `--` is 0. */
function threeNumbers(part: string, at: string, game: string): SerebiiChampionsNumbers {
  const cells = [...part.matchAll(/<td class="cen">\s*(\d+|--)\s*<\/td>/g)].map(m => m[1]!);
  if (cells.length < 3) return fail(at, `the ${game} row has ${cells.length} number cells`);
  return { pp: cell(cells[0], at, `the ${game} PP`, 1, 64), power: cell(cells[1], at, `the ${game} power`, 0, 255), accuracy: cell(cells[2], at, `the ${game} accuracy`, 0, 101) };
}

/**
 * The Champions updated attacks page: per move a Champions row and a `S/V` (Scarlet and Violet) row, each with PP, power and accuracy. The type, category, effect text and effect chance are not read.
 */
export function parseUpdatedAttacks(html: string, where: string): SerebiiChampionsUpdate[] {
  const parts = html.split(UPDATED_ANCHOR);
  const out: SerebiiChampionsUpdate[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    const slug = parts[i]!;
    const at = `${where} ${JSON.stringify(slug)}`;
    const [champions, sv, ...extra] = parts[i + 1]!.split('<b>S/V</b>');
    if (champions === undefined || sv === undefined || extra.length > 0) fail(at, 'does not have one Champions row and one S/V row');
    out.push({ key: squash(slug), champions: threeNumbers(champions!, at, 'Champions'), sv: threeNumbers(sv!, at, 'S/V') });
  }
  if (out.length === 0) fail(where, 'lists no move');
  if (new Set(out.map(m => m.key)).size !== out.length) fail(where, 'lists a move twice');
  return out;
}

/** The Champions Pokémon index: the slug of each species page it links (`/pokedex-champions/<slug>/`), once each, in page order. Sprites, names and forms are not read. */
export function parseChampionsIndex(html: string, where: string): string[] {
  const slugs: string[] = [];
  for (const m of html.matchAll(/<a href="\/pokedex-champions\/([^"\/]+)\/?"><img src="[^"]*\/pokemon\//g)) if (!slugs.includes(m[1]!)) slugs.push(m[1]!);
  if (slugs.length === 0) fail(where, 'links no species page');
  return slugs;
}

const ABILITIES_HEAD = '<b>Abilities</b>';

/**
 * A Champions species page: each `Abilities` line (one per form block) with the join keys of its abilitydex links. The first block is the species' own (`form` is `''`), every later one
 * has the heading of its form block, kept squashed (Tatsugiri's three Mega formes share one heading, so a form key may repeat). No ability name or effect text is read.
 */
export function parseChampionsSpecies(html: string, where: string, slug: string): SerebiiChampionsSpecies {
  const forms: SerebiiChampionsForm[] = [];
  let from = 0;
  for (let at = html.indexOf(ABILITIES_HEAD); at >= 0; at = html.indexOf(ABILITIES_HEAD, at + 1)) {
    const heading = [...html.slice(from, at).matchAll(/<h3[^>]*>\s*([^<]*?)\s*</g)].map(m => squash(m[1]!)).filter(k => k !== '').at(-1);
    const form = forms.length === 0 ? '' : heading ?? fail(where, `has an Abilities line number ${forms.length + 1} with no form heading`);
    if (forms.length === 0 && heading !== undefined) fail(where, `has a heading ${JSON.stringify(heading)} before its first Abilities line`);
    const line = html.slice(at, html.indexOf('</td>', at));
    const abilities = [...line.matchAll(/<a href="\/abilitydex\/([a-z0-9'-]+)\.shtml">/g)].map(m => squash(m[1]!));
    if (abilities.length === 0) fail(where, `has an Abilities line number ${forms.length + 1} with no ability link`);
    forms.push({ form, abilities });
    from = at;
  }
  if (forms.length === 0) fail(where, 'has no Abilities line');
  return { key: squash(slug), slug, forms };
}

/** The Legends: Z-A wild zones: one row per zone whose first link is `/pokearth/lumiosecity/wildzone<N>.shtml`. */
export function parseWildZones(html: string, where: string): SerebiiZone[] {
  const rows = html.split('<tr>').filter(r => /\/pokearth\/lumiosecity\/wildzone\d+\.shtml/.test(r));
  const out: SerebiiZone[] = [];
  for (const row of rows) {
    const zone = /wildzone(\d+)\.shtml/.exec(row)![1]!;
    const species = [...new Set([...row.matchAll(/<a href="\/pokedex-sv\/([^"/]+)\/?">[A-Za-z]/g)].map(m => squash(m[1]!)))];
    if (species.length === 0) fail(`${where} ${zone}`, 'holds no species');
    out.push({ zone, species });
  }
  if (new Set(out.map(z => z.zone)).size !== out.length) fail(where, 'lists a zone twice');
  return out;
}

/**
 * The Legends: Arceus mass outbreaks: one block per area, opened by the area's heading cell, with a link to each species under it. The area's join key
 * is its heading squashed, and no other text is kept.
 */
export function parseOutbreaks(html: string, where: string): SerebiiZone[] {
  const list = html.slice(Math.max(0, html.indexOf('List of Pok')));
  const out: SerebiiZone[] = [];
  for (const part of list.split('<td class="fooblack" colspan="6"><h3 style="font-size:10pt">').slice(1)) {
    const zone = squash(/^([^<]+)</.exec(part)?.[1] ?? fail(where, 'an area has no heading'));
    const species = [...new Set([...part.matchAll(/<a href="\/pokedex-swsh\/([^"/]+)\/?">[A-Za-z]/g)].map(m => squash(m[1]!)))];
    if (zone === '' || species.length === 0) fail(`${where} ${zone}`, 'holds no species');
    out.push({ zone, species });
  }
  if (new Set(out.map(z => z.zone)).size !== out.length) fail(where, 'lists an area twice');
  return out;
}

export const DROPS_PAGE = '/legendsarceus/itemscarried.shtml';
const DROP_ROW = HELD_ROW;
const DROP_ICON = /\/legendsarceus\/pokemon\/icon\/(\d{1,4})(?:-([a-z]+))?\.png/;
const DROP_ITEM = /<a href="\/itemdex\/([^"]*)\.shtml"><img[^>]*><\/a><\/td>\s*<td class="fooinfo"><a [^>]*>[^<]*<\/a><\/td>\s*<td class="fooinfo">(\d+)%<\/td>/g;

/**
 * The slots of one list cell. A slot is an item link with its chance. A slot with no item and 0% is the page's placeholder for a column with nothing in it, and is not kept. Every
 * chance cell of the list must be one of the slots read, and an item may be listed once.
 */
function dropSlots(cellHtml: string, at: string): SerebiiDropItem[] {
  const out: SerebiiDropItem[] = [];
  for (const m of cellHtml.matchAll(DROP_ITEM)) {
    const chance = Number(m[2]);
    if (m[1] === '') {
      if (chance !== 0) fail(at, `has a slot with no item and ${chance}%`);
      continue;
    }
    const item = squash(m[1]!);
    if (item === '') fail(at, `has an item link ${JSON.stringify(m[1])} that is no join key`);
    if (chance < 1 || chance > 100) fail(at, `has a chance of ${chance}%, outside 1 to 100`);
    out.push({ item, chance });
  }
  if ((cellHtml.match(/<td class="fooinfo">\d+%<\/td>/g) ?? []).length !== (cellHtml.match(DROP_ITEM) ?? []).length) fail(at, 'has a chance cell that is not read as a slot');
  if (new Set(out.map(i => i.item)).size !== out.length) fail(at, 'lists an item twice in one column');
  return out;
}

/**
 * The items carried page: the table of items dropped after battle (a `Level N+` row of slots, or `Level 100` for the last) and the species table, one row per species, opened by its
 * `#number` cell (a Hisui dex number, which is not read). A species row has the species' link, an icon of the national number with the suffix of a form, and two list cells: the
 * Pokémon's drops and the Alpha's. Names, types and sprites are not read.
 */
export function parseDrops(html: string, where: string): SerebiiDrops {
  const parts = html.split(DROP_ROW);
  const head = parts[0]!;
  const tiers: SerebiiDropTier[] = [];
  const tierParts = head.slice(Math.max(0, head.indexOf('List of items dropped after battle'))).split(/<td class="fooinfo">Level (\d+)\+?<\/td>/);
  for (let i = 1; i < tierParts.length; i += 2) {
    const at = `${where} Level ${tierParts[i]}`;
    const body = tierParts[i + 1]!;
    const items = dropSlots(body.slice(0, body.indexOf('</table></td></tr>') < 0 ? undefined : body.indexOf('</table></td></tr>')), at);
    if (items.length === 0) fail(at, 'holds no item');
    tiers.push({ minLevel: cell(tierParts[i], at, 'the level', 1, 100), items });
  }
  const rows: SerebiiDropRow[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    const at = `${where} #${parts[i]}`;
    const body = parts[i + 1]!;
    const icon = DROP_ICON.exec(body) ?? fail(at, 'has no icon');
    const key = squash(/<a href="\/pokedex-swsh\/([^"/]+)\/?">/.exec(body)?.[1] ?? fail(at, 'has no species link'));
    if (key === '') fail(at, 'has a species link that is no join key');
    const cells = body.split('<table style="min-width:300px">').slice(1);
    if (cells.length !== 2) fail(at, `has ${cells.length} list cells, not 2`);
    const [normal, alpha] = [dropSlots(cells[0]!, `${at} items`), dropSlots(cells[1]!, `${at} Alpha items`)];
    if (normal.length + alpha.length === 0) fail(at, 'holds no item');
    rows.push({ dex: Number(icon[1]), key, ...(icon[2] === undefined ? {} : { tag: icon[2] }), normal, alpha });
  }
  if (rows.length === 0) fail(where, 'holds no species rows');
  if (tiers.length === 0) fail(where, 'holds no level tiers');
  if (new Set(rows.map(r => `${r.dex}-${r.tag ?? ''}`)).size !== rows.length) fail(where, 'lists a species and form twice');
  if (new Set(tiers.map(t => t.minLevel)).size !== tiers.length) fail(where, 'lists a level tier twice');
  return { rows, tiers };
}

/**
 * Reads the pages into the extract. `pages` maps a page id to its HTML. A page that does not parse, a list that is empty, or a value outside its range
 * fails with the page and entry. The page text is read only to take numbers and join keys, and none of it is kept.
 */
export function extractSerebii(
  pages: Readonly<Record<string, string>>, retrieved: string, placePages: Readonly<Record<string, string>> = {}, critPages: Readonly<Record<string, string>> = {},
  championsPages: Readonly<Record<string, string>> = {},
): SerebiiData {
  const hashes: Record<string, string> = {};
  const read = <T>(page: SerebiiPage, parse: (html: string, where: string) => T[]): T[] => {
    const html = pages[page] ?? fail(page, 'is missing');
    const rows = parse(html, page);
    if (rows.length === 0) fail(page, 'holds no entries');
    hashes[page] = pageHash(rows);
    return rows;
  };
  const moves = read('arceus/attacks', parseAttacks);
  const mastery = read('arceus/movemastery', parseMastery);
  const bdsp = read('bdsp/holditems', (html, where) => parseHeldItems(html, where, 'pokedex-swsh'));
  const sv = read('sv/wildholditems', (html, where) => parseHeldItems(html, where, 'pokedex-sv'));
  const swsh = read('swsh/holditems', (html, where) => parseHeldItems(html, where, 'pokedex-swsh', true));
  const zones = read('za/wildzones', parseWildZones);
  const outbreaks = read('arceus/massoutbreaks', parseOutbreaks);
  const { places, placeVersions } = extractPlaces(placePages, hashes);
  const crit = extractCrit(critPages, hashes);
  const championsMoves = read('champions/moves', (html, where) => parseAttacks(html, where, 'attackdex-champions'));
  const updated = read('champions/updatedattacks', parseUpdatedAttacks);
  const index = read('champions/pokemon', (html, where) => parseChampionsIndex(html, where).map(slug => ({ slug })));
  const species = extractChampionsSpecies(index.map(i => i.slug), championsPages, hashes);
  return {
    site: SEREBII_SITE, retrieved, pages: Object.fromEntries(Object.entries(hashes).sort(([a], [b]) => (a < b ? -1 : 1))),
    arceus: { moves, mastery, outbreaks, drops: { rows: [], tiers: [] }, crit }, heldItems: { bdsp, sv, swsh }, champions: { moves: championsMoves, updated, species }, za: { zones }, places, placeVersions,
  };
}

/**
 * Reads the per-move pages of `ARCEUS_CRIT_MOVES`. `critPages` maps a slug to its HTML, and every slug of the list must be there. `hashes['arceus/crit']` is the SHA-256 of the extracted rows.
 * No pages means no rows (a test input).
 */
export function extractCrit(critPages: Readonly<Record<string, string>>, hashes: Record<string, string>): SerebiiArceusCrit[] {
  if (Object.keys(critPages).length === 0) return [];
  const rows = ARCEUS_CRIT_MOVES.map(slug => parseArceusCrit(critPages[slug] ?? fail(`arceus/crit ${slug}`, 'is missing'), `arceus/crit ${slug}`, slug));
  if (new Set(rows.map(r => r.key)).size !== rows.length) fail('arceus/crit', 'lists a move twice');
  hashes['arceus/crit'] = pageHash(rows);
  return rows;
}

/**
 * Reads the species pages the Champions index links. `championsPages` maps a slug to its HTML, and every slug of the index must be there. `hashes['champions/abilities']` is the SHA-256
 * of the extracted rows. No pages means no rows (a test input).
 */
export function extractChampionsSpecies(slugs: readonly string[], championsPages: Readonly<Record<string, string>>, hashes: Record<string, string>): SerebiiChampionsSpecies[] {
  if (Object.keys(championsPages).length === 0) return [];
  const rows = slugs.map(slug => parseChampionsSpecies(championsPages[slug] ?? fail(`champions/pokedex ${slug}`, 'is missing'), `champions/pokedex ${slug}`, slug));
  if (new Set(rows.map(r => r.key)).size !== rows.length) fail('champions/abilities', 'lists a species twice');
  hashes['champions/abilities'] = pageHash(rows);
  return rows;
}

const EMPTY_VERSIONS: SerebiiPlaceVersions = { scarlet: [], violet: [] };

/**
 * Reads the area pages of the three maps. `placePages` maps `<folder>/<slug>` to its HTML. A map's version split must be the same on every page of the map that has one.
 * `hashes` gets one entry per map, `places/<folder>`: the SHA-256 of that map's extracted rows and version split. No pages means no places (a test input).
 */
export function extractPlaces(placePages: Readonly<Record<string, string>>, hashes: Record<string, string>): { places: SerebiiPlace[]; placeVersions: SerebiiData['placeVersions'] } {
  const places: SerebiiPlace[] = [];
  const placeVersions = { paldea: EMPTY_VERSIONS, kitakami: EMPTY_VERSIONS, terarium: EMPTY_VERSIONS } as SerebiiData['placeVersions'];
  if (Object.keys(placePages).length === 0) return { places, placeVersions };
  for (const folder of PLACE_FOLDERS) {
    let split: SerebiiPlaceVersions | undefined;
    for (const slug of PLACE_PAGES[folder]) {
      const where = `${folder}/${slug}`;
      const html = placePages[where] ?? fail(where, 'is missing');
      places.push(parsePlace(html, where, folder, squash(slug)));
      const here = parsePlaceMap(html, where);
      if (here === undefined) continue;
      if (split !== undefined && JSON.stringify(split) !== JSON.stringify(here)) fail(where, 'has a version split that differs from the other pages of its map');
      split = here;
    }
    if (split === undefined) fail(folder, 'has no page with a map');
    placeVersions[folder] = split!;
    hashes[`places/${folder}`] = pageHash({ places: places.filter(p => p.page === folder), split });
  }
  return { places, placeVersions };
}

const FILTER_CELL = /pokeToggle\((\d+),this\)"><img src="\/pokedex-sv\/icon\/(?:new\/)?(\d{1,4})(?:-([a-z]+))?\.png"/g;
const section = (html: string, title: string): string => {
  const at = html.indexOf(`>${title}</td>`);
  if (at < 0) return '';
  const ends = [html.indexOf('<table class="trainer"', at), html.indexOf('<a name=', at)].filter(i => i > at);
  return html.slice(at, ends.length > 0 ? Math.min(...ends) : html.length);
};

/** A section's sprites in page order, each with the `Level` cell that follows in the same order: the fixed spawns (`small` sprites) or the wild Tera battles (the big ones). */
function levelled(html: string, title: string, big: boolean, where: string): (SerebiiPlaceMon & { level: number })[] {
  const sec = section(html, title);
  const sprite = big ? /\/scarletviolet\/pokemon\/new\/(\d{1,4})(?:-([a-z]+))?\.png/g : /\/scarletviolet\/pokemon\/new\/small\/(\d{1,4})(?:-([a-z]+))?\.png/g;
  const sprites = [...sec.matchAll(sprite)];
  const levels = [...sec.matchAll(/Level<\/b><br\s*\/>\s*(?:Lv\. )?(\d+)/g)];
  if (sprites.length !== levels.length) fail(`${where} ${title}`, `${sprites.length} sprites but ${levels.length} levels`);
  const seen = new Set<string>();
  const out: (SerebiiPlaceMon & { level: number })[] = [];
  sprites.forEach((m, i) => {
    const row = { dex: Number(m[1]), tag: m[2] ?? '', level: cell(levels[i]![1], `${where} ${title} #${i + 1}`, 'the level', 1, 100) };
    if (row.dex < 1 || row.dex > 1025) fail(`${where} ${title} #${i + 1}`, `national number ${row.dex} is outside 1 to 1025`);
    const key = `${row.dex}-${row.tag}-${row.level}`;
    if (!seen.has(key)) { seen.add(key); out.push(row); }
  });
  return out.sort((a, b) => a.dex - b.dex || (a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0) || a.level - b.level);
}

/** The national number of a Serebii map filter key: the number and the form number side by side (`1941` is 194 and form 1, `66418` is 664 and form 18). */
const dexOfKey = (key: number): number => (key <= 10259 ? Math.floor(key / 10) : Math.floor(key / 100));

/**
 * One area page of a Pokéarth map: the species list of its filter table (the page's own number for each form, from the filter key and the sprite), the fixed spawns and the
 * wild Tera battles, each with one level. A page with no map, such as a town, holds none of them. Names, moves, types, trainers and items are not read.
 */
export function parsePlace(html: string, where: string, page: PlaceFolder, area: string): SerebiiPlace {
  const start = html.indexOf('id="pokefilter"');
  const filter = start < 0 ? '' : html.slice(start, html.indexOf('</table>', start));
  const wild = new Map<string, SerebiiPlace['wild'][number]>();
  for (const m of filter.matchAll(FILTER_CELL)) {
    const dex = Number(m[2]);
    const key = m[1]!;
    if (!key.startsWith(String(dex)) || dexOfKey(Number(key)) !== dex) fail(`${where} ${key}`, `the filter key does not start with the sprite's national number ${dex}`);
    const mon = { dex, tag: m[3] ?? '', form: Number(key.slice(String(dex).length)) };
    wild.set(`${mon.dex}-${mon.form}-${mon.tag}`, mon);
  }
  return {
    page, area,
    wild: [...wild.values()].sort((a, b) => a.dex - b.dex || a.form - b.form || (a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0)),
    fixed: levelled(html, 'Fixed Spawns', false, where),
    tera: levelled(html, 'Wild Tera Type Battles', true, where),
  };
}

/**
 * The version split of a map, read from its markers: the page's map is the whole region and each marker has a layer, the Scarlet exclusive and Violet exclusive layers among
 * them. A national number is exclusive to a version when it has markers in that version's layer and none in the standard layer or the other version's. `undefined` for a page
 * with no map.
 */
export function parsePlaceMap(html: string, where: string): SerebiiPlaceVersions | undefined {
  const start = html.indexOf('var pmarkers');
  if (start < 0) return undefined;
  const filterAt = html.indexOf('var pokeFilter', start);
  const filterEnd = html.indexOf('\n};', filterAt);
  if (filterAt < 0 || filterEnd < 0) return fail(where, 'has a marker list and no species filter');
  const layers = new Map<number, Set<string>>();
  for (const m of html.slice(start, filterAt).matchAll(/tableID: (\d+), layer: (\w+)/g)) layers.set(Number(m[1]), (layers.get(Number(m[1])) ?? new Set()).add(m[2]!));
  const byDex = new Map<number, Set<string>>();
  for (const m of html.slice(filterAt, filterEnd).matchAll(/^(\d+): \{ tableIDs: \[([^\]]*)\]/gm)) {
    const set = byDex.get(dexOfKey(Number(m[1]))) ?? new Set<string>();
    for (const id of m[2]!.split(',').map(x => x.trim()).filter(Boolean)) for (const layer of layers.get(Number(id)) ?? []) set.add(layer);
    byDex.set(dexOfKey(Number(m[1])), set);
  }
  if (byDex.size === 0) fail(where, 'has an empty species filter');
  const only = (layer: string, other: string) => [...byDex].filter(([, l]) => l.has(layer) && !l.has('layPokeball') && !l.has(other)).map(([dex]) => dex).sort((a, b) => a - b);
  return { scarlet: only('layScarlet', 'layViolet'), violet: only('layViolet', 'layScarlet') };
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

/** Reads the items carried page on its own: the robots.txt first, one request under the generic client name, and any status other than 200 stops it. */
export async function fetchSerebiiDrops(delayMs = SEREBII_DELAY_MS): Promise<SerebiiDrops> {
  const get = async (url: string): Promise<string> => {
    const response = await fetch(url, { headers: { 'user-agent': SEREBII_USER_AGENT } });
    if (response.status !== 200) throw new Error(`Serebii answered ${response.status} for ${url}. The source is not read any further.`);
    return response.text();
  };
  if (robotsDisallowed(await get(`${SEREBII_SITE}/robots.txt`)).some(prefix => DROPS_PAGE.startsWith(prefix))) throw new Error(`Serebii robots.txt disallows ${DROPS_PAGE}`);
  await sleep(delayMs);
  return parseDrops(await get(`${SEREBII_SITE}${DROPS_PAGE}`), 'arceus/itemscarried');
}

/** Reads the move mastery page on its own for the style values: the robots.txt first, one request under the generic client name, and any status other than 200 stops it. */
export async function fetchSerebiiStyles(delayMs = SEREBII_DELAY_MS): Promise<SerebiiStyleRow[]> {
  const path = SEREBII_PAGES['arceus/movemastery'];
  const get = async (url: string): Promise<string> => {
    const response = await fetch(url, { headers: { 'user-agent': SEREBII_USER_AGENT } });
    if (response.status !== 200) throw new Error(`Serebii answered ${response.status} for ${url}. The source is not read any further.`);
    return response.text();
  };
  if (robotsDisallowed(await get(`${SEREBII_SITE}/robots.txt`)).some(prefix => path.startsWith(prefix))) throw new Error(`Serebii robots.txt disallows ${path}`);
  await sleep(delayMs);
  return parseMasteryStyles(await get(`${SEREBII_SITE}${path}`), 'arceus/movemastery');
}

/** Reads the approved per-move pages for what they say of each effect: the robots.txt first, one request at a time, and any status other than 200 stops it. */
export async function fetchSerebiiMoveEffects(delayMs = SEREBII_DELAY_MS): Promise<SerebiiEffectRow[]> {
  const get = async (url: string): Promise<string> => {
    const response = await fetch(url, { headers: { 'user-agent': SEREBII_USER_AGENT } });
    if (response.status !== 200) throw new Error(`Serebii answered ${response.status} for ${url}. The source is not read any further.`);
    return response.text();
  };
  const disallowed = robotsDisallowed(await get(`${SEREBII_SITE}/robots.txt`));
  const rows: SerebiiEffectRow[] = [];
  for (const slug of ARCEUS_CRIT_MOVES) {
    const path = arceusCritPath(slug);
    if (disallowed.some(prefix => path.startsWith(prefix))) throw new Error(`Serebii robots.txt disallows ${path}`);
    await sleep(delayMs);
    rows.push(parseArceusMoveEffect(await get(`${SEREBII_SITE}${path}`), `arceus/effects ${slug}`, slug));
  }
  return rows;
}

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/**
 * Reads every page, one request at a time with a pause between, under a generic client name. The site's robots.txt is read first and a page under a
 * disallowed prefix is refused. Any status other than 200 stops the whole fetch: a refusal is never retried or worked around.
 */
export async function fetchSerebiiPages(now: () => string = () => new Date().toISOString().slice(0, 10), delayMs = SEREBII_DELAY_MS): Promise<SerebiiData> {
  const get = async (url: string): Promise<string> => {
    const response = await fetch(url, { headers: { 'user-agent': SEREBII_USER_AGENT } });
    if (response.status !== 200) throw new Error(`Serebii answered ${response.status} for ${url}. The source is not read any further.`);
    return response.text();
  };
  const disallowed = robotsDisallowed(await get(`${SEREBII_SITE}/robots.txt`));
  const pages: Record<string, string> = {};
  for (const page of Object.keys(SEREBII_PAGES) as SerebiiPage[]) {
    if (disallowed.some(prefix => SEREBII_PAGES[page].startsWith(prefix))) throw new Error(`Serebii robots.txt disallows ${SEREBII_PAGES[page]}`);
    await sleep(delayMs);
    pages[page] = await get(serebiiUrl(page));
  }
  const placePages: Record<string, string> = {};
  for (const folder of PLACE_FOLDERS) {
    for (const slug of PLACE_PAGES[folder]) {
      const path = `/pokearth/${folder}/${slug}.shtml`;
      if (disallowed.some(prefix => path.startsWith(prefix))) throw new Error(`Serebii robots.txt disallows ${path}`);
      await sleep(delayMs);
      placePages[`${folder}/${slug}`] = await get(`${SEREBII_SITE}${path}`);
    }
  }
  const critPages: Record<string, string> = {};
  for (const slug of ARCEUS_CRIT_MOVES) {
    const path = arceusCritPath(slug);
    if (disallowed.some(prefix => path.startsWith(prefix))) throw new Error(`Serebii robots.txt disallows ${path}`);
    await sleep(delayMs);
    critPages[slug] = await get(`${SEREBII_SITE}${path}`);
  }
  const championsPages: Record<string, string> = {};
  for (const slug of parseChampionsIndex(pages['champions/pokemon']!, 'champions/pokemon')) {
    const path = championsSpeciesPath(slug);
    if (disallowed.some(prefix => path.startsWith(prefix))) throw new Error(`Serebii robots.txt disallows ${path}`);
    await sleep(delayMs);
    championsPages[slug] = await get(`${SEREBII_SITE}${path}`);
  }
  return extractSerebii(pages, now(), placePages, critPages, championsPages);
}

/** What Serebii says about being read by a program, as found by hand when the source was added (ADR 0005, 2026-12-10, batch C). */
const SEREBII_TERMS = {
  checked: '2026-12-12',
  url: 'https://www.serebii.net/robots.txt',
  finding: 'robots.txt disallows only /hidden/ranch/ and /crossword/, and the site has no terms page (the footer is a copyright notice and the privacy page says nothing on automated reading); the user decided to keep it, numbers only.',
};

/** Throws when a list the build reads is empty. */
function checkSerebiiExtract(value: SerebiiData): void {
  if (!value.arceus?.moves?.length || !value.arceus.mastery?.length) throw new Error('Serebii cache holds no Legends: Arceus lists');
  if (!value.heldItems?.bdsp?.length || !value.heldItems.sv?.length || !value.heldItems.swsh?.length) throw new Error('Serebii cache holds no wild held item lists');
  if (!value.arceus.crit?.length) throw new Error('Serebii cache holds no Legends: Arceus per-move pages');
  if (!value.champions?.moves?.length || !value.champions.updated?.length || !value.champions.species?.length) throw new Error('Serebii cache holds no Pokémon Champions pages');
  if (!value.za?.zones?.length || !value.arceus.outbreaks?.length) throw new Error('Serebii cache holds no zone lists');
  if (!value.places?.length || !value.placeVersions) throw new Error('Serebii cache holds no area pages');
}

export async function fetchSerebiiSource(deps: SerebiiDeps): Promise<{ value: SerebiiData; fetchedAt: string }> {
  const entry = await deps.cache.get('serebii', 'extract', `GET ${SEREBII_SITE} ${Object.keys(SEREBII_PAGES).join(',')} places:${PLACE_FOLDERS.map(f => PLACE_PAGES[f].length).join('+')} crit:${ARCEUS_CRIT_MOVES.length} champions:species`, null, async () =>
    JSON.stringify(await (deps.fetchSerebii ?? (() => fetchSerebiiPages()))()),
  );
  const value = JSON.parse(entry.body) as SerebiiData;
  if (value.arceus && !value.arceus.effects) {
    const effects = await deps.cache.get('serebii', 'effects', `GET ${SEREBII_SITE} ${SEREBII_EFFECT_PAGES.join(',')} v1`, null, async () => JSON.stringify(await fetchArceusEffects()));
    value.arceus.effects = JSON.parse(effects.body) as ArceusReading[];
    value.pages['arceus/effects'] = pageHash(value.arceus.effects);
  }
  if (value.arceus && !value.arceus.styles) {
    // The mastery page's style values have an entry of their own, so reading them does not change the extract's cache key and refetch every page.
    const styles = await deps.cache.get('serebii', 'styles', `GET ${SEREBII_SITE}${SEREBII_PAGES['arceus/movemastery']} styles v2`, null, async () => JSON.stringify(await (deps.fetchStyles ?? (() => fetchSerebiiStyles()))()));
    value.arceus.styles = JSON.parse(styles.body) as SerebiiStyleRow[];
    if (!value.arceus.styles.length) throw new Error('Serebii cache holds no move mastery style tables');
    value.pages['arceus/styles'] = pageHash(value.arceus.styles);
  }
  if (value.arceus && !value.arceus.moveEffects) {
    const rows = await deps.cache.get('serebii', 'move-effects', `GET ${SEREBII_SITE} crit:${ARCEUS_CRIT_MOVES.length} move effects v3`, null, async () => JSON.stringify(await (deps.fetchMoveEffects ?? (() => fetchSerebiiMoveEffects()))()));
    value.arceus.moveEffects = JSON.parse(rows.body) as SerebiiEffectRow[];
    if (!value.arceus.moveEffects.length) throw new Error('Serebii cache holds no Legends: Arceus move effects');
    value.pages['arceus/moveeffects'] = pageHash(value.arceus.moveEffects);
  }
  checkSerebiiExtract(value);
  let fetchedAt = entry.fetchedAt;
  if (!value.arceus.drops?.rows?.length || !value.arceus.drops.tiers?.length) {
    // The items carried page has an entry of its own, so reading it does not change the extract's cache key and refetch every page.
    const drops = await deps.cache.get('serebii', 'drops', `GET ${SEREBII_SITE}${DROPS_PAGE}`, null, async () => JSON.stringify(await (deps.fetchDrops ?? (() => fetchSerebiiDrops()))()));
    value.arceus.drops = JSON.parse(drops.body) as SerebiiDrops;
    if (!value.arceus.drops.rows?.length || !value.arceus.drops.tiers?.length) throw new Error('Serebii cache holds no items carried page');
    fetchedAt = drops.fetchedAt > fetchedAt ? drops.fetchedAt : fetchedAt;
  }
  value.pages = Object.fromEntries(Object.entries({ ...value.pages, 'arceus/itemscarried': pageHash(value.arceus.drops) }).sort(([a], [b]) => (a < b ? -1 : 1)));
  return { value, fetchedAt };
}

export const serebiiAdapter = sourceAdapter({
  refresh: 'serebii',
  seed: 'rawSerebii',
  fixture: 'serebii',
  fetch: cache => fetchSerebiiSource({ cache }),
  check: checkSerebiiExtract,
  /**
   * Serebii's Legends: Arceus move pages, read as web pages on `retrieved` (ticket 106). A web page has no commit, so the pin is the SHA-256 of each page's
   * extracted numbers. The pages themselves are not kept. `terms` is what the site says about reading it, as found on `checked`.
   */
  record: ({ value }: Fetched<SerebiiData>) => ({ site: value.site, retrieved: value.retrieved, terms: SEREBII_TERMS, pages: sortKeys(value.pages) }),
});
