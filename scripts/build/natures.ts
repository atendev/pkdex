import { Dex } from '@pkmn/dex';
import { writeDataFile } from '../utils/write';
import { slugify } from '../utils/slugify';
import type { NatureId, StatKey } from '../../src/types';
import type { Nature } from '../../src/types/nature';

// @pkmn StatID → your StatKey (only the 5 that natures affect)
const STAT_MAP: Record<string, StatKey> = {
  atk: 'attack',
  def: 'defense',
  spa: 'specialAttack',
  spd: 'specialDefense',
  spe: 'speed',
};

export const buildNatures = async (): Promise<void> => {
  const allNatures = Dex.natures.all();
  const result: Record<string, Nature> = {};

  for (const nature of allNatures) {
    if (!nature.exists) continue;

    const id = slugify(nature.name) as NatureId;

    const entry: Nature = {
      id,
      name: nature.name,
      increased: nature.plus ? STAT_MAP[nature.plus] ?? null : null,
      decreased: nature.minus ? STAT_MAP[nature.minus] ?? null : null,
    };

    result[id] = entry;
  }

  await writeDataFile('natures.json', result);
}
