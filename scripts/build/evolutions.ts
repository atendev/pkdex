import { fetchEvolutionChains } from '@utils/pokeapi';
import { writeDataFile } from '@utils/write';
import { slugify } from '@utils/slugify';
import type { SpeciesId, ItemId, MoveId, PokemonType, EvolutionChainId, LocationId, EvolutionChain, ChainLink, EvolutionDetail, Pokemon } from '@types';
import { loadJson } from '@utils/read';
import { fetchBulbapediaEvolutionSection, parseEvolutionSection, type EvoStep } from '@utils/bulbapedia';
import { log } from '@utils/logger';
import cliProgress from 'cli-progress';

type RawEvolution = {
  min_level: number | null;
  min_happiness: number | null;
  min_beauty: number | null;
  min_affection: number | null;
  needs_overworld_rain: boolean;
  turn_upside_down: boolean;
  time_of_day: string;
  gender_id: number | null;
  location_id: number | null;
  relative_physical_stats: number | null;
  held_item_id: number | null;
  item: { name: string } | null;
  move: { name: string } | null;
  type: { name: string } | null;
  party_type_id: number | null;
  evolutiontrigger: { name: string };
};

const buildEvolutionDetail = (raw: RawEvolution): EvolutionDetail => {
  const detail: EvolutionDetail = {
    trigger: {
      name: raw.evolutiontrigger.name as EvolutionDetail['trigger']['name'],
      description: '',
    },
  };

  if (raw.min_level != null)               detail.minLevel              = raw.min_level;
  if (raw.min_happiness != null)           detail.minHappiness          = raw.min_happiness;
  if (raw.min_beauty != null)              detail.minBeauty             = raw.min_beauty;
  if (raw.min_affection != null)           detail.minAffection          = raw.min_affection;
  if (raw.needs_overworld_rain)            detail.needsOverworldRain    = true;
  if (raw.turn_upside_down)               detail.turnUpsideDown         = true;
  if (raw.location_id != null) detail.location = String(raw.location_id) as unknown as LocationId;
  if (raw.held_item_id != null)            detail.heldItem              = String(raw.held_item_id) as unknown as ItemId;
  if (raw.item?.name)                      detail.item                  = slugify(raw.item.name) as ItemId;
  if (raw.move?.name)                      detail.knownMove             = slugify(raw.move.name) as MoveId;
  if (raw.type?.name)                      detail.knownMoveType         = raw.type.name as PokemonType;
  if (raw.gender_id === 1)                 detail.gender                = 'F';
  if (raw.gender_id === 2)                 detail.gender                = 'M';
  if (raw.relative_physical_stats != null) detail.relativePhysicalStats = raw.relative_physical_stats as -1 | 0 | 1;

  return detail;
}

export const buildEvolutions = async (): Promise<void> => {
  const rawChains = await fetchEvolutionChains();
  const result: Record<string, EvolutionChain> = {};

  for (const rawChain of rawChains) {
    // Build id → species data lookup
    const idToSpecies = new Map<number, {
      slug: SpeciesId;
      evolvesFromId: number | null;
      details: EvolutionDetail[];
    }>();

    let rootId = -1;

    for (const species of rawChain.pokemonspecies) {
      const slug = slugify(species.name) as SpeciesId;
      const details = species.pokemonevolutions.map(buildEvolutionDetail);

      idToSpecies.set(species.id, {
        slug,
        evolvesFromId: species.evolves_from_species_id,
        details,
      });

      if (species.evolves_from_species_id === null) rootId = species.id;
    }

    if (rootId === -1) continue;

    // Build parent → children map
    const childrenOf = new Map<number, number[]>();
    for (const [id, data] of idToSpecies) {
      if (data.evolvesFromId === null) continue;
      const siblings = childrenOf.get(data.evolvesFromId) ?? [];
      siblings.push(id);
      childrenOf.set(data.evolvesFromId, siblings);
    }

    // Recursively build ChainLink tree from a given parent
    const buildLinks = (parentId: number): ChainLink[] => {
      const childIds = childrenOf.get(parentId) ?? [];
      return childIds.map(childId => {
        const child = idToSpecies.get(childId)!;
        return {
          species: child.slug,
          evolutionDetails: child.details,
          evolvesTo: buildLinks(childId),
        };
      });
    }

    const root = idToSpecies.get(rootId)!;

    result[String(rawChain.id)] = {
      id: rawChain.id as unknown as EvolutionChainId,
      babyTriggerItem: null,
      baseSpecies: root.slug,
      allSpecies: Array.from(idToSpecies.values()).map(s => s.slug),
      chain: {
        species: root.slug,
        evolutionDetails: [], // root has no conditions to reach it
        evolvesTo: buildLinks(rootId),
      },
    };
  }

  await writeDataFile('evolutions.json', result);
}

const REGIONAL_SUFFIXES = ['alola', 'galar', 'hisui', 'paldea', 'white-striped', 'red-striped', 'blue-striped']

const stripFormSuffix = (slug: string): string => {
  for (const suffix of REGIONAL_SUFFIXES) {
    if (slug.endsWith(`-${suffix}`)) return slug.slice(0, -(suffix.length + 1))
  }
  return slug
}

// Supplementary data scraped from Bulbapedia to fill regional variation
// gaps in PokeAPI (e.g. Galarian Meowth → Perrserker, Hisuian Zorua → Zoroark).
export const buildEvolutionSupplement = async (): Promise<void> => {
  const evolutions = await loadJson<Record<string, EvolutionChain>>('evolutions.json') as Record<string, EvolutionChain>;
  const pokemon = await loadJson<Record<string, Pokemon>>('pokemon.json') as Record<string, Pokemon>;

  const chains_list = Object.values(evolutions);
  const multibar = new cliProgress.MultiBar({
    format: 'Evo supplement [{bar}] {percentage}% | {value}/{total} | {slug}',
    clearOnComplete: true,
  }, cliProgress.Presets.shades_classic);
  const bar = multibar.create(chains_list.length, 0, { slug: '' });
  const barLog = (msg: string) => multibar.log(msg + '\n');

  console.log('Building evolution supplement...');
  const startTime = Date.now();

  for (const chain of chains_list) {
    const baseSpecies = chain.baseSpecies;
    const chainLinks = chain.chain;

    bar.increment(1, { slug: baseSpecies });

    const html = await fetchBulbapediaEvolutionSection(pokemon[baseSpecies]?.name ?? baseSpecies);
    if (!html) {
      log('buildEvolutionSupplement', `Failed to fetch evolution section for ${baseSpecies}`);
      continue;
    }

    const chains = parseEvolutionSection(html);
    if (chains.length === 0) continue; // no evo data found, skip

    for (const { formLabel, steps, description } of chains) {
      if (steps.length === 0) continue; // no evo steps found, skip
      // if (!formLabel) continue; // don't care about non-forms

      for (const step of steps) {
        const { from, to, condition, gender, items, note } = step;

        const fromSpecies = from.replace(/-m$/, '') as SpeciesId;
        const fromBaseSpecies = stripFormSuffix(fromSpecies as string) as SpeciesId;
        const toSpecies = to.replace(/-m$/, '') as SpeciesId;

        // Find the 'to' species in the current chain
        // Need to replace -m since base forms don't include -m
        // If -f it WILL be separate
        const toLink = findChainLink(chainLinks, toSpecies);

        barLog(`Processing evo step from '${from}' to '${to}' with condition '${condition}' for ${baseSpecies}`);

        // If not found, this is likely missing.
        if (!toLink) {
          const fromLink = findChainLink(chainLinks, fromSpecies) || findChainLink(chainLinks, fromBaseSpecies);
          if (fromLink){
            const newLink = createNewChainLink(to as SpeciesId, step, description);
            newLink.evolutionDetails[0]!.requiredForme = from as SpeciesId;
            fromLink.evolvesTo.push(newLink);
            chain.allSpecies.push(to as SpeciesId);
          } else {
            log('buildEvolutionSupplement', `Failed to find '${from}' in evolution chain for ${baseSpecies} while processing evo step to '${to}' with condition '${condition}'`);
            barLog(`Failed to find '${from}' in evolution chain for ${baseSpecies} while processing evo step to '${to}' with condition '${condition}'`);
          }
        } else {
          // Patch link with required forme
          const evoDetail = toLink.evolutionDetails[0];
          if (evoDetail) {
            evoDetail.requiredForme = from as SpeciesId;
          } else {
            log('buildEvolutionSupplement', `No evolution details found for '${to}' in evolution chain for ${baseSpecies} while processing evo step with condition '${condition}'`);
            barLog(`No evolution details found for '${to}' in evolution chain for ${baseSpecies} while processing evo step with condition '${condition}'`);
          }
        }
      }
    }
  }

  multibar.stop();
  console.log(`Finished building evolution supplement in ${Date.now() - startTime}ms`);
  await writeDataFile('evolutions.json', evolutions);
}

const findChainLink = (baseLink: ChainLink, targetSpecies: SpeciesId): ChainLink | null => {
  if (baseLink.species === targetSpecies) return baseLink;

  for (const childLink of baseLink.evolvesTo) {
    const found = findChainLink(childLink, targetSpecies);
    if (found) return found;
  }

  return null;
}

const createNewChainLink = (species: SpeciesId, step: EvoStep, description?: string): ChainLink => {
  const { condition, gender, items, note } = step;

  if (species === 'annihilape') {
    console.log('Creating new chain link for annihilape with condition:', condition);
  }

  const { trigger, item, heldItem, knownMove, knownMoveType, minLevel, minHappiness, minBeauty, minAffection, timeOfDay, needsMultiplayer, needsOverworldRain, partySpecies, partyType, relativePhysicalStats, tradeSpecies, turnUpsideDown, region, requiredForme, location, baseForme, usedMove, minMoveCount, minSteps, minDamageTaken } = parseCondition(step, description);

  const evolutionDetail: EvolutionDetail = {
    trigger: trigger ?? { name: 'other', description: condition },
    item,
    heldItem,
    knownMove,
    gender: gender as EvolutionDetail['gender'] | undefined,
    knownMoveType,
    minLevel,
    minHappiness,
    minBeauty,
    minAffection,
    timeOfDay: timeOfDay as EvolutionDetail['timeOfDay'] | undefined,
    needsMultiplayer,
    needsOverworldRain,
    partySpecies,
    partyType,
    relativePhysicalStats,
    tradeSpecies,
    turnUpsideDown,
    region,
    requiredForme,
    location,
    baseForme,
    usedMove,
    minMoveCount,
    minSteps,
    minDamageTaken,
  };

  const newLink: ChainLink = {
    species,
    evolutionDetails: [evolutionDetail],
    evolvesTo: [],
  } as ChainLink;

  return newLink;
}

const parseCondition = (step: EvoStep, description?: string): Partial<EvolutionDetail> => {
  const { condition, gender, items } = step;

  let details: Partial<EvolutionDetail> = {};

  details.trigger = { name: 'other' } as EvolutionDetail['trigger'];

  let genderCondition;

  if (gender || ['male', 'female'].includes(condition)) {
    const temp = gender ? gender : (condition.includes('female') ? 'female' : condition.includes('male') ? 'male' : undefined);

    if (temp) {
      genderCondition = temp ? (temp === 'male' ? 'M' : 'F') : undefined as EvolutionDetail['gender'] | undefined;
    }
  }

  if (condition.includes('trade')) {
    const tradeFor = condition.match(/trade for (\w+)/)?.[1] as SpeciesId | undefined;
    const tradeItem = condition.match(/trade\.*holding (\w+)/)?.[1] as ItemId | undefined;
    details.trigger.name = 'trade';
    details.needsMultiplayer = true;
    if (tradeFor) details.tradeSpecies = tradeFor;
    if (tradeItem) details.heldItem = tradeItem;
  }

  if (items && items.includes(condition)) {
    details.trigger.name = 'use-item';
    details.item = items.find(item => condition.includes(item)) as ItemId | undefined;
  }

  if (condition.includes('knowing')) {
    const move = condition.match(/knowing (\w+)/)?.[1] as MoveId | undefined;
    const type = condition.match(/knowing a (\w+)-type move/)?.[1] as PokemonType | undefined;

    details.knownMove = move;
    details.knownMoveType = type;
  }

  if (condition.includes('using')) {
    const move = condition.match(/using (\w+)/)?.[1] as MoveId | undefined;
    const times = condition.match(/using \w+ (\d+) times/)?.[1];
    details.trigger.name = 'use-move';
    details.usedMove = move;
    if (times) details.minMoveCount = parseInt(times, 10);
  }

  if (condition.includes('party')) {
    const partySpecies = condition.match(/with (\w+) in party/)?.[1] as SpeciesId | undefined;
    const partyType = condition.match(/with (\w+)-type in party/)?.[1] as PokemonType | undefined;
    details.partySpecies = partySpecies;
    details.partyType = partyType;
  }

  if (condition.includes('day')) {
    details.timeOfDay = 'day';
  } else if (condition.includes('night')) {
    details.timeOfDay = 'night';
  }

  if (condition.includes('in areas')) {
    const location = condition.match(/in areas?(\swith)? (.+)/)?.[1] as LocationId | undefined;
    if (location) details.location = location;
  } else if (condition.includes('at')) {
    const location = condition.match(/at (.+)/)?.[1] as LocationId | undefined;
    if (location) details.location = location;
  }

  if (condition.includes('level')) {
    details.trigger.name = 'level-up';
    const level = condition.match(/level (\d+)/)?.[1];
    if (level) details.minLevel = parseInt(level, 10);
  }

  details.trigger.description = condition;
  details.gender = genderCondition;
  return details;
}
