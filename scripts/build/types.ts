import { Dex } from '@pkmn/dex';
import { writeDataFile } from '../utils/write';
import { slugify } from '../utils/slugify';
import type { TypeId, Generation, PokemonType } from '../../src/types';
import type { Type } from '../../src/types/type';

// damageTaken values from @pkmn/dex:
// 0 = normal (1x), 1 = weakness (2x), 2 = resistance (0.5x), 3 = immunity (0x)

export async function buildTypes(): Promise<void> {
  const allTypes = Dex.types.all();
  const result: Record<string, Type> = {};

  for (const type of allTypes) {
    if (!type.exists) continue;
    // Skip ??? and Stellar for matchup purposes — they have no standard interactions
    if (type.name === '???' || type.name === 'Stellar') continue;

    const id = slugify(type.name) as TypeId;

    const immunities: PokemonType[] = [];
    const weaknesses: PokemonType[] = [];
    const resistances: PokemonType[] = [];

    for (const [attackingType, value] of Object.entries(type.damageTaken)) {
      const t = attackingType as PokemonType;
      if (value === 3) immunities.push(t);
      else if (value === 1) weaknesses.push(t);
      else if (value === 2) resistances.push(t);
      // 0 = normal, skip
    }

    const entry: Type = {
      id,
      name: type.name as PokemonType,
      generation: type.gen as Generation,
      immunities,
      weaknesses,
      resistances,
    };

    result[id] = entry;
  }

  await writeDataFile('types.json', result);
}
