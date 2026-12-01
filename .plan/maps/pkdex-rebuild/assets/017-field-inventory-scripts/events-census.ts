import { Dex } from '@pkmn/dex';
const g = Dex.forGen(9);
const c: Record<string, number> = {}; let n = 0, formes = 0;
for (const s of g.species.all() as any[]) {
  if (!s.exists || s.isNonstandard === 'CAP' || s.isNonstandard === 'Custom') continue;
  const ls: any = await g.learnsets.get(s.id);
  if (!ls?.eventData?.length) continue; formes++;
  for (const e of ls.eventData) { n++; for (const [k, v] of Object.entries(e)) if (v !== undefined) c[k] = (c[k] ?? 0) + 1; }
}
console.log('formes', formes, 'events', n);
console.log(Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}:${v}`).join(' '));
const ls: any = await g.learnsets.get('charizard'); console.log(JSON.stringify(ls.eventData[0]), Object.keys(ls).join(' '));
