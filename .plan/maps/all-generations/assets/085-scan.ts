// bun .plan/maps/all-generations/assets/085-scan.ts
import { Dex } from '@pkmn/dex';
import { createVerdict } from '../../../../scripts/presence/sources';
import mods from '../../../../node_modules/@pkmn/mods/package.json';

const verdict = createVerdict({ za: { formes: new Map(), moves: new Map() } } as never);
const read = (id: string) => verdict({ id: 'champions', generation: 9 }, 'formes', { id, showdown: id });
const hits = Dex.species.all().filter(s => {
  const base = Dex.species.get(s.baseSpecies);
  return base.id !== s.id && read(s.id) !== 'absent' && read(base.id) === 'absent';
});
console.log(`@pkmn/mods ${mods.version}: ${hits.length} formes present with an absent base forme`);
for (const s of hits) console.log(`${s.id} battleOnly=${JSON.stringify(s.battleOnly ?? null)} parentVerdict=${typeof s.battleOnly === 'string' ? read(Dex.species.get(s.battleOnly).id) : '-'}`);
