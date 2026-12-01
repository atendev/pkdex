// @ts-nocheck
import { Dex } from '@pkmn/dex';
const kebab = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/♀/g, '-f').replace(/♂/g, '-m').replace(/['’.:%()]/g, '').replace(/[\s,_]+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '');
const g9 = Dex.forGen(9); const keep = (x: any) => x.exists && !['CAP','Custom'].includes(x.isNonstandard);
for (const [l, t] of [['sp', g9.species], ['mv', g9.moves], ['ab', g9.abilities], ['it', g9.items]] as const) {
  const bad = (t as any).all().filter(keep).filter((x: any) => kebab(x.name).replace(/-/g, '') !== x.id);
  console.log(l, 'roundtrip fails', bad.length, bad.slice(0, 8).map((x: any) => `${x.name}>${x.id}`).join(' | '));
}
const pa = new Set((JSON.parse(await Bun.file('./pokeapi/pokemon.json').text()).results as any[]).map(x => x.name));
const miss = g9.species.all().filter(keep).filter((s: any) => !pa.has(kebab(s.name)));
const def = miss.filter((s: any) => s.name === s.baseSpecies);
console.log('species miss: default formes', def.length, '| non-default', miss.length - def.length);
console.log('non-default sample', miss.filter((s: any) => s.name !== s.baseSpecies).map((s: any) => kebab(s.name)).slice(25, 70).join(' '));
