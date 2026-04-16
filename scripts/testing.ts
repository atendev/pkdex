import { Dex } from "@pkdex";
import { SPECIES_TAGS, type SpeciesId, type SpeciesTag } from "@types";
import { Dex as SDex, type Species } from "@pkmn/dex";
import { fetchBulbapediaEvolutionSection, parseEvolutionSection } from "@utils/bulbapedia";


// const dex = SDex.species.all();

// const mankey: Species = SDex.species.get('perrserker');
// console.log(JSON.stringify(mankey, null, 2));

const html = await fetchBulbapediaEvolutionSection("perrserker");

if (!html) {
    console.error("Failed to fetch evolution section");
    process.exit(1);
}
// console.log(html);
const chains = parseEvolutionSection(html);

console.log(JSON.stringify(chains, null, 2));
