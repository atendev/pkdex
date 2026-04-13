import { REGION_MAP, EXPANSION_DEXES, PARENT_DEXES, REGIONAL_OVERRIDES, type Pokedex, type SpeciesId, type PokedexId, type Generation } from "@types";
import { fetchPokedexes, type RawPokedex } from "@utils/pokeapi";
import { slugify, deSlugify } from "@utils/slugify";
import { writeDataFile } from "@utils/write";

export const buildPokedex = async (): Promise<void> => {
  const rawPokedexes: RawPokedex[] = await fetchPokedexes();
  const result: Record<string, Pokedex> = {};

  console.log(`    processing ${rawPokedexes.length} pokedexes...`);

  for (const raw of rawPokedexes) {
    const dex = raw;
    if (!dex) {
      console.warn(`      skipping pokedex with missing data: ${JSON.stringify(raw)}`);
      continue;
    }
    const region = dex.region ? REGION_MAP[dex.region.name] : undefined;
    let regionalOverrides = region ? REGIONAL_OVERRIDES[region.toLowerCase()] : undefined;

    if (region === 'Paldea' && dex.name === 'blueberry') {
      regionalOverrides = REGIONAL_OVERRIDES['blueberry'];
    }

    const isDLC = EXPANSION_DEXES.includes(dex.name as PokedexId) || Object.values(PARENT_DEXES).some(dexList => dexList.includes(dex.name as PokedexId));

    let parentGame = undefined;
    if (isDLC) {
      parentGame = Object.entries(PARENT_DEXES).find(([_, dexList]) => dexList.includes(dex.name as PokedexId))?.[0];
      if (!parentGame) {
        console.warn(`      could not find parent game for DLC pokedex ${dex.name}`);
      }
    }
    const expansions = PARENT_DEXES[dex.name as PokedexId] ?? undefined;


    result[dex.name] = {
      id: dex.name,
      name: dex.pokedexnames[0]!.name,
      region,
      generation: dex.pokedexversiongroups[0]?.versiongroup.generation.id as Generation,
      isDLC,
      expansions,
      parentPokedex: parentGame,
      versionGroup: dex.pokedexversiongroups[0]?.versiongroup.name,
      games: dex.pokedexversiongroups[0]?.versiongroup.versions.map(v => v.name) ?? [],
      description: dex.pokedexdescriptions[0]?.description ?? '',
      isMainSeries: dex.is_main_series,
      entries: dex.pokemondexnumbers.map(e => ({
        id: slugify(e.pokemonspecy.pokemonspeciesnames[0]!.name),
        entryNumber: e.pokedex_number,
        name: e.pokemonspecy.pokemonspeciesnames[0]!.name,
      })),
    } as Pokedex;

    // For regional overrides, we replace the base pokemon with the regional variant(s) in the pokedex entries.
    if (regionalOverrides) {
      for (const [baseName, variantNames] of Object.entries(regionalOverrides)) {

        const baseEntry = result[dex.name]!.entries.find(e => e.id === slugify(baseName));
        if (!baseEntry) {
          console.warn(`      could not find base entry for ${baseName} in pokedex ${dex.name}`);
          continue;
        }

        result[dex.name]!.entries.splice(result[dex.name]!.entries.indexOf(baseEntry), 1);

        for (const variant of variantNames) {
          result[dex.name]?.entries.push({
            id: slugify(variant) as SpeciesId,
            entryNumber: baseEntry.entryNumber,
            name: deSlugify(variant),
          })
        }
      }
    }
  }

  // Sort all dexes by their entry number.
  for (const dex of Object.values(result)) {
    dex.entries.sort((a, b) => a.entryNumber - b.entryNumber);
  }


  console.log(`    writing pokedexes.json...`);
  await writeDataFile('pokedexes.json', result);
}
