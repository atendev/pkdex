import type { z } from 'zod';
import { ID_PATTERN, toId } from '../ids/toId.ts';
import type { PokeapiCsvData, PokeapiCsvTableName } from '../history/pokeapiCsvSource.ts';
import {
  CONQUEST_WARRIOR_STATS, ConquestAbilitySchema, ConquestEpisodeSchema, ConquestKingdomSchema, ConquestMovesSchema, ConquestSkillSchema, ConquestSpeciesSchema, ConquestWarriorSchema,
} from '../schema/conquest.ts';

type Joined = Readonly<Record<string, { sourceIds: { pokeapi?: string } }>>;
export interface ConquestRecords {
  species: Joined;
  moves: Joined;
  abilities: Joined;
  items: Joined;
  types: Joined;
}

export interface Conquest {
  species: Record<string, z.infer<typeof ConquestSpeciesSchema>>;
  moves: z.infer<typeof ConquestMovesSchema>;
  abilities: Record<string, z.infer<typeof ConquestAbilitySchema>>;
  warriors: Record<string, z.infer<typeof ConquestWarriorSchema>>;
  skills: Record<string, z.infer<typeof ConquestSkillSchema>>;
  kingdoms: Record<string, z.infer<typeof ConquestKingdomSchema>>;
  episodes: Record<string, z.infer<typeof ConquestEpisodeSchema>>;
}

type Row = Readonly<Record<string, string>>;
/** PokeAPI numbers its Conquest-only abilities from here. */
const FIRST_CONQUEST_ABILITY = 10000;
const GENDERS: Readonly<Record<string, 'female' | 'male'>> = { '1': 'female', '2': 'male' };

const fail = (where: string, why: string): never => { throw new Error(`Conquest ${where}: ${why}`); };
const filled = <T extends object>(record: T): T => Object.fromEntries(Object.entries(record).filter(([, value]) => value !== undefined)) as T;
const number = (cell: string): number | undefined => (cell === '' ? undefined : Number(cell));
const sorted = <T>(entries: [string, T][]): Record<string, T> => Object.fromEntries(entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

/** Builds `data/conquest/` from PokeAPI's CSV tables. A row that joins to no record of the build fails it. */
export function buildConquest(csv: PokeapiCsvData, records: ConquestRecords): Conquest {
  const table = (name: PokeapiCsvTableName): Row[] =>
    csv.tables[name].rows.map(cells => Object.fromEntries(csv.tables[name].header.map((column, i) => [column, cells[i]!])));
  const lookup = <V>(entries: Iterable<[string, V]>, what: string) => {
    const map = new Map(entries);
    return (key: string): V => map.get(key) ?? fail(what, `has no row ${key}`);
  };
  const groupBy = (name: PokeapiCsvTableName, column: string) => {
    const map = new Map<string, Row[]>();
    for (const row of table(name)) map.set(row[column]!, [...(map.get(row[column]!) ?? []), row]);
    return (key: string): Row[] => map.get(key) ?? [];
  };
  const column = (name: PokeapiCsvTableName, key: string, value: string) => lookup(table(name).map(r => [r[key]!, r[value]!]), name);
  const optional = <V>(cell: string, of: (key: string) => V): V | undefined => (cell === '' ? undefined : of(cell));

  const slug = (name: PokeapiCsvTableName) => {
    const identifier = column(name, 'id', 'identifier');
    return (key: string): string => {
      const id = identifier(key);
      return ID_PATTERN.test(id) ? id : fail(name, `identifier ${id} is not an ID`);
    };
  };
  const joined = (name: PokeapiCsvTableName, built: Joined) => {
    const identifier = column(name, 'id', 'identifier');
    const ids = new Map(Object.entries(built).flatMap(([id, r]) => (r.sourceIds.pokeapi === undefined ? [] : [[r.sourceIds.pokeapi, id] as const])));
    return (key: string): string => ids.get(identifier(key)) ?? fail(name, `${identifier(key)} is no record of the build`);
  };

  const speciesId = joined('pokemon_species', records.species);
  const moveId = joined('moves', records.moves);
  const itemId = joined('items', records.items);
  const typeId = joined('types', records.types);
  const mainAbilityId = joined('abilities', records.abilities);
  const warriorId = slug('conquest_warriors');
  const skillId = slug('conquest_warrior_skills');
  const kingdomId = slug('conquest_kingdoms');
  const episodeId = slug('conquest_episodes');
  const archetypeId = slug('conquest_warrior_archetypes');

  const abilityName = column('ability_names', 'ability_id', 'name');
  const conquestAbilities = new Map<string, z.input<typeof ConquestAbilitySchema>>();
  const abilityId = (key: string): string => {
    if (Number(key) < FIRST_CONQUEST_ABILITY) {
      const id = mainAbilityId(key);
      conquestAbilities.set(id, { id });
      return id;
    }
    const id = toId(abilityName(key));
    if (Object.hasOwn(records.abilities, id)) return fail('abilities', `${id} is both a Conquest-only and a main-series ability`);
    conquestAbilities.set(id, { id, name: abilityName(key) });
    return id;
  };

  const stats = column('conquest_stats', 'id', 'identifier');
  const statRows = groupBy('conquest_pokemon_stats', 'pokemon_species_id');
  const abilityRows = groupBy('conquest_pokemon_abilities', 'pokemon_species_id');
  const move = column('conquest_pokemon_moves', 'pokemon_species_id', 'move_id');
  const evolutions = new Map(table('conquest_pokemon_evolution').map(r => [r.evolved_species_id!, r]));
  const evolution = (row: Row) => filled({
    stat: optional(row.required_stat_id!, key => ({ name: stats(key), minimum: Number(row.minimum_stat) })),
    minimumLink: number(row.minimum_link!),
    kingdom: optional(row.kingdom_id!, kingdomId),
    warriorGender: optional(row.warrior_gender_id!, key => GENDERS[key]),
    item: optional(row.item_id!, itemId),
    koRequired: row.recruiting_ko_required === '1' || undefined,
  });
  const species = table('pokemon_species').filter(r => r.conquest_order !== '').map(r => {
    const id = speciesId(r.id!);
    const evolved = evolutions.get(r.id!);
    return [id, ConquestSpeciesSchema.parse(filled({
      id,
      galleryNumber: Number(r.conquest_order),
      // The energy stat is named by PokeAPI and holds no value for any species.
      stats: Object.fromEntries(statRows(r.id!).map(s => [stats(s.conquest_stat_id!), Number(s.base_stat)])),
      move: moveId(move(r.id!)),
      abilities: abilityRows(r.id!).sort((a, b) => Number(a.slot) - Number(b.slot)).map(a => abilityId(a.ability_id!)),
      evolution: evolved && evolution(evolved),
    }))] as [string, Conquest['species'][string]];
  });

  const byNumber = <T extends { id: number }>(entries: T[]) => Object.fromEntries(entries.map(e => [String(e.id), e]));
  const rangeProse = lookup(table('conquest_move_range_prose').map(r => [r.conquest_move_range_id!, r]), 'conquest_move_range_prose');
  const displacementProse = lookup(table('conquest_move_displacement_prose').map(r => [r.move_displacement_id!, r]), 'conquest_move_displacement_prose');
  const moves = ConquestMovesSchema.parse({
    moves: sorted(table('conquest_move_data').map(r => {
      const id = moveId(r.move_id!);
      return [id, filled({
        id, power: number(r.power!), accuracy: number(r.accuracy!), effectChance: number(r.effect_chance!),
        effect: Number(r.effect_id), range: Number(r.range_id), displacement: number(r.displacement_id!),
      })];
    })),
    effects: byNumber(table('conquest_move_effect_prose').map(r => ({ id: Number(r.conquest_move_effect_id), shortEffect: r.short_effect!, effect: r.effect! }))),
    ranges: byNumber(table('conquest_move_ranges').map(r => ({ id: Number(r.id), name: rangeProse(r.id!).name!, description: rangeProse(r.id!).description!, targets: Number(r.targets) }))),
    displacements: byNumber(table('conquest_move_displacements').map(r => {
      const prose = displacementProse(r.id!);
      return filled({ id: Number(r.id), name: prose.name!, shortEffect: prose.short_effect!, effect: prose.effect!, affectsTarget: r.affects_target === '1' ? true : undefined });
    })),
  });

  const warriorName = column('conquest_warrior_names', 'warrior_id', 'name');
  const warriorStats = column('conquest_warrior_stats', 'id', 'identifier');
  const specialties = groupBy('conquest_warrior_specialties', 'warrior_id');
  const ranks = groupBy('conquest_warrior_ranks', 'warrior_id');
  const rankStats = groupBy('conquest_warrior_rank_stat_map', 'warrior_rank_id');
  const links = groupBy('conquest_max_links', 'warrior_rank_id');
  const transformations = new Map(table('conquest_warrior_transformation').map(r => [r.transformed_warrior_rank_id!, r]));
  const listedSpecies = groupBy('conquest_transformation_pokemon', 'transformation_id');
  const listedWarriors = groupBy('conquest_transformation_warriors', 'transformation_id');
  const transformation = (row: Row) => {
    const rank = row.transformed_warrior_rank_id!;
    const species = listedSpecies(rank).map(r => speciesId(r.pokemon_species_id!));
    const warriors = listedWarriors(rank).map(r => warriorId(r.present_warrior_id!));
    return filled({
      automatic: row.is_automatic === '1' || undefined,
      requiredLink: number(row.required_link!),
      completedEpisode: optional(row.completed_episode_id!, episodeId),
      currentEpisode: optional(row.current_episode_id!, episodeId),
      distantWarrior: optional(row.distant_warrior_id!, warriorId),
      femaleWarlords: number(row.female_warlord_count!),
      pokemonCount: number(row.pokemon_count!),
      collectionType: optional(row.collection_type_id!, typeId),
      warriorCount: number(row.warrior_count!),
      species: species.length ? species : undefined,
      warriors: warriors.length ? warriors : undefined,
    });
  };
  const warriors = table('conquest_warriors').map(w => {
    const id = warriorId(w.id!);
    return [id, ConquestWarriorSchema.parse(filled({
      id,
      name: warriorName(w.id!),
      archetype: optional(w.archetype_id!, archetypeId),
      gender: GENDERS[w.gender_id!],
      specialties: specialties(w.id!).sort((a, b) => Number(a.slot) - Number(b.slot)).map(s => typeId(s.type_id!)),
      ranks: ranks(w.id!).sort((a, b) => Number(a.rank) - Number(b.rank)).map(r => {
        const held = new Map(rankStats(r.id!).map(s => [warriorStats(s.warrior_stat_id!), Number(s.base_stat)]));
        const into = transformations.get(r.id!);
        return filled({
          rank: Number(r.rank),
          skill: skillId(r.skill_id!),
          stats: Object.fromEntries(CONQUEST_WARRIOR_STATS.map(stat => [stat, held.get(stat)])),
          transformation: into && transformation(into),
          linkLimits: sorted(links(r.id!).map(l => [speciesId(l.pokemon_species_id!), Number(l.max_link)])),
        });
      }),
    }))] as [string, Conquest['warriors'][string]];
  });

  const skillName = column('conquest_warrior_skill_names', 'skill_id', 'name');
  const kingdomName = column('conquest_kingdom_names', 'kingdom_id', 'name');
  const episodeName = column('conquest_episode_names', 'episode_id', 'name');
  const episodeWarriors = groupBy('conquest_episode_warriors', 'episode_id');

  return {
    species: sorted(species),
    moves,
    abilities: sorted([...conquestAbilities].map(([id, a]) => [id, ConquestAbilitySchema.parse(a)])),
    warriors: sorted(warriors),
    skills: sorted(table('conquest_warrior_skills').map(r => [skillId(r.id!), ConquestSkillSchema.parse({ id: skillId(r.id!), name: skillName(r.id!) })])),
    kingdoms: sorted(table('conquest_kingdoms').map(r => [kingdomId(r.id!), ConquestKingdomSchema.parse({ id: kingdomId(r.id!), name: kingdomName(r.id!), type: typeId(r.type_id!) })])),
    episodes: sorted(table('conquest_episodes').map(r => {
      const warriors = episodeWarriors(r.id!).map(e => warriorId(e.warrior_id!));
      return [episodeId(r.id!), ConquestEpisodeSchema.parse(filled({ id: episodeId(r.id!), name: episodeName(r.id!), warriors: warriors.length ? warriors : undefined }))];
    })),
  };
}
