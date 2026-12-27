// @ts-nocheck
import { Dex } from '@pkmn/dex';
const D = './pokeapi/';
const load = async (r: string) => new Set((JSON.parse(await Bun.file(D + r + '.json').text()).results as any[]).map(x => x.name));
const kebab = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/♀/g, '-f').replace(/♂/g, '-m').replace(/['’.:%()]/g, '').replace(/[\s,_]+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '');
const g9 = Dex.forGen(9);
const keep = (x: any) => x.exists && !['CAP', 'Custom'].includes(x.isNonstandard);
function report(label: string, list: any[], pa: Set<string>) {
  const slugs = new Map<string, string[]>();
  for (const x of list) { const k = kebab(x.name); slugs.set(k, [...(slugs.get(k) ?? []), x.id]); }
  const coll = [...slugs].filter(([, v]) => v.length > 1);
  const miss = [...slugs.keys()].filter(k => !pa.has(k));
  const idEqKebab = list.filter(x => x.id === kebab(x.name)).length;
  console.log(`${label}: pkmn=${list.length} kebabCollisions=${coll.length} ${coll.slice(0,3).map(c=>c.join(':')).join(' ')} | inPokeAPI=${slugs.size - miss.length} missing=${miss.length} | id==kebab ${idEqKebab}`);
  console.log('  miss sample:', miss.slice(0, 25).join(' '));
}
const sp = g9.species.all().filter(keep);
report('species+formes', sp, await load('pokemon'));
report('moves', g9.moves.all().filter(keep), await load('move'));
report('abilities', g9.abilities.all().filter(keep), await load('ability'));
report('items', g9.items.all().filter(keep), await load('item'));
const cos = sp.flatMap((s: any) => s.cosmeticFormes ?? []);
console.log('cosmetic formes', cos.length, cos.slice(0,6).join('|'));
