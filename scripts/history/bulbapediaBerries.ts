const fail = (where: string, why: string): never => { throw new Error(`Bulbapedia ${where}: ${why}`); };

/** `yield` and `yield8` are both here: two pages mistype the second as the first, which `buildBerries` corrects from a table. */
const RANGE_PARAMS = new Set(['yield3', 'yield4', 'yield5', 'yieldXY', 'yieldORAS', 'yield8', 'yield']);
const NUMBER_PARAMS = new Set([
  'growth3', 'growth4', 'drain4', 'growth5', 'growthXY', 'waterXY', 'weedXY', 'pestXY', 'growthORAS', 'growth7', 'yield7-1', 'yield7-2', 'yield7-3', 'growth8',
]);
const TEXT_PARAMS = new Set(['name', 'article', 'pestXY_species', 'mutationXY']);

export interface BerryFlavorRow {
  /** The wiki's generation label, such as `IV/VIII`. */
  games: string;
  /** Spicy, dry, sweet, bitter and sour. */
  flavors: number[];
  smoothness?: number;
}

export interface BerryPage {
  /** The `BerryGrowth` parameters by the wiki's names. A yield is `[min, max]`. */
  growth?: Record<string, number | [number, number]>;
  /** The species name of the X and Y pest. */
  pest?: string;
  /** The X and Y mutation this Berry is a parent of, as Berry names without "Berry". */
  mutation?: { with: string; into: string };
  flavorRows: BerryFlavorRow[];
  /** Sweet, spicy, sour, bitter and fresh. */
  donut?: { flavors: number[]; levelBoost: number; calories: number };
  curryRarity?: number;
  /** The Legends: Z-A sell price. */
  zaSellPrice?: number;
}

const numberOf = (text: string, where: string): number => (/^\d+(\.\d+)?$/.test(text) ? Number(text) : fail(where, `${JSON.stringify(text)} is not a number`));

/** The `|`-separated parts of a template, keeping the `|` inside `[[ ]]` whole. */
const parts = (body: string) => body.split(/\|(?![^[\]]*\]\])/).map(p => p.trim());

function growthOf(body: string, where: string): Pick<BerryPage, 'growth' | 'pest' | 'mutation'> {
  const growth: Record<string, number | [number, number]> = {};
  const text: Record<string, string> = {};
  for (const part of parts(body)) {
    if (!part) continue;
    const at = part.indexOf('=');
    const key = part.slice(0, at).trim();
    const value = part.slice(at + 1).trim();
    if (!value) continue;
    const here = `${where} ${key}`;
    if (TEXT_PARAMS.has(key)) text[key] = value;
    else if (NUMBER_PARAMS.has(key)) growth[key] = numberOf(value, here);
    else if (RANGE_PARAMS.has(key)) {
      const [min, max = min] = value.split(/[-–]/);
      growth[key] = [numberOf(min!, here), numberOf(max!, here)];
    } else fail(where, `BerryGrowth has the unknown parameter ${key}`);
  }
  let mutation: BerryPage['mutation'];
  if (text.mutationXY) {
    const berries = [...text.mutationXY.matchAll(/\[\[([A-Za-z]+) Berry(?:\|[^\]]*)?\]\]/g)].map(m => m[1]!);
    if (berries.length !== 2) fail(where, `the mutation names ${berries.length} other Berries, not a partner and a result`);
    mutation = { with: berries[0]!, into: berries[1]! };
  }
  return { growth, ...(text.pestXY_species ? { pest: text.pestXY_species } : {}), ...(mutation ? { mutation } : {}) };
}

/** A Berry page read into numbers and join keys. */
export function extractBerryPage(wikitext: string, where: string): BerryPage {
  const flavorRows = [...wikitext.matchAll(/\{\{ItemInfobox\/FlavorRow\|([^}]*)\}\}/g)].map(m => {
    const [games, ...cells] = parts(m[1]!);
    const [smoothness] = cells.slice(5, 6);
    return {
      games: games!,
      flavors: cells.slice(0, 5).map(c => numberOf(c, `${where} flavor row ${games}`)),
      ...(smoothness && smoothness !== '-' ? { smoothness: numberOf(smoothness, `${where} smoothness`) } : {}),
    };
  });
  const za = /\{\{ItemInfobox\/ZAFlavorRow\|([^}]*)\}\}/.exec(wikitext)?.[1];
  const donut = za === undefined ? undefined : parts(za).slice(0, 7).map(c => numberOf(c, `${where} donut row`));
  const rarity = /\{\{BerryIngredient\/Curry\|[^}]*\brarity=(\d+)/.exec(wikitext)?.[1];
  const growth = /\{\{BerryGrowth\b([\s\S]*?)\n\}\}/.exec(wikitext)?.[1] ?? /\{\{BerryGrowth\b([^}]*)\}\}/.exec(wikitext)?.[1];
  const zaSell = /\{\{ItemPrice\|\{\{gameabbrev9\|ZA\}\}\|[^|]*\|\{\{p[Dd]ollar\}\}(\d+)\}\}/.exec(wikitext)?.[1];
  return {
    ...(zaSell ? { zaSellPrice: Number(zaSell) } : {}),
    ...(growth === undefined ? {} : growthOf(growth, where)),
    flavorRows,
    ...(donut ? { donut: { flavors: donut.slice(0, 5), levelBoost: donut[5]!, calories: donut[6]! } } : {}),
    ...(rarity ? { curryRarity: Number(rarity) } : {}),
  };
}

export interface FarmCrop {
  /** The item's name, or `Mint` for any Mint. */
  item: string;
  min: number;
  max: number;
}

export interface FarmHarvestRow {
  name: string;
  cost: number;
  pokemonToCatch: number;
  /** The number of the request that unlocks the harvest. */
  request?: number;
  crops: FarmCrop[];
  bumperCrops?: FarmCrop[];
}

const cropsOf = (cell: string, where: string): FarmCrop[] => cell.split('<br>').filter(c => c.trim()).map(crop => {
  const item = /(?:\[\[|\{\{i\|)([^\]|}]+)(?:\]\]|\}\})/.exec(crop)?.[1];
  const count = /×(\d+)-(\d+)/.exec(crop);
  if (!item || !count) fail(where, 'a crop has no item or count');
  return { item: item!, min: Number(count![1]), max: Number(count![2]) };
});

/** The table of the Farm section on the Jubilife Village page. */
export function extractFarm(wikitext: string, where: string, harvests = 7): FarmHarvestRow[] {
  const table = /\n?===Farm===[\s\S]*?\n\|\}/.exec(wikitext.replace(/<!--[\s\S]*?-->/g, ''))?.[0] ?? fail(where, 'has no Farm table');
  const rows = table.split(/\n\|-[^\n]*/).flatMap(chunk => {
    const cells = chunk.split('\n').filter(line => line.startsWith('|') && line !== '|}').map(line => line.slice(1).replace(/^\s*style="[^"]*"\s*\|/, '').trim());
    return cells.length === 6 ? [cells] : [];
  });
  if (rows.length !== harvests) fail(where, `${rows.length} harvest rows read, not ${harvests}`);
  return rows.map(([name, cost, regular, bumper, unlock, caught]) => {
    const at = `${where} ${name}`;
    const request = /^Request (\d+):/.exec(unlock!)?.[1];
    if (!request && unlock !== 'Available from beginning') fail(at, 'has an unknown requirement');
    const bumperCrops = cropsOf(bumper!, at);
    return {
      name: name!,
      cost: numberOf(cost!.replace('{{PDollar}}', '').replace(/,/g, ''), at),
      pokemonToCatch: numberOf(caught!, at),
      ...(request ? { request: Number(request) } : {}),
      crops: cropsOf(regular!, at),
      ...(bumperCrops.length > 0 ? { bumperCrops } : {}),
    };
  });
}

/** The curry rarity table of the `Berry` page: each Berry name, without "Berry", to its rarity. */
export function extractCurryTable(wikitext: string, where: string, berries = 53): Record<string, number> {
  const table = /\n! style="[^"]*" \| Rarity[\s\S]*?\n\|\}/.exec(wikitext)?.[0] ?? fail(where, 'has no curry rarity table');
  const out: Record<string, number> = {};
  for (const row of table.split(/\n\|-[^\n]*/)) {
    const rarity = /\n\|(?: style="[^"]*" \|)? *(\d+)\n/.exec(row)?.[1];
    if (rarity === undefined) continue;
    for (const m of row.matchAll(/\{\{b\|([A-Za-z]+)\}\}/g)) out[m[1]!] = Number(rarity);
  }
  if (Object.keys(out).length !== berries) fail(where, `the curry table lists ${Object.keys(out).length} Berries, not ${berries}`);
  return out;
}
