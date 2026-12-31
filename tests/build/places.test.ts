import { describe, expect, test } from 'bun:test';
import { buildPlaces, COLORFUL_SCREW_SHOP, type PlaceInput } from '../../scripts/build/places';
import { extractPlacePage, readShopNote, type TitledPlacePage } from '../../scripts/history/bulbapediaPlaces';

const WIKITEXT = `{{Infobox location
|region=Paldea
}}
==Poké Mart==
{{shop|Cashier}}
{{shoprow|{{shopitem|Potion|200|7=SV}}|{{shopitem|Great Ball|600|7=SV|note=<sup>1 {{color2|000|Badge}}</sup>}}}}
{{shoprow|{{shopitem|Ultra Ball|800|7=SV|note=<br>After the parade passes}}|{{shopitem|Poké Toy|1,000|7=SV}}}}
{{shopfooter}}
==Items==
{{itemlist|Potion SV|By the tree ''(hidden)''|Sc=yes|display=[[Potion]]}}
{{itemlist|Potion SV|On the beach ''(hidden)''|Sc=yes|display=[[Potion]] ×2}}
{{itemlist|Ether|From the woman at the gate|Sc=yes}}
{{itemlist|TM Normal SV|On a ledge|V=yes|display={{TM|047|Endure}}}}
`;

const page = (title: string, wikitext: string): TitledPlacePage => ({ title, ...extractPlacePage(wikitext) });

const input = (pages: TitledPlacePage[], screws: Record<string, number> = {}): PlaceInput => ({
  pages,
  tables: { titles: ['Mt. Moon'], places: {}, dlc: {}, regions: { 'Mt. Moon': 'paldea' } },
  locations: { 'los-platos': { name: 'Los Platos', region: 'paldea' }, 'lumiose-city': { name: 'Lumiose City', region: 'kalos' } },
  items: new Set(['potion', 'great-ball', 'ultra-ball', 'ether', 'tm47', 'red-canari-plush-lv-1']),
  aliases: {},
  versionGroups: { 'scarlet-violet': { generation: 9, versions: ['scarlet', 'violet'] }, 'legends-za': { generation: 9, versions: ['legends-za'] } },
  screws,
  pret: {},
});

describe('shops', () => {
  const built = buildPlaces(input([page('Los Platos', WIKITEXT)]));
  const [shop] = Object.values(built.shops);

  test('a page note never ships as a condition', () => {
    expect(shop!.stock.map(line => line.condition)).toEqual([undefined, { badges: 1 }, { other: true }]);
    expect(JSON.stringify(built.shops)).not.toContain('parade');
    expect(readShopNote('{{sup/7|USUM}}<br/><small>After 1 trial</small>')).toEqual({ games: ['ultra-sun', 'ultra-moon'], condition: { trials: 1 } });
    expect(readShopNote('&nbsp;×10')).toEqual({ quantity: 10 });
  });

  test('a shop is the table of one location in the games its sprites name', () => {
    expect(shop).toMatchObject({ id: 'los-platos-1', games: ['scarlet', 'violet'], location: 'los-platos', name: 'Cashier' });
  });

  test('a price is never worked out from another, and shops that differ give none', () => {
    expect(built.prices).toEqual({ 'scarlet-violet': { potion: { buy: 200 }, 'great-ball': { buy: 600 } } });
    const other = WIKITEXT.replace('|Potion|200|', '|Potion|300|');
    expect(buildPlaces(input([page('Los Platos', WIKITEXT), page('Los Platos East', other)])).prices['scarlet-violet']).toEqual({ 'great-ball': { buy: 600 } });
  });
});

describe('notes, gifts and recipes', () => {
  test('a condition named for one game holds in that game alone', () => {
    const wikitext = `{{shop|Cashier}}\n{{shopitem|Potion|200|7=SV|note=<br><small>{{gameabbrev9|SV}}: 1 {{color2|000|Badge}}</small>}}\n{{shopfooter}}\n`;
    expect(readShopNote('<br><small>{{gameabbrev5|BW}}: 10 {{color2|000|Badges}}</small>')).toEqual({ gameConditions: { black: { badges: 10 }, white: { badges: 10 } } });
    expect(readShopNote('<small>{{gameabbrev6|XY}}: 1 badge, {{gameabbrev6|ORAS}}: after the Pokédex</small>').gameConditions)
      .toEqual({ x: { badges: 1 }, y: { badges: 1 }, 'omega-ruby': { other: true }, 'alpha-sapphire': { other: true } });
    const line = extractPlacePage(wikitext).shops[0]!.lines[0]!;
    const shops = Object.values(buildPlaces(input([page('Los Platos', wikitext), ])).shops);
    expect(line.gameConditions).toEqual({ scarlet: { badges: 1 }, violet: { badges: 1 } });
    expect(shops.map(s => [s.games, s.stock[0]!.condition])).toEqual([[['scarlet', 'violet'], { badges: 1 }]]);
  });

  test('games that sell different lines get their own shop', () => {
    const table = { lines: [{ item: 'Potion', price: 200, currency: 'pokedollar' as const, gameConditions: { scarlet: { badges: 1 } } }], games: ['scarlet', 'violet'] };
    const shops = Object.values(buildPlaces(input([{ ...page('Los Platos', ''), shops: [table] }])).shops);
    expect(shops.map(s => [s.games, s.stock[0]!.condition])).toEqual([[['scarlet'], { badges: 1 }], [['violet'], undefined]]);
  });

  test.each([
    'Entrance; from Drayton after defeating Kieran', 'First floor, from a Scientist', 'Held by Rocky, an Onix the player can obtain in a trade',
    'Random prize for a win streak of 42 or more', '1F; obtained from a Sailor',
    'For winning 7 battles in a row', 'Exchanged for 10 Green Shards', '*From Ranger Brenda\n*From Ranger Claude',
  ])('%s is no ground row', description => {
    expect(extractPlacePage(`{{itemlist|Potion|${description}|Sc=yes}}`).items).toEqual([]);
  });

  test.each(['North from the entrance', 'On a cliff accessible from B1F', 'Behind the house, west of the path from Route 4',
    'Next to the door to the prize room', '*By the tree\n*From the man in the house'])('%s is a ground row', description => {
    expect(extractPlacePage(`{{itemlist|Potion|${description}|Sc=yes}}`).items).toHaveLength(1);
  });

  test('a randomly hidden item is hidden, and a recipe line names its recipe', () => {
    expect(extractPlacePage(`{{itemlist|Potion|Under the tree ''(randomly hidden)''|Sc=yes}}`).items[0]!.hidden).toBe(true);
    expect(extractPlacePage(`{{shop|Recipes}}\n{{shopitem|Recipe|1,000|display=Remedy}}\n{{shopfooter}}\n`).shops[0]!.lines[0]!.item).toBe('Recipe Remedy');
  });

  test('a price pret holds wins, and a title keeps its space', () => {
    const built = buildPlaces({ ...input([page('Mt.Moon', WIKITEXT)]), pret: { 'scarlet-violet': { greatball: 500 } } });
    expect(built.prices['scarlet-violet']).toEqual({ potion: { buy: 200 }, 'great-ball': { buy: 500 } });
    expect(Object.values(built.shops)[0]).toMatchObject({ id: 'mt-moon-1', name: 'Mt. Moon, Cashier' });
  });
});

describe('item pickups', () => {
  const { pickups, leftovers } = buildPlaces(input([page('Los Platos', WIKITEXT)]));

  test('equal rows merge into a count, and a gift is no row', () => {
    expect(pickups).toEqual({
      potion: [{ game: 'scarlet', location: 'los-platos', item: 'potion', count: 3, hidden: true }],
      tm47: [{ game: 'violet', location: 'los-platos', item: 'tm47' }],
    });
    expect(leftovers['gift, purchase, reward or berry tree']).toBe(1);
  });
});

describe('Colorful Screw prices', () => {
  const screws = { 'red-canari-plush-lv-1': 3 };
  const listed = (price: number) => page('Lumiose City', `==Exchange==\n{{shop|Exchange}}\n{{shopitem|Red Canari Plush Lv. 1|${price}|CS|7=ZA}}\n{{shopfooter}}\n`);

  test('za-textport is the stock where no page lists it', () => {
    expect(buildPlaces(input([], screws)).shops[COLORFUL_SCREW_SHOP]).toMatchObject({
      games: ['legends-za'], location: 'lumiose-city', stock: [{ item: 'red-canari-plush-lv-1', price: 3, currency: 'colorful-screw' }],
    });
  });

  test('za-textport checks a price a page lists', () => {
    const shop = (price: number) => ({ ...listed(0), shops: [{ lines: [{ item: 'Red Canari Plush Lv. 1', price, currency: 'colorful-screw' as const }], games: ['legends-za'] }] });
    expect(Object.keys(buildPlaces(input([shop(3)], screws)).shops)).toEqual(['lumiose-city-1']);
    expect(() => buildPlaces(input([shop(4)], screws))).toThrow('za-textport 3');
  });
});
