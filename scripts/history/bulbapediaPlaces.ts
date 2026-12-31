import placePages from '../../tables/place-pages.json';
import type { ShopCondition, ShopCurrency } from '../schema/shops';
import type { BulbapediaPage } from './bulbapediaSource';
import { splitArguments, templates } from './wikiTemplates';

/** One stock line of a shop table. `games` is set only where the line's own note names games, `gameConditions` where the note gives some games a condition of their own. */
export interface ShopLine {
  item: string;
  price: number;
  currency: ShopCurrency;
  quantity?: number;
  condition?: ShopCondition;
  games?: string[];
  gameConditions?: Record<string, ShopCondition>;
}

/** One shop table. `games` and `generations` are what its headings and sprite arguments name. */
export interface ShopTable {
  name?: string;
  games?: string[];
  generations?: number[];
  lines: ShopLine[];
}

/** One item list row that lies on the ground: the description is read for `hidden` and for gifts, and is not kept. */
export interface ItemRow {
  item: string;
  games: string[];
  hidden?: true;
  count?: number;
}

export interface PlacePage {
  region?: string;
  /** The titles the infobox links to in its `location` line, nearest first. */
  within?: string[];
  shops: ShopTable[];
  items: ItemRow[];
  /** Rows that are not read, by reason. */
  skipped: Record<string, number>;
}

export interface TitledPlacePage extends PlacePage {
  title: string;
}

/** The game codes of `{{itemlist}}` parameters. */
const LIST_GAMES: Readonly<Record<string, string>> = {
  R: 'red', B: 'blue', Y: 'yellow', G: 'gold', S: 'silver', C: 'crystal', Ru: 'ruby', Sa: 'sapphire', E: 'emerald', FR: 'firered', LG: 'leafgreen',
  Colo: 'colosseum', XD: 'xd', D: 'diamond', P: 'pearl', Pt: 'platinum', HG: 'heartgold', SS: 'soulsilver', Bl: 'black', W: 'white', B2: 'black-2',
  W2: 'white-2', X: 'x', y: 'y', OR: 'omega-ruby', AS: 'alpha-sapphire', Su: 'sun', M: 'moon', US: 'ultra-sun', UM: 'ultra-moon',
  LP: 'lets-go-pikachu', LE: 'lets-go-eevee', Sw: 'sword', Sh: 'shield', BD: 'brilliant-diamond', SP: 'shining-pearl', LA: 'legends-arceus',
  Sc: 'scarlet', V: 'violet', ZA: 'legends-za',
};

const group = (...codes: string[]): string[] => codes.map(code => LIST_GAMES[code]!);

/** The short names of `{{sup/N|...}}`, headings and the shop sprite argument. */
const SHORT_GAMES: Readonly<Record<string, string[]>> = {
  RB: group('R', 'B'), RBY: group('R', 'B', 'Y'), Y: group('Y'), GS: group('G', 'S'), GSC: group('G', 'S', 'C'), C: group('C'),
  RS: group('Ru', 'Sa'), RSE: group('Ru', 'Sa', 'E'), E: group('E'), FRLG: group('FR', 'LG'), Colo: group('Colo'), XD: group('XD'),
  DP: group('D', 'P'), DPPt: group('D', 'P', 'Pt'), Pt: group('Pt'), HGSS: group('HG', 'SS'), BW: group('Bl', 'W'), B2W2: group('B2', 'W2'),
  XY: group('X', 'y'), ORAS: group('OR', 'AS'), SM: group('Su', 'M'), USUM: group('US', 'UM'), PE: group('LP', 'LE'), LGPE: group('LP', 'LE'),
  SwSh: group('Sw', 'Sh'), Sw: group('Sw'), Sh: group('Sh'), BDSP: group('BD', 'SP'), LA: group('LA'), SV: group('Sc', 'V'), ZA: group('ZA'),
  Champs: ['champions'],
};

/** The names a heading gives games, longest first so that a longer name is not read as a shorter one. */
const HEADING_GAMES: readonly (readonly [RegExp, string[]])[] = [
  [/Omega Ruby|Alpha Sapphire/, SHORT_GAMES.ORAS!], [/Ultra Sun|Ultra Moon/, SHORT_GAMES.USUM!], [/Brilliant Diamond|Shining Pearl/, SHORT_GAMES.BDSP!],
  [/FireRed|LeafGreen/, SHORT_GAMES.FRLG!], [/HeartGold|SoulSilver/, SHORT_GAMES.HGSS!], [/Black 2|White 2/, SHORT_GAMES.B2W2!],
  [/Black (and|&) White/, SHORT_GAMES.BW!], [/Sun (and|&) Moon/, SHORT_GAMES.SM!], [/Sword|Shield/, SHORT_GAMES.SwSh!],
  [/Let's Go/, SHORT_GAMES.PE!], [/Legends: Arceus/, SHORT_GAMES.LA!], [/Legends: Z-A|Mega Dimension/, SHORT_GAMES.ZA!], [/Scarlet|Violet/, SHORT_GAMES.SV!],
  [/Ruby (and|&) Sapphire/, SHORT_GAMES.RS!], [/Emerald/, SHORT_GAMES.E!], [/Diamond (and|&) Pearl/, SHORT_GAMES.DP!], [/Platinum/, SHORT_GAMES.Pt!],
  [/Gold (and|&) Silver/, SHORT_GAMES.GS!], [/\bCrystal\b(?! Pool)/, SHORT_GAMES.C!], [/Red (and|&) (Blue|Green)/, SHORT_GAMES.RB!], [/\bYellow\b/, SHORT_GAMES.Y!],
  [/\bX (and|&) Y\b/, SHORT_GAMES.XY!], [/Colosseum(?!\w)/, SHORT_GAMES.Colo!], [/\bXD\b/, SHORT_GAMES.XD!],
];

const CURRENCIES: Readonly<Record<string, ShopCurrency>> = {
  '': 'pokedollar', PD: 'pokedollar', C: 'coin', BP: 'battle-point', W: 'watt', BBP: 'blueberry-point', VP: 'victory-point', PC: 'poke-coupon',
};

const ROMAN: Readonly<Record<string, number>> = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9 };

/** A join key: a name with its markup removed, or nothing where what is left is not a short name. */
function key(text: string): string | undefined {
  const plain = text
    .replace(/\{\{(?:[^{}|]*\|)*([^{}|]*)\}\}/g, '$1')
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/'{2,}/g, '')
    .trim();
  const squeezed = plain.replace(/([.!?]) /g, '$1');
  return squeezed.length > 0 && squeezed.length <= 40 && !/[{}<>[\]|]/.test(squeezed) ? squeezed : undefined;
}

/** The games and generations a chain of headings names. */
export function headingScope(headings: readonly string[]): { games?: string[]; generations?: number[] } {
  const text = headings.join(' / ');
  const games = [...new Set(HEADING_GAMES.flatMap(([name, ids]) => (name.test(text) ? ids : [])))];
  if (games.length > 0) return { games };
  const generations = [...new Set([...text.matchAll(/Generations? ((?:(?:VIII|VII|VI|IV|V|IX|III|II|I)\b(?:, and |, | and )?)+)/g)]
    .flatMap(m => m[1]!.split(/[^IVX]+/).flatMap(roman => ROMAN[roman] ?? [])))];
  return generations.length > 0 ? { generations } : {};
}

/** The words of a note without their markup. */
const words = (note: string): string => note
  .replace(/\{\{(?:[^{}|]*\|)*([^{}|]*)\}\}/g, '$1')
  .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
  .replace(/<[^>]*>|&nbsp;/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

function readCondition(text: string): ShopCondition {
  const counted = /^(?:After )?(\d+) (badge|trial)s?$/i.exec(text);
  if (counted) return counted[2]!.toLowerCase() === 'badge' ? { badges: Number(counted[1]) } : { trials: Number(counted[1]) };
  const version = /^(?:Added in )?Ver(?:\.|sion) (\d+\.\d+\.\d+)$/.exec(text);
  if (version) return { gameVersion: version[1]! };
  if (/^Nat(?:\.|ional) (Poké)?Dex$/i.test(text)) return { nationalDex: true };
  if (/^Post-?game$/i.test(text)) return { postgame: true };
  return { other: true };
}

/**
 * What a line's note says: games, a quantity, or a condition. A note that is none of these is kept only as the fact that there is one.
 * "BW: 1 Badge" is a condition of Black and White alone, and leaves the line unconditional in the table's other games.
 */
export function readShopNote(note: string): Pick<ShopLine, 'games' | 'condition' | 'gameConditions' | 'quantity'> {
  const [lead = '', ...parts] = note.split(/\{\{gameabbrev\d\|([^{}|]+)\}\}\s*:/);
  if (parts.length > 0 && words(lead).replace(/[,;]/g, '') === '' && parts.every((part, i) => i % 2 === 1 || part in SHORT_GAMES)) {
    const gameConditions: Record<string, ShopCondition> = {};
    for (let i = 0; i < parts.length; i += 2) {
      const condition = readCondition(words(parts[i + 1]!).replace(/[,;]$/, '').trim());
      for (const game of SHORT_GAMES[parts[i]!]!) gameConditions[game] = condition;
    }
    return { gameConditions };
  }
  const games: string[] = [];
  let text = words(note.replace(/\{\{sup\/\d\|([^{}|]+)\}\}/g, (_, code: string) => { games.push(...(SHORT_GAMES[code] ?? [])); return ' '; }));
  const out: Pick<ShopLine, 'games' | 'condition' | 'quantity'> = games.length > 0 ? { games } : {};
  const quantity = /×\s?(\d+)/.exec(text);
  if (quantity) {
    out.quantity = Number(quantity[1]);
    text = text.replace(quantity[0], '').trim();
  }
  if (text !== '') out.condition = readCondition(text);
  return out;
}

/** What follows "from" where it says which way, not who. */
const DIRECTION = String.raw`(?:(?:the )?(?:far |very )?(?:north|south|east|west|top|bottom|left|right|upper|lower|middle|cent|front|back|rear|side|inside|outside|entrance|exit|above|below|other)\w*|Route \d|B?\d+F\b)`;

/** A description that says who hands the item over: "Entrance; from Drayton", "from a Scientist", "held by traded Togepi", "Random prize". */
const GIFT = new RegExp(String.raw`(?:^|[;,:] *)from (?!${DIRECTION})|\bfrom (?:a |an |the )?(?:male |female )?(?:[A-Z]\w+ )?(?:Scientist|Ranger|Trainer|Breeder|Grunt|Hiker|Backpacker|man|woman|boy|[Gg]irl|Maid)\b`, 'i');

/** A description of a row that is handed over, bought, won or grown, and so is not an item on the ground. */
const NOT_ON_THE_GROUND = /^(from|obtained|received?|reward|bought|sometimes|given|prize|after|trade|talk|randomly|once|upon|when|if the player|upgraded|achieve|by (talking|trading|showing))\b|\b(for winning|exchanged for|dropped by|if the player is talking)\b|\b(held by|prize(?! room)|win streak|souvenir|buyable|(obtained|retrieved) from)\b|\b(gives?|given|gifts?|rewards?|receiv\w*|bought|purchas\w*|sold|in exchange|as a prize|berry (tree|patch|pile|field|crop)s?)\b/i;

const NAME_SUFFIX = / (I{1,3}|IV|V|VI|VII|VIII|IX|BDSP|SV|ZA|LA|LGPE|PE|SwSh|SM|USUM|XY|ORAS|BW|HGSS|DPPt|DP|Pt|FRLG|RSE|E)$/;

/** The name of the item a row's template shows: a machine or a link in `display`, else the sprite name without the sprite's game. */
function rowItem(sprite: string, display: string | undefined): string | undefined {
  const machine = display && /\{\{(TM|HM|TR)\|(\d+)/i.exec(display);
  if (machine) return `${machine[1]!.toUpperCase()}${machine[2]}`;
  const linked = display && (/\[\[([^\]|#]+)/.exec(display)?.[1] ?? /\{\{[ie]\|([^{}|]+)/i.exec(display)?.[1]);
  const name = linked ?? sprite.replace(NAME_SUFFIX, '');
  return /^(none|unknown)$/i.test(name) ? undefined : key(name.replace(/ \(item\)$/i, ''));
}

export function extractPlacePage(wikitext: string): PlacePage {
  const text = wikitext.replace(/<!--[\s\S]*?-->/g, '');
  const page: PlacePage = { shops: [], items: [], skipped: {} };
  const skip = (why: string) => { page.skipped[why] = (page.skipped[why] ?? 0) + 1; };
  const region = /^\|\s*region\s*=\s*(?:\{\{[^{}|]*\|)?\[*([A-Za-z]+)/m.exec(text)?.[1];
  if (region) page.region = region.toLowerCase();
  const within = [...(/^\|\s*location\s*=(.*)$/m.exec(text)?.[1] ?? '').matchAll(/\[\[([^\]|#]+)|\{\{(?:rt|safari)\|(\d+)\|(\w+)/g)]
    .flatMap(m => key(m[1] ?? `${m[3]} Route ${m[2]}`) ?? []);
  if (within.length > 0) page.within = within;

  // A table no heading places in a game is in the games the page's infobox names, if it names any.
  const infobox = headingScope([...text.matchAll(/^\|\s*(?:games?|generation)\s*=.*$/gm)].map(m => m[0].replace(/\{\{gen\|([IVX]+)\}\}/g, 'Generation $1')));

  const headings: [number, string][] = [];
  let table: ShopTable | undefined;
  let added: string | undefined;
  for (const line of text.split('\n')) {
    const heading = /^(=+)\s*(.*?)\s*\1\s*$/.exec(line);
    if (heading) {
      const level = heading[1]!.length;
      while (headings.length > 0 && headings.at(-1)![0] >= level) headings.pop();
      headings.push([level, heading[2]!]);
      table = undefined;
      added = undefined;
      continue;
    }
    for (const opened of templates(line, 'shop')) {
      const title = splitArguments(opened)[0] ?? '';
      added = /Added in Ver(?:\.|sion) (\d+\.\d+\.\d+)/.exec(title)?.[1];
      const name = added ? undefined : key(title);
      table = { ...(name && { name }), ...headingScope([...headings.map(h => h[1]), title]), lines: [] };
      page.shops.push(table);
    }
    added = /^!.*Added in Ver(?:\.|sion) (\d+\.\d+\.\d+)/.exec(line)?.[1] ?? added;
    if (!table) continue;
    for (const body of templates(line, 'shopitem')) {
      const positional: string[] = [];
      const named = new Map<string, string>();
      for (const argument of splitArguments(body)) {
        const pair = /^([A-Za-z0-9]+)\s*=([\s\S]*)$/.exec(argument);
        if (pair) named.set(pair[1]!, pair[2]!.trim());
        else positional.push(argument);
      }
      const [rawName = '', rawPrice = '', rawCurrency = ''] = positional;
      // A recipe's line is named only "Recipe", and its `display` says of what.
      const item = key(rawName === 'Recipe' && named.has('display') ? `Recipe ${named.get('display')}` : rawName.replace(/ \(item\)$/i, ''));
      const price = /^\d{1,3}(,?\d{3})*$/.test(rawPrice) ? Number(rawPrice.replaceAll(',', '')) : undefined;
      const currency = CURRENCIES[rawCurrency];
      if (item === undefined || price === undefined) { skip('shop line without a plain item and price'); continue; }
      if (currency === undefined) { skip(`shop line in the currency ${key(rawCurrency) ?? '?'}`); continue; }
      const note = readShopNote(named.get('note') ?? '');
      const sprite = SHORT_GAMES[named.get('7') ?? ''];
      if (sprite && !table.games) table.games = sprite;
      table.lines.push({ item, price, currency, ...note, ...(added && { condition: { gameVersion: added, ...note.condition } }) });
    }
    if (line.includes('{{shopfooter')) table = undefined;
  }
  page.shops = page.shops.filter(shop => shop.lines.length > 0);
  for (const shop of page.shops) if (!shop.games && !shop.generations) Object.assign(shop, infobox);

  for (const [name, alternatives] of [['[Ii]temlist', false], ['[Ii]temlist/\\d+', true]] as const) {
    for (const body of templates(text, name)) {
      if (alternatives) { skip('row of several items, one of which appears'); continue; }
      const positional: string[] = [];
      const games: string[] = [];
      let display: string | undefined;
      for (const argument of splitArguments(body)) {
        const pair = /^([A-Za-z0-9]+)\s*=([\s\S]*)$/.exec(argument);
        if (!pair) positional.push(argument);
        else if (pair[1] === 'display') display = pair[2]!.trim();
        else if (LIST_GAMES[pair[1]!] && pair[2]!.trim() === 'yes') games.push(LIST_GAMES[pair[1]!]!);
      }
      const [sprite = '', description = ''] = positional;
      const item = rowItem(sprite, display);
      const plain = description.replace(/\{\{(?:[^{}|]*\|)*([^{}|]*)\}\}/g, '$1').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').trim();
      // A row of several spots, one to a bullet, lies on the ground if any of them does.
      const spots = plain.split(/(?:^|\n)\s*\*+/).map(spot => spot.trim()).filter(Boolean);
      if (spots.length > 0 && spots.every(spot => NOT_ON_THE_GROUND.test(spot) || GIFT.test(spot))) { skip('gift, purchase, reward or berry tree'); continue; }
      if (item === undefined) { skip('row without an item'); continue; }
      if (games.length === 0) { skip('row without a game'); continue; }
      const count = /×\s?(\d+)/.exec(display ?? '')?.[1];
      page.items.push({ item, games, ...(/\([^()]*\bhidden\b[^()]*\)|''hidden''/i.test(plain) && { hidden: true as const }), ...(count && { count: Number(count) }) });
    }
  }
  return page;
}

export const PLACE_PAGE_PREFIX = 'places-';
const PAGES_PER_ENTRY = 100;

export const PLACE_PAGE_IDS: readonly string[] = Array.from({ length: Math.ceil(placePages.titles.length / PAGES_PER_ENTRY) }, (_, i) => `${PLACE_PAGE_PREFIX}${i + 1}`);

export const PLACE_PAGES: Readonly<Record<string, BulbapediaPage>> = Object.fromEntries(PLACE_PAGE_IDS.map((id, i) => [id, {
  title: `Place pages ${i + 1}`,
  titles: placePages.titles.slice(i * PAGES_PER_ENTRY, (i + 1) * PAGES_PER_ENTRY),
  version: 1,
  extract: (wikitext: string) => extractPlacePage(wikitext),
  extractMembers: (pages: readonly { title: string; wikitext: string }[]): TitledPlacePage[] => pages.flatMap(page => {
    const read = extractPlacePage(page.wikitext);
    // A title with a full stop, such as "Mt. Moon", would read as a sentence to the check for prose.
    return read.shops.length > 0 || read.items.length > 0 || Object.keys(read.skipped).length > 0 ? [{ title: page.title.replace(/([.!?]) /g, '$1'), ...read }] : [];
  }),
}]));
