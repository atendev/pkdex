// Usage: bun run coverage.ts <items.json>  (PokeAPI GraphQL dump, see README.md)
import { Dex } from '@pkmn/dex';
import { readFileSync } from 'node:fs';

const slug = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const tally = (xs: string[]) => Object.entries(xs.reduce<Record<string, number>>((a, x) => ((a[x] = (a[x] ?? 0) + 1), a), {})).sort((a, b) => b[1] - a[1]);

const api: any[] = JSON.parse(readFileSync(process.argv[2], 'utf8')).data.item;
const byName = new Map(api.map((r) => [r.name, r]));
const where = (r: any) => `${r.itemcategory?.itempocket?.name}/${r.itemcategory?.name}`;

console.log('pockets', JSON.stringify(tally(api.map((r) => r.itemcategory?.itempocket?.name ?? '-'))));
console.log('categories', tally(api.map((r) => r.itemcategory?.name ?? '-')).map(([k, n]) => `${k}:${n}`).join(' '));
console.log('attributes', JSON.stringify(tally(api.flatMap((r) => r.itemattributemaps.map((m: any) => m.itemattribute.name)))));

const pk = Dex.forGen(9).items.all().filter((i) => i.isNonstandard !== 'CAP' && i.isNonstandard !== 'Custom' && i.num > 0);
const flags: [string, (i: any) => boolean][] = [
  ['megaStone', (i) => !!i.megaStone], ['isBerry', (i) => !!i.isBerry], ['isPokeball', (i) => !!i.isPokeball],
  ['isGem', (i) => !!i.isGem], ['zMove', (i) => !!i.zMove], ['onPlate', (i) => !!i.onPlate], ['onMemory', (i) => !!i.onMemory],
  ['onDrive', (i) => !!i.onDrive], ['naturalGift', (i) => !!i.naturalGift], ['fling', (i) => !!i.fling],
  ['boosts', (i) => !!i.boosts], ['ignoreKlutz', (i) => !!i.ignoreKlutz],
];
for (const [name, test] of flags) {
  const hit = pk.filter(test);
  const found = hit.map((i) => byName.get(slug(i.name))).filter(Boolean);
  console.log(`\n@pkmn ${name}: ${hit.length} items, ${found.length} slug-matched`);
  console.log('  pocket/category', JSON.stringify(tally(found.map(where))));
}
for (const [label, test] of [['pocket berries', (r: any) => r.itemcategory?.itempocket?.name === 'berries'], ['pocket pokeballs', (r: any) => r.itemcategory?.itempocket?.name === 'pokeballs']] as const) {
  const rows = api.filter(test);
  const pkSlugs = new Map(pk.map((i) => [slug(i.name), i]));
  const notFlagged = rows.filter((r) => { const i = pkSlugs.get(r.name); return i && !(label.includes('berr') ? i.isBerry : i.isPokeball); });
  console.log(`\n${label}: ${rows.length} rows, @pkmn-matched but not flagged: ${notFlagged.map((r) => r.name).join(' ') || 'none'}`);
}

const typed = pk.filter((i: any) => i.onPlate || i.onMemory || i.onDrive || i.zMoveType);
const users = pk.filter((i: any) => i.itemUser?.length);
console.log(`\n@pkmn items with a type source: ${typed.length} | with itemUser: ${users.length}, of which mega stones: ${users.filter((i: any) => i.megaStone).length}, Z-crystals: ${users.filter((i: any) => i.zMove).length}`);
console.log('PokeAPI categories present among today\'s table keys:', ['rare-candy', 'fossils', 'incense', 'sport-balls', 'drives'].map((c) => `${c}:${api.some((r) => r.itemcategory?.name === c)}`).join(' '));
console.log('all-machines rows outside the machines pocket', api.filter((r) => r.itemcategory?.name === 'all-machines' && r.itemcategory?.itempocket?.name !== 'machines').length, '| machines pocket rows outside all-machines', api.filter((r) => r.itemcategory?.itempocket?.name === 'machines' && r.itemcategory?.name !== 'all-machines').length);
console.log('machines pocket rows', api.filter((r) => r.itemcategory?.itempocket?.name === 'machines').length, '| all-machines rows', api.filter((r) => r.itemcategory?.name === 'all-machines').length);
