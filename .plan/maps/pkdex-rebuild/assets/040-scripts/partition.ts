import { Dex } from '@pkmn/dex';
import { readFileSync, readdirSync } from 'node:fs';
import { toId } from '../../../../../scripts/ids/toId.ts';
const dir = '.cache/sources/pokeapi/';
const rows: any[] = JSON.parse(JSON.parse(readFileSync(dir + readdirSync(dir).find(n => n.startsWith('pokemonForms-page'))!, 'utf8')).body).data.rows;
const cw = JSON.parse(readFileSync('crosswalk/crosswalk.json', 'utf8')).entries.filter((e: any) => e.resource === 'pokemon-form');
const cwRows = new Set<string>(); for (const e of cw) (e.rows ?? [e.row]).forEach((r: string) => cwRows.add(r));
const formes = new Set<string>(), appear = new Set<string>();
const kept = Dex.species.all().filter(s => s.num > 0 && !['CAP','Custom','Pokestar'].includes(s.isNonstandard as string));
for (const s of kept) for (const c of s.cosmeticFormes ?? []) appear.add(toId(c));
for (const s of kept) if (!appear.has(toId(s.name))) formes.add(toId(s.name));
console.log('formes', formes.size, 'appearances', appear.size);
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
if (process.env.GROUPS_OUT) require('node:fs').writeFileSync(process.env.GROUPS_OUT, JSON.stringify(Object.fromEntries(Object.entries(g).filter(([k]) => !big.has(k))), null, 1));
