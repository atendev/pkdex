import { Dex } from '/home/aten/.t3/worktrees/pkdex/t3-6998498a/node_modules/@pkmn/dex/build/index.js';
import { readFileSync, readdirSync } from 'node:fs';
import { toId } from '/home/aten/.t3/worktrees/pkdex/t3-6998498a/scripts/ids/toId.ts';
const dir = '/home/aten/.t3/worktrees/pkdex/t3-6998498a/.cache/sources/pokeapi/';
const rows: any[] = JSON.parse(JSON.parse(readFileSync(dir + readdirSync(dir).find(n => n.startsWith('pokemonForms-page'))!, 'utf8')).body).data.rows;
const cw = JSON.parse(readFileSync('crosswalk/crosswalk.json', 'utf8')).entries.filter((e: any) => e.resource === 'pokemon-form');
const cwRows = new Set<string>(); for (const e of cw) (e.rows ?? [e.row]).forEach((r: string) => cwRows.add(r));
const ns: Record<string, number> = {}; for (const s of Dex.species.all()) ns[String(s.isNonstandard)] = (ns[String(s.isNonstandard)] ?? 0) + 1;
console.log(JSON.stringify(ns), Dex.species.get('Xerneas-Neutral').isNonstandard);
const variants: Record<string, (s: any) => boolean> = {
  all: s => s.num > 0, noCAP: s => s.num > 0 && !['CAP','Pokestar'].includes(s.isNonstandard), std: s => s.num > 0 && !s.isNonstandard, };
for (const [k, keep] of Object.entries(variants)) {
  const known = new Set<string>();
  for (const s of Dex.species.all()) if (keep(s)) { known.add(toId(s.name)); for (const c of s.cosmeticFormes ?? []) known.add(toId(c)); }
  const un = rows.filter(r => !known.has(r.name) && !cwRows.has(r.name));
  console.log(k, 'known', known.size, 'unresolved default', un.filter(r => r.is_default).length, 'nondefault', un.filter(r => !r.is_default).length);
}
