import { Dex } from '@pkmn/dex';
const m = Dex.forGen(9).moves.all().filter((x: any) => x.exists && x.isMax === true) as any[];
const byKey: Record<string, string[]> = {};
for (const x of m) (byKey[x.category === 'Status' ? 'Status' : x.type] ??= []).push(x.id);
console.log(m.length, Object.keys(byKey).length, JSON.stringify(byKey));
