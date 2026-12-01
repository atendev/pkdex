// @ts-nocheck
import { Dex } from '@pkmn/dex';
const kebab = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/♀/g, '-f').replace(/♂/g, '-m').replace(/['’.:%()]/g, '').replace(/[\s,_]+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '');
const g9 = Dex.forGen(9); const keep = (x: any) => x.exists && !['CAP','Custom'].includes(x.isNonstandard);
for (const [r, t] of [['pokemon', g9.species], ['move', g9.moves], ['ability', g9.abilities], ['item', g9.items]] as const) {
  const res = JSON.parse(await Bun.file(`./pokeapi/${r}.json`).text()).results as any[];
  const ids = new Set((t as any).all().filter(keep).map((x: any) => kebab(x.name)));
  const un = res.filter(x => !ids.has(x.name));
  const hi = un.filter(x => +x.url.split('/').at(-2) > 10000).length;
  console.log(r, 'pokeapi rows', res.length, 'unmatched', un.length, '(id>10000:', hi + ')', un.slice(0, 12).map(x => x.name).join(' '));
}
