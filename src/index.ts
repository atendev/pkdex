import { SPECIES_TAGS, type Generation, type Learnset, type SpeciesId, type SpeciesTag } from "@types";
import { Dex } from "./dex";

const dex = await Dex.load();

// Pokemon filters:

// All Fire/Flying dual-type Pokémon
// All legendary Pokémon introduced in Generation 1
// All baby Pokémon in the Fairy egg group
// All paradox Pokémon
// All Pokémon that are both starter and have a mega form (should return Charizard, Venusaur, Blastoise, etc.)
// All Pokémon in the Dragon egg group that are not legendary or mythical
// All cosmetic formes

// Move filters:

// All physical Fire moves with base power over 80
// All moves with negative priority
// All moves that target all adjacent foes (spread moves)
// All sound moves introduced in Generation 5 or earlier
// All status moves that affect the user's side of the field
// All moves with exactly 5 PP

// Item filters:

// All berries that resist super-effective damage
// All mega stones
// All Z-crystals
// All held items introduced in Generation 2
// All consumable battle items

// Ability filters:

// All abilities that set weather
// All abilities with contact effects
// All breakable abilities introduced in Generation 5
// All abilities that grant type immunity

// Nature filters:

// All natures that boost Attack
// All natures that lower Special Attack
// All neutral natures

// Type filters:

// All types that are immune to Electric
// All types that resist Fire
// All types introduced after Generation 1


const charizardLearnset = dex.getLearnset("charizard" as SpeciesId, 1);
console.log("\nCharizard's learnset:");
console.log(charizardLearnset);
