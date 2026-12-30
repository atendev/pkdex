import { describe, expect, test } from 'bun:test';
import { extractBerryPage, extractFarm } from '../../scripts/history/bulbapediaBerries';

const ORAN = `{{ItemInfobox/FlavorRow|III|10|10|10|10|10|20}}
{{ItemInfobox/FlavorRow|IV/VIII|10|10|0|10|10|20}}
{{ItemInfobox/ZAFlavorRow|0|5|5|5|5|1|60|bottom}}
{{BerryIngredient/Curry|name=Oran|rarity=1|type=Poison|points=2}}
{{BerryGrowth
|name=Oran|article=An
|growth3=12|yield3=2-3
|growth4=16|yield4=2-5|drain4=15
|yield5=4-5
|growthXY=24|yieldXY=4-15|waterXY=1|weedXY=2|pestXY=3|pestXY_species=Volbeat|mutationXY=If grown next to each other, an Oran Berry and a [[Pecha Berry]] may [[Berry fields (Kalos)#Mutation|mutate]] into a [[Qualot Berry]].
|growthORAS=16|yieldORAS=4-20
|growth7=24|yield7-1=4|yield7-2=8|yield7-3=12
|growth8=16|yield=2-5
}}`;

describe('extractBerryPage', () => {
  test('reads growth numbers, flavor rows, donut values, curry rarity and the XY mutation', () => {
    expect(extractBerryPage(ORAN, 'Oran Berry')).toEqual({
      growth: {
        growth3: 12, yield3: [2, 3], growth4: 16, yield4: [2, 5], drain4: 15, yield5: [4, 5],
        growthXY: 24, yieldXY: [4, 15], waterXY: 1, weedXY: 2, pestXY: 3, growthORAS: 16, yieldORAS: [4, 20],
        growth7: 24, 'yield7-1': 4, 'yield7-2': 8, 'yield7-3': 12, growth8: 16, yield: [2, 5],
      },
      pest: 'Volbeat',
      mutation: { with: 'Pecha', into: 'Qualot' },
      flavorRows: [
        { games: 'III', flavors: [10, 10, 10, 10, 10], smoothness: 20 },
        { games: 'IV/VIII', flavors: [10, 10, 0, 10, 10], smoothness: 20 },
      ],
      donut: { flavors: [0, 5, 5, 5, 5], levelBoost: 1, calories: 60 },
      curryRarity: 1,
    });
  });

  test('a row without smoothness has none', () => {
    expect(extractBerryPage('{{ItemInfobox/FlavorRow|VIII|30|30|10|10|10|-|bottom}}', 'Kee Berry').flavorRows)
      .toEqual([{ games: 'VIII', flavors: [30, 30, 10, 10, 10] }]);
  });

  test('a growth parameter it does not know is an error', () => {
    expect(() => extractBerryPage('{{BerryGrowth\n|name=Kee\n|growthNew=4\n}}', 'Kee Berry')).toThrow('growthNew');
  });
});

const row = (cells: string[]) => `|- style="background:#fff"\n${cells.map(c => `| ${c}`).join('\n')}\n`;
const FARM = `===Farm===
{| class="roundy sortable"
|- style="background-color:#000"
! Harvest
${row(['Berry (usual)', '{{PDollar}}3,000', '{{Bag/s|Oran Berry|LA}} [[Oran Berry]] ×0-2<br>{{Bag/s|Razz Berry|LA}} [[Razz Berry]] ×2-4', '{{Bag/s|Lum Berry|LA}} [[Lum Berry]] ×0-4', 'Request 42: "Help Wanted: Watering the Fields"', '14'])}${row(['Apricorn', '{{PDollar}}500', '{{Bag/s|Apricorn|LA|Apricorn (item)}} {{i|Apricorn}} ×32-33', '', 'Available from beginning', '8'])}${row(['style="{{roundybl|5px}}" | Mint', '{{PDollar}}10,000', '{{Bag/s|Timid Mint|LA}} Any [[Mint]] ×3-6', '', 'Request 60: "x"', 'style="{{roundybr|5px}}" | 20'])}|}
===Floaro Main Street===`;

describe('extractFarm', () => {
  test('reads each harvest with its cost, request and crops', () => {
    expect(extractFarm(FARM, 'Jubilife Village', 3)).toEqual([
      { name: 'Berry (usual)', cost: 3000, pokemonToCatch: 14, request: 42, crops: [{ item: 'Oran Berry', min: 0, max: 2 }, { item: 'Razz Berry', min: 2, max: 4 }], bumperCrops: [{ item: 'Lum Berry', min: 0, max: 4 }] },
      { name: 'Apricorn', cost: 500, pokemonToCatch: 8, crops: [{ item: 'Apricorn', min: 32, max: 33 }] },
      { name: 'Mint', cost: 10000, pokemonToCatch: 20, request: 60, crops: [{ item: 'Mint', min: 3, max: 6 }] },
    ]);
  });

  test('a table with another number of harvests is an error', () => {
    expect(() => extractFarm(FARM, 'Jubilife Village', 7)).toThrow('3 harvest rows');
  });
});
