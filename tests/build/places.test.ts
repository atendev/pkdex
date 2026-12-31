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
  tables: { places: {}, dlc: {}, regions: {} },
  locations: { 'los-platos': { name: 'Los Platos', region: 'paldea' }, 'lumiose-city': { name: 'Lumiose City', region: 'kalos' } },
  items: new Set(['potion', 'great-ball', 'ultra-ball', 'ether', 'tm47', 'red-canari-plush-lv-1']),
  aliases: {},
  versionGroups: { 'scarlet-violet': { generation: 9, versions: ['scarlet', 'violet'] }, 'legends-za': { generation: 9, versions: ['legends-za'] } },
  screws,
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
