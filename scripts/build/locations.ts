import { fetchLocations } from '@utils/pokeapi';
import { writeDataFile } from '@utils/write';
import { slugify } from '@utils/slugify';
import type {
  GameId, LocationId, Region, SpeciesId,
  Location, LocationArea, Encounter, EncounterMethod, EncounterCondition,
} from '@types';

const METHOD_MAP: Record<string, EncounterMethod> = {
  'walk':        'walk',
  'surf':        'surf',
  'old-rod':     'old-rod',
  'good-rod':    'good-rod',
  'super-rod':   'super-rod',
  'rock-smash':  'rock-smash',
  'headbutt':    'headbutt',
  'gift':        'gift',
  'static':      'static',
};

const CONDITION_MAP: Record<string, EncounterCondition> = {
  'time-morning': 'morning',
  'time-day':     'day',
  'time-night':   'night',
  'swarm-yes':    'swarm',
};

const REGION_MAP: Record<string, Region> = {
  'kanto':  'Kanto',
  'johto':  'Johto',
  'hoenn':  'Hoenn',
  'sinnoh': 'Sinnoh',
  'unova':  'Unova',
  'kalos':  'Kalos',
  'alola':  'Alola',
  'galar':  'Galar',
  'hisui':  'Hisui',
  'paldea': 'Paldea',
};

export const buildLocations = async (): Promise<void> => {
  const rawLocations = await fetchLocations();
  const result: Record<string, Location> = {};

  console.log(`    processing ${rawLocations.length} locations...`);

  let skipped = 0;

  for (const raw of rawLocations) {
    const region = raw.region ? REGION_MAP[raw.region.name] : undefined;
    if (!region) { skipped++; continue; }

    const areas: LocationArea[] = [];
    const allGames = new Set<GameId>();

    for (const rawArea of raw.locationareas) {
      if (rawArea.encounters.length === 0) continue;

      const areaName = rawArea.locationareanames[0]?.name ?? rawArea.name;

      // Group encounters with same species/method/levels/rate/conditions across games
      const encounterMap = new Map<string, Encounter>();

      for (const rawEnc of rawArea.encounters) {
        const species = slugify(rawEnc.pokemon.name) as SpeciesId;
        const game = rawEnc.version.name as GameId;
        const method: EncounterMethod = METHOD_MAP[rawEnc.encounterslot.encountermethod.name] ?? 'other';
        const minLevel = rawEnc.min_level;
        const maxLevel = rawEnc.max_level;
        const rate = rawEnc.encounterslot.rarity;
        const conditions = rawEnc.encounterconditionvaluemaps
          .map(m => CONDITION_MAP[m.encounterconditionvalue.name])
          .filter((c): c is EncounterCondition => c != null)
          .sort();

        const key = `${species}|${method}|${minLevel}|${maxLevel}|${rate}|${conditions.join(',')}`;

        allGames.add(game);

        if (encounterMap.has(key)) {
          encounterMap.get(key)!.games.push(game);
        } else {
          const enc: Encounter = { species, method, games: [game], minLevel, maxLevel, rate };
          if (conditions.length > 0) enc.conditions = conditions;
          encounterMap.set(key, enc);
        }
      }

      areas.push({ name: areaName, encounters: Array.from(encounterMap.values()) });
    }

    if (areas.length === 0) { skipped++; continue; }

    const locationId = raw.name as LocationId;

    result[locationId] = {
      id: locationId,
      name: raw.locationnames[0]?.name ?? raw.name,
      region,
      games: Array.from(allGames),
      areas,
    };
  }

  console.log(`    skipped ${skipped} locations (no encounters or unknown region)`);
  await writeDataFile('locations.json', result);
};
