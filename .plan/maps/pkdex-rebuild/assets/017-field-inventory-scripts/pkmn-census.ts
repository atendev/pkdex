import { Dex } from '@pkmn/dex';
const g = Dex.forGen(9);
const keep = (x: any) => x.exists && x.isNonstandard !== 'CAP' && x.isNonstandard !== 'Custom';
function census(label: string, list: any[]) {
  const c: Record<string, number> = {};
  for (const x of list) for (const [k, v] of Object.entries(x)) if (v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)) c[k] = (c[k] ?? 0) + 1;
  console.log(`## ${label} (${list.length})`);
  console.log(Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k}:${n}`).join(' '));
}
const species = g.species.all().filter(keep);
census('species', species);
const trig = species.filter((s: any) => s.requiredItem || s.requiredItems || s.requiredAbility || s.requiredMove || s.requiredTeraType);
console.log('## triggers', trig.length);
const shapes: Record<string, string[]> = {};
for (const s of trig as any[]) {
  const k = ['requiredItem', 'requiredItems', 'requiredAbility', 'requiredMove', 'requiredTeraType'].filter(f => s[f]).join('+') + (s.battleOnly ? ' battleOnly' : '') + (s.changesFrom ? ' changesFrom' : '');
  (shapes[k] ??= []).push(s.name);
}
for (const [k, v] of Object.entries(shapes)) console.log(k, v.length, v.slice(0, 6).join(', '));
const noTrig = species.filter((s: any) => s.forme && !s.requiredItem && !s.requiredItems && !s.requiredAbility && !s.requiredMove && !s.requiredTeraType && (s.battleOnly || s.changesFrom));
console.log('## battleOnly/changesFrom without required*', noTrig.length, noTrig.map((s: any) => s.name).join(', '));
const moves = g.moves.all().filter(keep);
census('moves', moves);
console.log('isMax', moves.filter((m: any) => m.isMax).length, 'gmax', moves.filter((m: any) => typeof m.isMax === 'string').length, 'isZ', moves.filter((m: any) => m.isZ).length);
console.log('nonstandard', JSON.stringify(moves.reduce((a: any, m: any) => (a[m.isNonstandard ?? 'std'] = (a[m.isNonstandard ?? 'std'] ?? 0) + 1, a), {})));
census('move.secondary', moves.flatMap((m: any) => m.secondaries ?? []));
census('move.self', moves.filter((m: any) => m.self).map((m: any) => m.self));
census('move.maxMove', moves.filter((m: any) => m.maxMove).map((m: any) => m.maxMove));
census('move.zMove', moves.filter((m: any) => m.zMove).map((m: any) => m.zMove));
census('abilities', g.abilities.all().filter(keep));
census('items', g.items.all().filter(keep));
const ev = species.flatMap((s: any) => (g as any).data?.Learnsets ? [] : []);
