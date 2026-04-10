import { Dex } from '@pkmn/dex';
import { writeDataFile } from '../utils/write';
import { slugify } from '../utils/slugify';
import { log } from '../utils/logger';
import type { Learnset, LearnMethod, LearnRecord } from '../../src/types/learnset';
import type { SpeciesId, MoveId, Generation } from '../../src/types';

const decodeSource = (source: string): {generation: Generation, method: LearnMethod, level?: number, eventIndex?: number} | null => {
  const gen = parseInt(source[0]!) as Generation;
  if (isNaN(gen) || gen < 1 || gen > 9) return null;

  const rest = source.slice(1);
  const methodChar = rest[0];

  switch (methodChar) {
    case 'L': {
      const level = parseInt(rest.slice(1));
      return { generation: gen, method: 'level-up', level: isNaN(level) ? undefined : level };
    }
    case 'M': return { generation: gen, method: 'tm' };
    case 'T': return { generation: gen, method: 'tutor' };
    case 'E': {
      const eventIndex = parseInt(rest.slice(1));
      return { generation: gen, method: 'event', eventIndex: isNaN(eventIndex) ? undefined : eventIndex };
    }
    case 'S': {
      const eventIndex = parseInt(rest.slice(1));
      return { generation: gen, method: 'event', eventIndex: isNaN(eventIndex) ? undefined : eventIndex };
    }
    case 'R': return { generation: gen, method: 'reminder' };
    case 'V': return { generation: gen, method: 'transfer' };
    case 'D': return { generation: gen, method: 'form-change' };
    default: return null;
  }
}

export const buildLearnsets = async (): Promise<void> => {
  const allSpecies = Dex.species.all();
  const result: Record<string, Learnset> = {};

  let built = 0;
  let skipped = 0;

  for (const species of allSpecies) {
    if (species.isNonstandard && species.isNonstandard !== 'Past') continue;
    if (species.num <= 0) continue;

    const speciesSlug = slugify(species.name) as SpeciesId;

    let learnsetData;
    try {
      learnsetData = await Dex.learnsets.get(species.name);
    } catch {
      await log('learnsets:error', `failed to get learnset for ${speciesSlug}`);
      skipped++;
      continue;
    }

    if (!learnsetData.learnset || Object.keys(learnsetData.learnset).length === 0) {
      skipped++;
      continue;
    }

    const moves: Record<string, LearnRecord[]> = {};

    for (const [moveId, sources] of Object.entries(learnsetData.learnset)) {
      if (!sources) continue;

      const moveSlug = slugify(moveId) as MoveId;
      const records: LearnRecord[] = [];

      for (const source of sources) {
        const decoded = decodeSource(source);
        if (!decoded) {
          await log('learnsets:unknown-source', `${speciesSlug} / ${moveSlug}: ${source}`);
          continue;
        }

        const record: LearnRecord = {
          method: decoded.method,
          generation: decoded.generation,
          games: [], // game-level detail not in @pkmn/dex — supplement later if needed
        };

        if (decoded.level !== undefined)      record.level       = decoded.level;

        records.push(record);
      }

      if (records.length > 0) moves[moveSlug] = records;
    }

    result[speciesSlug] = {
      speciesId: speciesSlug,
      moves,
    };

    built++;
  }

  console.log(`  built: ${built} learnsets, skipped: ${skipped}`);
  await writeDataFile('learnsets.json', result);
}
