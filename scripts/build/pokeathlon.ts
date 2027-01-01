import type { PokeathlonStat, PokeathlonStats } from '../../src/records.ts';
import type { PokeapiCsvData } from '../history/pokeapiCsvSource.ts';

/** PokeAPI's Pokéathlon stats by `pokemon-form` id. Every form has all five stats. */
export function pokeathlonByForm(csv: PokeapiCsvData): Map<number, PokeathlonStats> {
  const statNames = new Map(csv.tables.pokeathlon_stats.rows.map(([id, identifier]) => [id!, identifier as PokeathlonStat]));
  const table = csv.tables.pokemon_form_pokeathlon_stats;
  const at = (column: string): number => {
    const i = table.header.indexOf(column);
    if (i < 0) throw new Error(`Pokéathlon stats have no column ${column}`);
    return i;
  };
  const [form, stat, min, base, max] = ['pokemon_form_id', 'pokeathlon_stat_id', 'minimum_stat', 'base_stat', 'maximum_stat'].map(at);
  const out = new Map<number, Partial<PokeathlonStats>>();
  for (const row of table.rows) {
    const name = statNames.get(row[stat!]!);
    if (name === undefined) throw new Error(`Pokéathlon stat ${row[stat!]} has no name`);
    const stats = out.get(Number(row[form!])) ?? {};
    stats[name] = { min: Number(row[min!]), base: Number(row[base!]), max: Number(row[max!]) };
    out.set(Number(row[form!]), stats);
  }
  return new Map([...out].map(([id, s]) => {
    const { speed, power, skill, stamina, jump } = s;
    if (!speed || !power || !skill || !stamina || !jump) throw new Error(`pokemon-form ${id} lacks a Pokéathlon stat`);
    return [id, { speed, power, skill, stamina, jump }];
  }));
}
