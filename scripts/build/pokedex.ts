import { REGION_MAP, type Pokedex, type SpeciesId } from "@types";
import { fetchPokedexes, type RawPokedex } from "@utils/pokeapi";
import { slugify, deSlugify } from "@utils/slugify";
import { writeDataFile } from "@utils/write";

const REGIONAL_OVERRIDES: Record<string, Record<string, string[]>> = {
  'alola':{
    'rattata': ['rattata-alola'],
    'raticate': ['raticate-alola'],
    'sandshrew': ['sandshrew-alola'],
    'sandslash': ['sandslash-alola'],
    'vulpix': ['vulpix-alola'],
    'ninetales': ['ninetales-alola'],
    'diglett': ['diglett-alola'],
    'dugtrio': ['dugtrio-alola'],
    'meowth': ['meowth-alola'],
    'persian': ['persian-alola'],
    'geodude': ['geodude-alola'],
    'graveler': ['graveler-alola'],
    'golem': ['golem-alola'],
    'grimer': ['grimer-alola'],
    'muk': ['muk-alola'],
    'exeggutor': ['exeggutor-alola'],
    'marowak': ['marowak-alola'],
    'raichu': ['raichu-alola'],
  },
  'galar': {
    'meowth': ['meowth-galar'],
    'ponyta': ['ponyta-galar'],
    'rapidash': ['rapidash-galar'],
    'slowpoke': ['slowpoke-galar'],
    'slowbro': ['slowbro-galar'],
    'slowking': ['slowking-galar'],
    'farfetchd': ['farfetchd-galar'],
    'weezing': ['weezing-galar'],
    'mr-mime': ['mr-mime-galar'],
    'articuno': ['articuno-galar'],
    'zapdos': ['zapdos-galar'],
    'moltres': ['moltres-galar'],
    'corsola': ['corsola-galar'],
    'zigzagoon': ['zigzagoon-galar'],
    'linoone': ['linoone-galar'],
    'darumaka': ['darumaka-galar'],
    'darmanitan': ['darmanitan-galar', 'darmanitan-galar-zen'],
    'yamask': ['yamask-galar'],
    'stunfisk': ['stunfisk-galar'],
  },
  'hisui': {
    'growlithe': ['growlithe-hisui'],
    'arcanine': ['arcanine-hisui'],
    'voltorb': ['voltorb-hisui'],
    'electrode': ['electrode-hisui'],
    'typhlosion': ['typhlosion-hisui'],
    'qwilfish': ['qwilfish-hisui'],
    'sneasel': ['sneasel-hisui'],
    'samurott': ['samurott-hisui'],
    'lilligant': ['lilligant-hisui'],
    'zorua': ['zorua-hisui'],
    'zoroark': ['zoroark-hisui'],
    'braviary': ['braviary-hisui'],
    'sliggoo': ['sliggoo-hisui'],
    'goodra': ['goodra-hisui'],
    'avalugg': ['avalugg-hisui'],
    'decidueye': ['decidueye-hisui'],
  },
  'paldea': {
    'tauros': ['tauros-paldea-combat', 'tauros-paldea-blaze', 'tauros-paldea-aqua'],
    'wooper': ['wooper-paldea'],
  },
  'blueberry': {
    'exeggutor': ['exeggutor-alola'],
    'diglett': ['diglett-alola'],
    'dugtrio': ['dugtrio-alola'],
    'grimer': ['grimer-alola'],
    'muk': ['muk-alola'],
    'slowpoke': ['slowpoke-galar'],
    'slowbro': ['slowbro-galar'],
    'slowking': ['slowking-galar'],
    'geodude': ['geodude-alola'],
    'graveler': ['graveler-alola'],
    'golem': ['golem-alola'],
    'qwilfish': ['qwilfish-hisui'],
    'sandshrew': ['sandshrew-alola'],
    'sandslash': ['sandslash-alola'],
    'vulpix': ['vulpix-alola'],
    'ninetales': ['ninetales-alola'],
  }
}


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


    result[dex.name] = {
      id: dex.name,
      name: dex.pokedexnames[0]!.name,
      region,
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
