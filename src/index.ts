import { SPECIES_TAGS } from "@types";
import { Dex } from "./dex";

const dex = await Dex.load();


// Find all Fire/Flying dual-type Pokemon
console.log("Finding all Fire/Flying dual-type Pokemon...");
const fireFlyingPokemon = dex.getAllPokemon({
  type: ["Fire", "Flying"],
})

console.log(`Found ${fireFlyingPokemon.length} Fire/Flying dual-type Pokemon:`);
for (const pokemon of fireFlyingPokemon) {
  console.log(`- ${pokemon.name} (#${pokemon.id})`);
}

// All Legendary Pokemon introduced in Generation 1
console.log("\nFinding all Legendary Pokemon introduced in Generation 1...");
const gen1LegendaryPokemon = dex.getAllPokemon({
  generation: 1,
  tags: [SPECIES_TAGS.LEGENDARY],
})

console.log(`Found ${gen1LegendaryPokemon.length} Legendary Pokemon from Generation 1:`);
for (const pokemon of gen1LegendaryPokemon) {
  console.log(`- ${pokemon.name} (#${pokemon.id})`);
}

// All Baby Pokemon in the Fairy egg group
// Answer: 0 since all baby pokemon should have the 'no-egg' group.
console.log("\nFinding all Baby Pokemon in the Fairy egg group...");
const babyFairyPokemon = dex.getAllPokemon({
  eggGroup: "Fairy",
  tags: [SPECIES_TAGS.BABY],
})

console.log(`Found ${babyFairyPokemon.length} Baby Pokemon in the Fairy egg group:`);
for (const pokemon of babyFairyPokemon) {
  console.log(`- ${pokemon.name} (#${pokemon.id})`);
}

// All Paradox Pokemon
console.log("\nFinding all Paradox Pokemon...");
const paradoxPokemon = dex.getAllPokemon({
  tags: [SPECIES_TAGS.PARADOX],
})

console.log(`Found ${paradoxPokemon.length} Paradox Pokemon:`);
for (const pokemon of paradoxPokemon) {
  console.log(`- ${pokemon.name} (#${pokemon.id})`);
}
