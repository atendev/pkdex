import { Dex } from "./dex";

const dex = await Dex.load();
const fireMons = dex.getAllPokemon({ type: "Fire", isLegendary: true });

console.log(`Found ${fireMons.length} legendary Fire-type Pokémon.`);
console.log("Legendary Fire-type Pokémon:");

for (const mon of fireMons) {
  console.log(mon.name);
}
