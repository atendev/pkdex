import { Dex } from '@pkmn/dex';
const all = Dex.species.all().filter(s => s.num > 0 && !['CAP','Custom','Pokestar'].includes(s.isNonstandard as string));
const of = (base: string) => all.filter(s => s.baseSpecies === base);
for (const base of ['Koraidon', 'Miraidon', 'Scatterbug', 'Spewpa', 'Mothim', 'Pyroar', 'Frillish', 'Jellicent', 'Arceus']) {
  const fs = of(base);
  const cos = fs.flatMap(s => s.cosmeticFormes ?? []);
  console.log(`${base}\tformes ${fs.map(s => s.name).join(',')}\tcosmetic ${cos.join(',') || '-'}`);
}
console.log('arceus types', of('Arceus').map(s => s.types.join('/')).join(','));
console.log('???-type species', all.filter(s => s.types.includes('???')).map(s => s.name).join(',') || '-');
