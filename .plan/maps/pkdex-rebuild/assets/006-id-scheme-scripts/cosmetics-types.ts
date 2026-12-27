// @ts-nocheck
import { Dex } from '@pkmn/dex';
const g9 = Dex.forGen(9);
const sp = g9.species.all().filter((x: any) => x.exists && !['CAP','Custom'].includes(x.isNonstandard));
const owners = sp.filter((s: any) => s.cosmeticFormes?.length);
console.log('cosmetic owners', owners.map((s: any) => `${s.name}(${s.cosmeticFormes.length})`).join(' '));
const all = owners.flatMap((s: any) => s.cosmeticFormes.map((c: string) => c.slice(s.name.length + 1)));
console.log('suffixes w/ digits or symbols', all.filter((x: string) => /[^A-Za-z -]/.test(x) || /^\d/.test(x)).join('|'));
console.log('unown', owners.find((s: any) => s.name === 'Unown')?.cosmeticFormes.slice(-3).join('|'));
console.log('non-default owners', owners.filter((s: any) => s.name !== s.baseSpecies).map((s: any) => s.name).join(' '));
console.log('alcremie-gmax', JSON.stringify(g9.species.get('alcremiegmax')?.cosmeticFormes));
console.log('types', g9.types.all().map((t: any) => t.name + (t.isNonstandard ? '*' : '')).join(' '));
console.log('egggroups', [...new Set(sp.flatMap((s: any) => s.eggGroups))].join('|'));
const ids = new Map<string,string[]>(); for (const m of g9.moves.all()) { ids.set(m.id, [...(ids.get(m.id)??[]), m.name]); }
console.log('moves sharing id', [...ids].filter(([,v]) => v.length>1).map(([k,v]) => k + ':' + v.length).join(' '));
