import type { RawAbilityPast, RawEfficacy, RawGameVersion, RawMoveChange, RawMoveValues, RawPokemonTraits, RawStatPast, RawTypePast } from '../pipeline/rawTypes';
import type { HistoryGroup } from './groups';
import type { ChangeRow } from './pokeapiDifference';

export function historyGroups(games: readonly RawGameVersion[]): Map<string, HistoryGroup> {
  return new Map(games.map(({ versiongroup: g }) => [g.name, { id: g.name, generation: g.generation.id, order: g.order }]));
}

export interface MoveValues {
  power: number | null;
  pp: number | null;
  accuracy: number | null;
  type: string;
}

export interface MoveHistory {
  current: MoveValues;
  rows: ChangeRow<MoveValues>[];
}

/** Each move's current PokeAPI values with its change rows, by PokeAPI move name. A move with no type is left out. */
export function moveHistories(values: readonly RawMoveValues[], changes: readonly RawMoveChange[]): Map<string, MoveHistory> {
  const moves = new Map<string, MoveHistory>();
  for (const { name, power, pp, accuracy, type } of values) {
    if (type) moves.set(name, { current: { power, pp, accuracy, type: type.name }, rows: [] });
  }
  for (const { move, versiongroup, power, pp, accuracy, type } of changes) {
    moves.get(move.name)?.rows.push({ versionGroup: versiongroup.name, values: { power, pp, accuracy, type: type?.name ?? null } });
  }
  return moves;
}

/** A past row holds up to and including its generation, so a value at `generation` comes from the earliest row at or after it. */
function pastAt<T extends { generation_id: number }>(rows: readonly T[], generation: number, place: (row: T) => string): Map<string, T> {
  const hits = new Map<string, T>();
  for (const row of rows) {
    if (row.generation_id < generation) continue;
    const hit = hits.get(place(row));
    if (!hit || row.generation_id < hit.generation_id) hits.set(place(row), row);
  }
  return hits;
}

const byPokemon = <T extends { pokemon: { name: string } }>(rows: readonly T[]): Map<string, T[]> => {
  const map = new Map<string, T[]>();
  for (const row of rows) {
    const list = map.get(row.pokemon.name);
    if (list) list.push(row);
    else map.set(row.pokemon.name, [row]);
  }
  return map;
};

export interface PokemonValues {
  /** Type names in slot order. */
  types: string[];
  /** Ability name by PokeAPI slot. Slot 3 is the hidden ability. */
  abilities: Record<number, string>;
}

/** PokeAPI's types and abilities of every pokemon, as of a generation. */
export function pokemonValues(current: readonly RawPokemonTraits[], typePast: readonly RawTypePast[], abilityPast: readonly RawAbilityPast[]) {
  const traits = new Map(current.map(p => [p.name, p]));
  const types = byPokemon(typePast);
  const abilities = byPokemon(abilityPast);
  return (name: string, generation: number): PokemonValues | undefined => {
    const now = traits.get(name);
    if (!now) return undefined;
    // Past type rows replace the whole list of their generation, so a dropped second slot stays dropped.
    const pastTypes = (types.get(name) ?? []).filter(r => r.generation_id >= generation);
    const held = Math.min(...pastTypes.map(r => r.generation_id));
    const typeRows = pastTypes.length ? pastTypes.filter(r => r.generation_id === held) : now.pokemontypes;
    const slots: Record<number, string> = Object.fromEntries(now.pokemonabilities.map(a => [a.slot, a.ability.name]));
    for (const row of pastAt(abilities.get(name) ?? [], generation, r => String(r.slot)).values()) {
      if (row.ability) slots[row.slot] = row.ability.name;
      else delete slots[row.slot];
    }
    return { types: [...typeRows].sort((a, b) => a.slot - b.slot).map(r => r.type.name), abilities: slots };
  };
}

/** PokeAPI's base stats as of a generation. Generation 1 holds one `special` stat. */
export function pastStats(past: readonly RawStatPast[]) {
  const rows = byPokemon(past);
  return (name: string, current: Readonly<Record<string, number>>, generation: number): Record<string, number> => {
    const stats = { ...current };
    const hits = pastAt(rows.get(name) ?? [], generation, r => r.stat.name);
    for (const [stat, row] of hits) if (stat !== 'special') stats[stat] = row.base_stat;
    // Applied last, so a later generation's split Special row never overwrites it.
    const special = hits.get('special');
    if (generation === 1 && special) stats['special-attack'] = stats['special-defense'] = special.base_stat;
    return stats;
  };
}

/**
 * PokeAPI's effort yields as of a generation, by stat. A pokemon without a past row keeps the current yield.
 * Only a row that repeats the base stat which followed it sets an effort. On a base stat change PokeAPI's effort is
 * unreliable: Delcatty's Speed row reads 0 and Alakazam's Special Defense row reads 3.
 */
export function pastEfforts(past: readonly RawStatPast[]) {
  const rows = byPokemon(past.filter(r => r.stat.name !== 'special'));
  return (name: string, current: readonly { base_stat: number; effort: number; stat: { name: string } }[], generation: number): Record<string, number> => {
    const efforts = Object.fromEntries(current.map(s => [s.stat.name, s.effort]));
    const base = Object.fromEntries(current.map(s => [s.stat.name, s.base_stat]));
    const newestFirst = (rows.get(name) ?? []).filter(r => r.generation_id >= generation).sort((a, b) => b.generation_id - a.generation_id);
    for (const row of newestFirst) {
      if (row.base_stat === base[row.stat.name]) efforts[row.stat.name] = row.effort;
      else base[row.stat.name] = row.base_stat;
    }
    return efforts;
  };
}

/** PokeAPI's type chart as of a generation, as damage factors in percent keyed `<damage type>:<target type>`. */
export function efficacyAt(current: readonly RawEfficacy[], past: readonly (RawEfficacy & { generation_id: number })[], generation: number): Map<string, number> {
  const pair = (r: RawEfficacy) => `${r.damage.name}:${r.target.name}`;
  const chart = new Map(current.map(r => [pair(r), r.damage_factor]));
  for (const [key, row] of pastAt(past, generation, pair)) chart.set(key, row.damage_factor);
  return chart;
}
