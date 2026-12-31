/** Turns the shop tables and item lists read from Bulbapedia into `Shop` and `ItemPickup` records, and the Pokédollar prices the shops show. */

import type { ShopLine, ShopTable, TitledPlacePage } from '../history/bulbapediaPlaces';
import type { ItemPickup, Shop, ShopStock } from '../../src/records';
import { idOf } from './trainers';

export interface PlaceTables {
  titles: readonly string[];
  /** Page title to the location it stands for, where the title and the page's infobox do not name it. */
  places: Readonly<Record<string, string>>;
  /** Page title to the DLC group whose area the page is. */
  dlc: Readonly<Record<string, string>>;
  /** Page title to its region, where neither the location nor the infobox gives one. */
  regions: Readonly<Record<string, string>>;
}

export interface PlaceInput {
  pages: readonly TitledPlacePage[];
  tables: Pick<PlaceTables, 'titles' | 'places' | 'dlc' | 'regions'>;
  locations: Readonly<Record<string, { name: string; region?: string }>>;
  items: ReadonlySet<string>;
  /** `data/aliases.json`: an older item name's id to the current one. */
  aliases: Readonly<Record<string, string>>;
  versionGroups: Readonly<Record<string, { generation: number; versions: readonly string[]; region?: string }>>;
  /** The Colorful Screw prices of za-textport, by item id. */
  screws: Readonly<Record<string, number>>;
  /** pret's Pokédollar prices, by version group and an item name in lower case without punctuation. They win over a shop table's. */
  pret: Readonly<Record<string, Readonly<Record<string, number>>>>;
}

export interface BuiltPlaces {
  shops: Record<string, Shop>;
  /** By item id. */
  pickups: Record<string, ItemPickup[]>;
  /** Pokédollar buy prices by version group and item id, only where every shop that shows one agrees. */
  prices: Record<string, Record<string, { buy: number }>>;
  /** What the pages hold and the records leave out, with how often. */
  leftovers: Record<string, number>;
}

/** The games of each region by generation. A shop or a row is held to these, so that "Generation III" in Kanto means FireRed and LeafGreen. */
const REGION_GAMES: Readonly<Record<string, Readonly<Record<number, readonly string[]>>>> = {
  kanto: { 1: ['red', 'blue', 'yellow'], 2: ['gold', 'silver', 'crystal'], 3: ['firered', 'leafgreen'], 4: ['heartgold', 'soulsilver'], 7: ['lets-go-pikachu', 'lets-go-eevee'] },
  johto: { 2: ['gold', 'silver', 'crystal'], 4: ['heartgold', 'soulsilver'] },
  hoenn: { 3: ['ruby', 'sapphire', 'emerald'], 6: ['omega-ruby', 'alpha-sapphire'] },
  orre: { 3: ['colosseum', 'xd'] },
  sinnoh: { 4: ['diamond', 'pearl', 'platinum'], 8: ['brilliant-diamond', 'shining-pearl'] },
  hisui: { 8: ['legends-arceus'] },
  unova: { 5: ['black', 'white', 'black-2', 'white-2'] },
  kalos: { 6: ['x', 'y'], 9: ['legends-za'] },
  alola: { 7: ['sun', 'moon', 'ultra-sun', 'ultra-moon'] },
  galar: { 8: ['sword', 'shield'] },
  paldea: { 9: ['scarlet', 'violet'] },
  sevii: { 3: ['firered', 'leafgreen'] },
};

const bare = (name: string) => idOf(name).replaceAll('-', '');

export const COLORFUL_SCREW_SHOP = 'racine-construction-colorful-screw-exchange';

export function buildPlaces({ pages, tables, locations, items, aliases, versionGroups, screws, pret }: PlaceInput): BuiltPlaces {
  const byBare = new Map([...Object.entries(aliases).map(([from, to]) => [bare(from), to] as const), ...[...items].map(id => [bare(id), id] as const)]);
  const item = (name: string): string | undefined => {
    const machine = /^(TM|HM|TR)0*(\d+)$/.exec(name);
    if (machine) return byBare.get(`${machine[1]!.toLowerCase()}${machine[2]!.padStart(2, '0')}`) ?? byBare.get(`${machine[1]!.toLowerCase()}${machine[2]!.padStart(3, '0')}`);
    return byBare.get(bare(name));
  };
  const byPlace = new Map(Object.keys(locations).map(id => [bare(id), id] as const));
  const byName = new Map(Object.entries(locations).map(([id, l]) => [bare(l.name), id] as const));
  const find = (name: string) => byPlace.get(bare(name)) ?? byName.get(bare(name)) ?? byPlace.get(bare(name.replace(/ Route (?=\d+$)/, ' Sea Route ')));
  // A page tells two places of one name apart by the region after it.
  const location = (name: string) => find(name) ?? find(name.replace(/^(.+) \((\w+)\)$/, '$2 $1'));
  const groupOf = new Map(Object.entries(versionGroups).flatMap(([id, g]) => g.versions.map(game => [game, id] as const)));

  // A page is stored without the space after a full stop, which would read as prose.
  const spaced = new Map(tables.titles.map(title => [title.replace(/([.!?]) /g, '$1'), title]));
  const leftovers: Record<string, number> = {};
  const skip = (why: string, count = 1) => { leftovers[why] = (leftovers[why] ?? 0) + count; };
  const shops: Record<string, Shop> = {};
  const rows = new Map<string, ItemPickup>();
  const seen = new Map<string, Map<string, Set<number>>>();
  const price = (group: string, id: string, value: number) => {
    const forGroup = seen.get(group) ?? seen.set(group, new Map()).get(group)!;
    (forGroup.get(id) ?? forGroup.set(id, new Set()).get(id)!).add(value);
  };

  /** The games a table's lines are for: the line's own note, else the sprite or heading, else the generation, held to the games of the page's region. */
  const shopGames = (line: ShopLine, table: ShopTable, region: string | undefined, at: string | undefined): string[] => {
    const here = region ? REGION_GAMES[region] : undefined;
    const all = here && Object.values(here).flat();
    const named = line.games ?? table.games;
    if (named) return all ? named.filter(game => all.includes(game)) : [...named];
    if (!here) return [];
    if (table.generations) return table.generations.flatMap(generation => [...(here[generation] ?? [])]);
    // Legends: Z-A is in Lumiose City alone, so a shop anywhere else in Kalos is X and Y's.
    const only = region === 'kalos' && at !== undefined && at !== 'lumiose-city' ? [here[6]!] : Object.values(here);
    return only.length === 1 ? [...only[0]!] : [];
  };

  for (const page of [...pages].sort((a, b) => (a.title < b.title ? -1 : 1))) {
    for (const [why, count] of Object.entries(page.skipped)) skip(why, count);
    const titled = tables.places[page.title] ?? location(page.title);
    const at = titled ?? page.within?.map(location).find(found => found !== undefined);
    const region = tables.regions[page.title] || (at && locations[at]?.region) || page.region
      || /\b(Kanto|Johto|Hoenn|Orre|Sinnoh|Unova|Kalos|Alola|Galar|Hisui|Paldea)\b/.exec(page.title)?.[1]!.toLowerCase();
    const dlc = tables.dlc[page.title];

    const title = spaced.get(page.title) ?? page.title;
    let ordinal = 0;
    for (const table of page.shops) {
      const byGame = new Map<string, ShopStock[]>();
      for (const line of table.lines) {
        const id = item(line.item);
        if (id === undefined) { skip('shop line of something that is not a pkdex item'); continue; }
        const games = shopGames(line, table, region, at);
        if (games.length === 0) { skip('shop line whose games the page does not say'); continue; }
        for (const game of games) {
          const condition = line.gameConditions?.[game] ?? line.condition;
          const stock: ShopStock = {
            item: id as ShopStock['item'], price: line.price, currency: line.currency,
            ...(line.quantity && { quantity: line.quantity }),
            ...(condition && { condition }),
          };
          const held = byGame.get(game) ?? byGame.set(game, []).get(game)!;
          if (!held.some(other => JSON.stringify(other) === JSON.stringify(stock))) held.push(stock);
          if (line.currency === 'pokedollar' && !condition?.other && !line.quantity) price(dlc ?? groupOf.get(game)!, id, line.price);
        }
      }
      // Games that sell the same lines share one shop.
      const byStock = new Map<string, { games: string[]; stock: ShopStock[] }>();
      for (const [game, stock] of byGame) {
        const same = JSON.stringify(stock);
        (byStock.get(same) ?? byStock.set(same, { games: [], stock }).get(same)!).games.push(game);
      }
      for (const { games, stock } of byStock.values()) {
        const shop = `${idOf(title)}-${++ordinal}`;
        // A table named only for its generation says nothing the games do not.
        const counter = table.name?.replace(/\(?\bGenerations? [IVX]+\b\)?/, '').trim();
        const name = [titled ? undefined : title, counter].filter(Boolean).join(', ');
        shops[shop] = { id: shop, games: games as Shop['games'], ...(at && { location: at as Shop['location'] }), ...(name && { name }), stock };
      }
    }

    for (const row of page.items) {
      const id = item(row.item);
      if (id === undefined) { skip('item list row of something that is not a pkdex item'); continue; }
      if (at === undefined) { skip('item list row of a page that is no pkdex location'); continue; }
      for (const game of row.games) {
        const here = region ? REGION_GAMES[region] : undefined;
        if (here && !Object.values(here).flat().includes(game)) { skip('item list row of a game without the region'); continue; }
        const key = `${game}|${at}|${id}|${row.hidden ?? ''}`;
        const count = (row.count ?? 1) + (rows.get(key)?.count ?? (rows.has(key) ? 1 : 0));
        rows.set(key, {
          game: game as ItemPickup['game'], location: at as ItemPickup['location'], item: id as ItemPickup['item'],
          ...(count > 1 && { count }), ...(row.hidden && { hidden: true }),
        });
      }
    }
  }

  addScrewShop(shops, screws, location('racine-construction') ?? location('lumiose-city'));

  const pickups: Record<string, ItemPickup[]> = {};
  for (const [, row] of [...rows].sort(([a], [b]) => (a < b ? -1 : 1))) (pickups[row.item] ??= []).push(row);
  const prices: BuiltPlaces['prices'] = {};
  for (const [group, byItem] of seen) {
    for (const [id, values] of byItem) {
      if (values.size > 1) { skip('price left out because shops of one version group differ'); continue; }
      const shown = [...values][0]!;
      const own = pret[group]?.[bare(id)];
      if (own !== undefined && own !== shown) skip('shop price replaced by the one pret holds');
      (prices[group] ??= {})[id] = { buy: own ?? shown };
    }
  }
  return { shops, pickups, prices, leftovers };
}

/**
 * The Colorful Screw exchange. Bulbapedia has no table of it, so za-textport's prices are its stock. A Colorful Screw price a page does show has to
 * be the one za-textport holds.
 */
function addScrewShop(shops: Record<string, Shop>, screws: Readonly<Record<string, number>>, location: string | undefined): void {
  const listed = new Set<string>();
  for (const shop of Object.values(shops)) {
    for (const stock of shop.stock.filter(s => s.currency === 'colorful-screw')) {
      if (screws[stock.item] !== stock.price) throw new Error(`shops: ${shop.id} asks ${stock.price} Colorful Screws for ${stock.item}, and za-textport ${screws[stock.item] ?? 'none'}`);
      listed.add(stock.item);
    }
  }
  const stock = Object.entries(screws)
    .filter(([id]) => !listed.has(id))
    .map(([id, price]): ShopStock => ({ item: id as ShopStock['item'], price, currency: 'colorful-screw' }));
  if (stock.length === 0) return;
  shops[COLORFUL_SCREW_SHOP] = {
    id: COLORFUL_SCREW_SHOP, games: ['legends-za'] as Shop['games'], ...(location && { location: location as Shop['location'] }),
    name: 'Colorful Screw Exchange', stock,
  };
}
