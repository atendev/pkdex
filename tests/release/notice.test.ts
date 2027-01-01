import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dir, '../..');
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');

/** What `NOTICE` must call each source of the manifest. A new source needs a line here and one in `NOTICE`. */
const NAMED_AS: Record<string, string> = {
  pkmn: '@pkmn/dex',
  pokeapi: 'PokéAPI data',
  sprites: 'PokeAPI/sprites',
  showdown: 'Pokémon Showdown',
  showdownCompetitive: 'smogon/pokemon-showdown',
  champions: '@pkmn/mods champions',
  zaTextport: 'projectpokemon/za-textport',
  zaTrainers: 'projectpokemon/za-textport',
  pkhex: 'The personal tables',
  pkhexWild: 'The wild files',
  pkhexSpecial: 'The encounter lists, gift data and event tables',
  pkhexRaids: 'The raid, den and outbreak files',
  pkhexEvent: 'event tables',
  xdCode: 'PekanMmd/Pokemon-XD-Code',
  pokeapiCsv: "PokéAPI repository's CSV",
  pret: 'pret disassemblies',
  pretFacilities: 'Battle facility sets',
  pretTrainers: 'Trainer teams of Generations 1 to 4',
  almars: "Almar's Guides",
  serebii: 'Serebii',
  serebiiGifts: 'Champions\n    gifts that Bulbapedia lacks',
  cookingChecks: 'donut Berry table',
  eateryChecks: 'food, side features',
  amieChecks: 'Pokémon-Amie are',
  pelagoChecks: 'Poké Pelago visitor levels',
  bulbapedia: 'Bulbapedia',
  pkdex: "pkdex's own work",
};

test('NOTICE names every source of the source manifest', () => {
  const notice = read('NOTICE');
  const sources = Object.keys(JSON.parse(read('manifests/source-manifest.json')).trust as Record<string, unknown>);
  expect(sources.filter(source => !NAMED_AS[source] || !notice.includes(NAMED_AS[source]))).toEqual([]);
});

test.each(['NOTICE', 'README.md'])('%s gives the takedown route for game text', file => {
  const text = read(file).replace(/\s+/g, ' ');
  expect(text).toContain('opens a GitHub issue or writes to the package author listed in');
  expect(text).toContain('removes the named content in a patch release');
});
