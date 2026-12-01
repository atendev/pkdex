import { Dex } from '@pkmn/dex';
const g = Dex.forGen(9);
const keep = (x: any) => x.exists && x.isNonstandard !== 'CAP' && x.isNonstandard !== 'Custom';
const sp = g.species.all().filter(keep) as any[];
const out: Record<string, string[]> = { eggGroups: [], genderRatio: [], gender: [], canHatch: [], weightZero: [] };
for (const s of sp) {
  if (s.weightkg <= 0) out.weightZero.push(s.name);
  if (!s.forme) continue;
  const b = g.species.get(s.baseSpecies) as any;
  if (JSON.stringify(s.eggGroups) !== JSON.stringify(b.eggGroups)) out.eggGroups.push(`${s.name}:${s.eggGroups}`); if (!s.name.startsWith("Pikachu") && JSON.stringify(s.eggGroups) !== JSON.stringify(b.eggGroups)) console.log("EG", s.name, s.eggGroups, b.eggGroups);
  if (JSON.stringify(s.genderRatio) !== JSON.stringify(b.genderRatio)) out.genderRatio.push(`${s.name}`);
  if ((s.gender ?? '') !== (b.gender ?? '')) out.gender.push(`${s.name}:${s.gender ?? '-'}`);
  if (s.canHatch !== b.canHatch) out.canHatch.push(s.name);
}
for (const [k, v] of Object.entries(out)) console.log(k, v.length, v.slice(0, 14).join(', '));
