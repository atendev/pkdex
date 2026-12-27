// Usage: bun run census.ts <pokeapi-pokedexes.json>  (GraphQL dump, see README.md)
import { Dex } from '@pkmn/dex';
import { readFileSync } from 'node:fs';

const toId = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/♀/g, '-f').replace(/♂/g, '-m').replace(/['’.:%()]/g, '')
    .replace(/[\s,]+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '');

const d = JSON.parse(readFileSync(process.argv[2], 'utf8')).data;
const g9 = Dex.forGen(9);
const species = g9.species.all().filter((s) => s.num > 0 && s.isNonstandard !== 'CAP' && s.isNonstandard !== 'Custom' && s.baseSpecies === s.name);
const byNum = new Map(species.map((s) => [s.num, s]));
const ids = new Set(species.map((s) => toId(s.name)));
console.log('@pkmn base species', species.length, 'max num', Math.max(...species.map((s) => s.num)));

const nat = d.pokedex.find((x: any) => x.name === 'national');
const natMismatch = nat.pokemondexnumbers.filter((e: any) => byNum.get(e.pokedex_number) == null || toId(byNum.get(e.pokedex_number)!.name) !== e.pokemonspecy.name);
console.log('national entries', nat.pokemondexnumbers.length, '| num->@pkmn id differs from PokeAPI species name', natMismatch.length);
console.log('  ', natMismatch.map((e: any) => `${e.pokedex_number}:${e.pokemonspecy.name}->${byNum.get(e.pokedex_number) ? toId(byNum.get(e.pokedex_number)!.name) : 'NONE'}`).join(' '));

const allSp = new Set<string>();
let total = 0;
for (const x of d.pokedex) {
  for (const e of x.pokemondexnumbers) { allSp.add(e.pokemonspecy.name); total++; }
}
console.log('dex entry rows', total, '| distinct species', allSp.size, '| species name not an @pkmn ID', [...allSp].filter((n) => !ids.has(n)).join(' ') || 'none');

const perSpecies = new Map<string, number>();
for (const x of d.pokedex) if (x.name !== 'national') for (const e of x.pokemondexnumbers) perSpecies.set(e.pokemonspecy.name, (perSpecies.get(e.pokemonspecy.name) ?? 0) + 1);
const notInAnyRegional = species.filter((s) => !perSpecies.has(e2n(s.num)));
function e2n(n: number) { return nat.pokemondexnumbers.find((e: any) => e.pokedex_number === n)?.pokemonspecy.name; }
console.log('species in no non-national dex', notInAnyRegional.length, notInAnyRegional.slice(0, 40).map((s) => s.num).join(','));
console.log('max regional dexes per species', Math.max(...perSpecies.values()));

const za = ['lumiose-city', 'hyperspace'];
for (const n of za) {
  const x = d.pokedex.find((y: any) => y.name === n);
  console.log(n, 'entries', x.pokemondexnumbers.length, '| version groups', x.pokedexversiongroups.map((v: any) => v.versiongroup.name).join(','));
}
console.log('Z-A in @pkmn: species with gen 9 isNonstandard Future', species.filter((s) => s.isNonstandard === 'Future').length);
for (const x of d.pokedex.slice(0, 3).concat(d.pokedex.slice(-3))) console.log(`desc ${x.name}: ${x.pokedexdescriptions[0]?.description}`);
