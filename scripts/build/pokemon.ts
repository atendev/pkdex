import { Dex } from '@pkmn/dex';
import type { SpeciesId, SpeciesName, Generation, StatTable, AbilityId, GrowthRate, FormeType, Pokemon, FormeIndex, Region } from '@types';
import { writeDataFile } from '@utils/write';
import { slugify } from '@utils/slugify';

const remapStats =(raw: {
  hp: number; atk: number; def: number;
  spa: number; spd: number; spe: number;
}): StatTable => {
  return {
    hp: raw.hp,
    attack: raw.atk,
    defense: raw.def,
    specialAttack: raw.spa,
    specialDefense: raw.spd,
    speed: raw.spe,
  }
}

// Infer FormeType from @pkmn species fields
const inferFormeType = (species: ReturnType<typeof Dex.species.get>): FormeType => {
  if (species.isMega) return 'mega';
  if (species.isPrimal) return 'primal';
  if (species.canGigantamax) return 'gmax';
  if (species.isCosmeticForme) return 'cosmetic';
  if (species.battleOnly) return 'battle-only';

  const forme = species.forme.toLowerCase();
  if (['alola', 'alolan', 'galar', 'galarian', 'hisui', 'hisuian', 'paldea', 'paldean'].some(r => forme.includes(r)))
    return 'regional';
  if (['origin', 'sky', 'therian'].some(r => forme.includes(r)))
    return 'origin';
  if (forme === '-f' || forme === 'female' || forme === 'male')
    return 'gender';
  if (forme.includes('totem'))
    return 'totem';
  if (forme === '')
    return 'base';

  return 'other';
}

export const buildPokemon = async (): Promise<void> => {
  const allSpecies = Dex.species.all();
  const result: Record<string, Pokemon> = {};

  for (const species of allSpecies) {
    // Skip non-standard species (CAP, custom, LGPE, etc.)
    if (species.isNonstandard && species.isNonstandard !== 'Past') continue;
    // Skip placeholders
    if (species.num <= 0) continue;

    const id = slugify(species.name) as SpeciesId;
    const isBase = species.baseSpecies === species.name;

    // Abilities -> AbilitySlot[]
    const slot1 = species.abilities[0] ? { slot: 1 as const, ability: slugify(species.abilities[0]) as AbilityId } : undefined;
    const slot2 = species.abilities[1] ? { slot: 2 as const, ability: slugify(species.abilities[1]) as AbilityId } : undefined;
    const slotH = species.abilities['H'] ? { slot: 'H' as const, ability: slugify(species.abilities['H']) as AbilityId } : undefined;
    const slotS = species.abilities['S'] ? { slot: 'S' as const, ability: slugify(species.abilities['S']) as AbilityId } : undefined;

    const abilities: Pokemon['abilities'] = [
      slot1!,   // slot 1 is always present
      slot2,
      slotH,
      slotS,
    ];

    // Gender Ratio
    const genderRatio = species.gender === 'N'
      ? 'genderless' as const
      : {M: species.genderRatio.M, F: species.genderRatio.F};

    // Build FormeIndex
    let formes: FormeIndex | undefined = undefined;
    if (isBase) {
      const allFormeNames = [
        ...(species.formeOrder ?? [species.name]),
        ...(species.canGigantamax ? [`${species.name}-Gmax`] : []),
      ];

      formes = {} as FormeIndex;
      for (const formeName of allFormeNames) {
        const formeSpecies = Dex.species.get(formeName);
        const formeId = slugify(formeSpecies.name) as SpeciesId;
        const isCosmetic = species.cosmeticFormes?.includes(formeName as SpeciesName) ?? false;

        const formeType = inferFormeType(formeSpecies);
        let formName: string | undefined = undefined;

        if (['regional', 'cosmetic', 'battle-only', 'other'].includes(formeType)) {
          formName = (formeId as string).split('-')[1] ?? '';
        }

        formes[formeId] = {
          id: slugify(formeSpecies.name) as SpeciesId,
          name: formeSpecies.name as SpeciesName,
          type: formeSpecies.name === species.name ? 'base' : formeType,
          region: ['alola', 'alolan', 'galar', 'galarian', 'hisui', 'hisuian', 'paldea', 'paldean'].find(r => formeName?.toLowerCase().includes(r)) as Region | undefined,
          hasBattleDifferences: !isCosmetic,
          isCosmetic,
          introducedIn: formeSpecies.gen as Generation,
        };

        // If this forme doesn't have its own top-level entry yet, create one
        if (!result[formeId] && formeSpecies.name !== species.name) {
          result[formeId] = {
            id: formeId,
            name: formeSpecies.name as SpeciesName,
            baseForme: id,
            formeName: formName || undefined,
            isCosmetic: isCosmetic,
            num: species.num,
            spriteNum: species.num,
            category: 'Pokemon',
            generation: formeSpecies.gen as Generation,
            types: species.types as Pokemon['types'],
            baseStats: remapStats(species.baseStats), // fallback to base stats
            abilities: abilities as Pokemon['abilities'],
            evYield: {},
            weightkg: species.weightkg,
            eggGroups: species.eggGroups as Pokemon['eggGroups'],
            hatchSteps: 0,
            genderRatio,
            catchRate: 0,
            baseExp: 0,
            baseFriendship: 0,
            tags: [],
            growthRate: 'Erattic' as GrowthRate, // placeholder until we fill this in from pokeapi
            flavorTextEntries: [],
          };
        }
      }
    }

    const pokemon: Pokemon = {
      id,
      name: species.name as SpeciesName,

      // Formes
      ...(isBase ? {} : { baseForme: Dex.species.get(species.baseSpecies).id as SpeciesId }),
      ...(isBase ? {} : { formeName: species.forme || undefined }),
      ...(isBase ? {} : { isCosmetic: species.isCosmeticForme ?? false }),
      ...(formes ? { formes } : {}),

      // Identity
      num: species.num,
      spriteNum: species.num, // default to national dex number; we'll override this later with pokeapi data where available
      generation: species.gen as Generation,
      category: 'Pokemon', // @pkmn doesn't provide category, so we'll fill this in later from pokeapi
      flavorTextEntries: [], // We'll fill this in later from pokeapi

      // Evolution Chain id comes from pokeapi later. For now, use 0
      evolutionChain: 0 as any,

      // Battle
      types: species.types as Pokemon['types'],
      baseStats: remapStats(species.baseStats),
      abilities: abilities as Pokemon['abilities'],
      evYield: {}, // @pkmn doesn't provide ev yield, so we'll fill this in later

      // Breeding / Physical
      heightm: 0,
      weightkg: species.weightkg,
      eggGroups: species.eggGroups as Pokemon['eggGroups'],
      hatchSteps: 0,
      genderRatio,
      catchRate: 0,
      baseExp: 0,
      baseFriendship: 0,
      growthRate: 'Erratic' as GrowthRate, // placeholder until we fill this in from pokeapi

      tags: [], // We'll fill this in later based on the various fields
    };

    result[id] = pokemon;
  }

  // Sort by num, then alphabetically by name
  // If it has a baseForme, sort by the baseForme's num instead, so that all formes are grouped together
  const sortedResult = Object.fromEntries(
    Object.entries(result).sort(([, a], [, b]) => {
      const aBaseNum = a.baseForme ? (result[a.baseForme]?.num ?? a.num) : a.num;
      const bBaseNum = b.baseForme ? (result[b.baseForme]?.num ?? b.num) : b.num;
      if (aBaseNum !== bBaseNum) {
        return aBaseNum - bBaseNum;
      }
      return a.name.localeCompare(b.name);
    })
  );

  // Write result to file
  await writeDataFile('pokemon.json', sortedResult);
}

if (require.main === module) {
  buildPokemon().catch(err => {
    console.error(err);
    process.exit(1);
  });
}
