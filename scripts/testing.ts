import { Dex } from "@pkdex";
import { SPECIES_TAGS, type SpeciesId, type SpeciesTag } from "@types";
import { Dex as SDex } from "@pkmn/dex";


const dex = SDex.mod('gen8');

const effectiveness = dex.getEffectiveness('Normal', ['Flying']); // 2

console.log(effectiveness);
