import { Dex } from '/home/aten/.t3/worktrees/pkdex/t3-6998498a/node_modules/@pkmn/dex/build/index.js';
import { readFileSync, readdirSync } from 'node:fs';
import { toId } from '/home/aten/.t3/worktrees/pkdex/t3-6998498a/scripts/ids/toId.ts';
const dir = '/home/aten/.t3/worktrees/pkdex/t3-6998498a/.cache/sources/pokeapi/';
const rows: any[] = JSON.parse(JSON.parse(readFileSync(dir + readdirSync(dir).find(n => n.startsWith('pokemonForms-page'))!, 'utf8')).body).data.rows;
const cw = JSON.parse(readFileSync('crosswalk/crosswalk.json', 'utf8')).entries.filter((e: any) => e.resource === 'pokemon-form');
const cwRows = new Set<string>(); for (const e of cw) (e.rows ?? [e.row]).forEach((r: string) => cwRows.add(r));
const formes = new Set<string>(), appear = new Set<string>();
for (const s of Dex.species.all()) { if (s.num <= 0 || ['CAP','Custom','Pokestar'].includes(s.isNonstandard as string)) continue; formes.add(toId(s.name)); for (const c of s.cosmeticFormes ?? []) appear.add(toId(c)); }
const xer = new Set(['xerneas-neutral','xerneas-active']);
const drops: Record<string, (r: any) => boolean> = {
  'build': r => /^(koraidon|miraidon)-/.test(r.pokemon.name) && !r.is_default && r.pokemon.name !== r.name.split('-')[0],
  'pattern': r => ['scatterbug','spewpa'].includes(r.pokemon.name) && !r.is_default,
  'cloak': r => r.pokemon.name === 'mothim' && !r.is_default,
  'gender': r => ['pyroar-female','frillish-female','jellicent-female'].includes(r.name),
  'unknown-type': r => r.name === 'arceus-unknown',
};
const g: Record<string, string[]> = {};
const put = (k: string, r: any) => (g[k] ??= []).push(r.name === r.pokemon.name ? r.name : `${r.name} (pokemon ${r.pokemon.name})`);
for (const r of rows) {
  const d = r.is_default ? 'default' : 'non-default';
  if (formes.has(r.name)) put(`${d}/exact-forme`, r);
  else if (appear.has(r.name)) put(`${d}/exact-appearance`, r);
  else if (cwRows.has(r.name)) put(`${d}/existing-entry`, r);
  else if (xer.has(r.name)) put(`${d}/new-merge-xerneas`, r);
  else if (r.name === 'vivillon-poke-ball') put(`${d}/new-appearance`, r);
  else if (r.is_default) put(formes.has(r.pokemon.name) ? 'default/inherit-exact-pokemon' : 'default/inherit-pokemon-entry', r);
  else { const k = Object.keys(drops).find(k => drops[k](r)); put(k ? `non-default/new-drop-${k}` : 'non-default/UNRESOLVED', r); }
}
let tot = 0; for (const [k, v] of Object.entries(g).sort()) { tot += v.length; console.log(`${k}\t${v.length}`); }
console.log('total', tot);
const big = new Set(['default/exact-forme','non-default/exact-forme','non-default/exact-appearance','non-default/existing-entry']);
require('node:fs').writeFileSync('/tmp/wf040/groups.json', JSON.stringify(Object.fromEntries(Object.entries(g).filter(([k]) => !big.has(k))), null, 1));
