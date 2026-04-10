import { Dex } from "./dex";

const dex = await Dex.load();
const fireMons = dex.getAllPokemon({ baseSpecies: "charizard", isMega: false });

console.log(`Found ${fireMons.length} Charizard Pokémon.`);
console.log("Charizard Pokémon:");

for (const mon of fireMons) {
  console.log(mon.name);
}
