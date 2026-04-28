import { Dex } from "@pkdex";
import { SPECIES_TAGS, type GameId, type SpeciesId, type SpeciesTag, type VersionGroupName } from "@types";
import { Dex as SDex, type Species } from "@pkmn/dex";
import { fetchBulbapediaEvolutionSection, parseEvolutionSection } from "@utils/bulbapedia";


// const dex = SDex.species.all();

// const mankey: Species = SDex.species.get('perrserker');
// console.log(JSON.stringify(mankey, null, 2));

const versionGroups = Dex.getVersionGroups();

const learnset = Dex.getAllLearnsets({
  versionGroup: 'sword-shield' as VersionGroupName,
})

console.log(Object.keys(learnset).length);

const arceus = learnset['arceus' as SpeciesId];

console.log(JSON.stringify(arceus, null, 2));
