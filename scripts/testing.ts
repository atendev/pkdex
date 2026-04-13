import { Dex } from "@pkdex";
import type { SpeciesId } from "@types";


const pokedexes = Dex.getAllPokedexes({
  includes: ['urshifu'] as SpeciesId[],
});

for (const pokedex of pokedexes) {
  console.log(pokedex.id);
}
