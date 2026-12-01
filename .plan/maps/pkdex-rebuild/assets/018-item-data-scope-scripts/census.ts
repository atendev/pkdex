// Usage: bun run census.ts <pokeapi-items.json>  (GraphQL dump, see README.md)
import { Dex } from '@pkmn/dex';
import { readFileSync } from 'node:fs';

const slug = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const api: any[] = JSON.parse(readFileSync(process.argv[2], 'utf8')).data.item;
const byName = new Map(api.map((r) => [r.name, r]));
const g9 = Dex.forGen(9);
const pk = g9.items.all().filter((i) => i.isNonstandard !== 'CAP' && i.isNonstandard !== 'Custom' && i.num > 0);
const tally = (xs: string[]) => Object.entries(xs.reduce<Record<string, number>>((a, x) => ((a[x] = (a[x] ?? 0) + 1), a), {})).sort((a, b) => b[1] - a[1]);

console.log('pokeapi items', api.length, '| @pkmn non-CAP items', pk.length);
console.log('@pkmn isNonstandard', JSON.stringify(tally(pk.map((i) => String(i.isNonstandard ?? 'standard')))));
const matched = pk.filter((i) => byName.has(slug(i.name)));
const unmatched = pk.filter((i) => !byName.has(slug(i.name)));
console.log('@pkmn matched by slug', matched.length, '| unmatched', unmatched.length);
console.log('unmatched:', unmatched.map((i) => `${slug(i.name)}${i.megaStone ? '[mega]' : ''}${i.isNonstandard ? '(' + i.isNonstandard + ')' : ''}`).join(' '));
const pkSlugs = new Set(pk.map((i) => slug(i.name)));
const apiOnly = api.filter((r) => !pkSlugs.has(r.name));
console.log('pokeapi rows with no @pkmn item', apiOnly.length);

console.log('\ncategories (pocket/category count, apiOnly count):');
const cats = tally(api.map((r) => `${r.itemcategory?.itempocket?.name ?? '-'}/${r.itemcategory?.name ?? 'NONE'}`));
const onlyCats = Object.fromEntries(tally(apiOnly.map((r) => `${r.itemcategory?.itempocket?.name ?? '-'}/${r.itemcategory?.name ?? 'NONE'}`)));
console.log(cats.map(([k, n]) => `${k} ${n}/${onlyCats[k] ?? 0}`).join('\n'));

const has = (r: any, k: string) => (Array.isArray(r[k]) ? r[k].length > 0 : r[k] != null);
const missing = (label: string, f: (r: any) => boolean) => {
  const rows = api.filter(f);
  console.log(`${label}: ${rows.length} (apiOnly ${rows.filter((r) => !pkSlugs.has(r.name)).length})`);
  return rows;
};
console.log('');
missing('no english name', (r) => !has(r, 'itemnames'));
const noFx = missing('no english effect text', (r) => !has(r, 'itemeffecttexts'));
console.log('  no-effect categories:', JSON.stringify(tally(noFx.map((r) => r.itemcategory?.name ?? 'NONE')).slice(0, 15)));
missing('no flavor text', (r) => !has(r, 'itemflavortexts'));
const noGi = missing('no game index', (r) => !has(r, 'itemgameindices'));
console.log('  no-game-index categories:', JSON.stringify(tally(noGi.map((r) => r.itemcategory?.name ?? 'NONE')).slice(0, 15)));
const noSprite = missing('no default sprite', (r) => !r.itemsprites?.[0]?.sprites?.default);
console.log('  ', noSprite.slice(0, 10).map((r) => r.name).join(' '));
missing('no attributes', (r) => !has(r, 'itemattributemaps'));
missing('no category', (r) => !r.itemcategory);
missing('has prices', (r) => r.itemprices_aggregate.aggregate.count > 0);
missing('is machine (machines rows)', (r) => r.machines_aggregate.aggregate.count > 0);
missing('held by some pokemon', (r) => r.pokemonitems_aggregate.aggregate.count > 0);
console.log('attributes', JSON.stringify(tally(api.flatMap((r) => r.itemattributemaps.map((m: any) => m.itemattribute.name)))));
console.log('fling effects', JSON.stringify(tally(api.filter((r) => r.itemflingeffect).map((r) => r.itemflingeffect.name))));

console.log('\nchecks:');
for (const n of ['peat-block', 'linking-cord', 'gimmighoul-coin', 'strawberry-sweet', 'love-sweet', 'ribbon-sweet', 'syrupy-apple', 'auspicious-armor', 'malicious-armor', 'galarica-cuff', 'black-augurite', 'scroll-of-darkness', 'metal-alloy', 'unremarkable-teacup', 'masterpiece-teacup', 'leaders-crest', 'thunder-stone', 'venusaurite', 'clefablite', 'firium-z', 'flame-plate', 'tm01', 'tm229', 'tr01', 'booster-energy'])
  console.log(n, byName.get(n)?.itemcategory?.name ?? 'ABSENT');
const megas = pk.filter((i) => i.megaStone);
console.log('\n@pkmn mega stones', megas.length, 'in pokeapi', megas.filter((i) => byName.has(slug(i.name))).length, 'categories', JSON.stringify(tally(megas.filter((i) => byName.has(slug(i.name))).map((i) => byName.get(slug(i.name)).itemcategory?.name))));
const zs = pk.filter((i) => i.zMove);
console.log('@pkmn z-crystals', zs.length, 'in pokeapi', zs.filter((i) => byName.has(slug(i.name))).length);
console.log('@pkmn no gen?', pk.filter((i) => !i.gen).length, '| fling', pk.filter((i) => i.fling).length, '| naturalGift', pk.filter((i) => i.naturalGift).length);
const flingDiff = matched.filter((i) => (i.fling?.basePower ?? null) !== (byName.get(slug(i.name)).fling_power ?? null));
console.log('fling power differs @pkmn vs pokeapi', flingDiff.length, flingDiff.slice(0, 12).map((i) => `${slug(i.name)}:${i.fling?.basePower ?? '-'}/${byName.get(slug(i.name)).fling_power ?? '-'}`).join(' '));
