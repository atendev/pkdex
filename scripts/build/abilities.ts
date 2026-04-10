import { Dex } from '@pkmn/dex';
import { writeDataFile } from '../utils/write';
import { slugify } from '../utils/slugify';
import type { Ability } from '../../src/types/ability';
import type { AbilityId, Generation } from '../../src/types';
import type { AbilityTag } from '../../src/types/tag';

// @pkmn ability flags → AbilityTag values
const tagsFromAbility = (ability: ReturnType<typeof Dex.abilities.get>): AbilityTag[] => {
  const tags: AbilityTag[] = [];

  if (ability.suppressWeather) tags.push('suppresses-weather' as AbilityTag);

  // flags is a sparse object on Ability — check known keys
  const flags = ability.flags as Record<string, 1 | undefined>;
  if (flags['breakable'])  tags.push('breakable' as AbilityTag);   // suppressed by Mold Breaker etc.
  if (flags['cantsuppress']) tags.push('cant-suppress' as AbilityTag); // Neutralizing Gas can't suppress

  return tags;
}

export const buildAbilities = async (): Promise<void> => {
  const allAbilities = Dex.abilities.all();
  const result: Record<string, Ability> = {};

  for (const ability of allAbilities) {
    if (ability.isNonstandard && ability.isNonstandard !== 'Past') continue;
    if (ability.num <= 0) continue;

    const id = slugify(ability.name) as AbilityId;

    const entry: Ability = {
      id,
      name: ability.name,
      generation: ability.gen as Generation,
      tags: tagsFromAbility(ability),
      effect: ability.desc || ability.shortDesc || '',
      shortEffect: ability.shortDesc || ability.desc || '',
    };

    result[id] = entry;
  }

  await writeDataFile('abilities.json', result);
}
