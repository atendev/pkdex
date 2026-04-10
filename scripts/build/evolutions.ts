import { fetchEvolutionChains } from '../utils/pokeapi';
import { writeDataFile } from '../utils/write';
import { slugify } from '../utils/slugify';
import type { EvolutionChain, ChainLink, EvolutionDetail } from '../../src/types/evolution';
import type { SpeciesId, ItemId, MoveId, PokemonType, EvolutionChainId, LocationId } from '../../src/types';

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
