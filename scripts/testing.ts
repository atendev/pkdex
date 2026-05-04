import { Dex } from "@pkdex";
import { SPECIES_TAGS, type GameId, type SpeciesId, type SpeciesTag, type VersionGroupName } from "@types";
import { Dex as SDex, type Species } from "@pkmn/dex";
import { fetchBulbapediaEvolutionSection, parseEvolutionSection } from "@utils/bulbapedia";


// const dex = SDex.species.all();

// const mankey: Species = SDex.species.get('perrserker');
// console.log(JSON.stringify(mankey, null, 2));

const versionGroups = Dex.getVersionGroups();

const learnset = Dex.getLearnset('bulbasaur' as SpeciesId, {
  method: 'level-up',
  versionGroup: 'sword-shield' as VersionGroupName,
})

console.log(JSON.stringify(learnset, null, 2));
