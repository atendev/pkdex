import { z } from 'zod';
import type { Finding } from '../pipeline/report';

const Row = z.object({
  pokeapi: z.string().min(1),
  pkmn: z.string().min(1),
  covers: z.array(z.string().min(1)).optional(),
  source: z.string().min(1),
}).strict();

export const TargetTableSchema = z.object({ entries: z.array(Row) }).strict();
export type TargetRow = z.infer<typeof Row>;

const error = (check: string, message: string): Finding => ({ severity: 'error', check, message });

/** The cited map from PokeAPI move targets to `@pkmn` target names. */
export class MoveTargets {
  private readonly rows: ReadonlyMap<string, TargetRow>;
  private readonly used = new Set<string>();
  private readonly missing = new Set<string>();

  constructor(rows: readonly TargetRow[]) {
    this.rows = new Map(rows.map(r => [r.pokeapi, r]));
    if (this.rows.size !== rows.length) throw new Error('pokeapi-move-targets lists a PokeAPI target twice');
  }

  /**
   * PokeAPI's target in `@pkmn` terms. Where the row covers the value `@pkmn` holds, PokeAPI cannot tell the two apart and reads as that value.
   * Returns undefined for a target no row maps.
   */
  read(pokeapi: string, held: string): string | undefined {
    const row = this.rows.get(pokeapi);
    if (!row) {
      this.missing.add(pokeapi);
      return undefined;
    }
    if (row.covers?.includes(held)) {
      this.used.add(`${pokeapi}:${held}`);
      return held;
    }
    this.used.add(`${pokeapi}:${row.pkmn}`);
    return row.pkmn;
  }

  /** Targets no row maps, then mapped values no move reached. */
  findings(): Finding[] {
    const stale = [...this.rows.values()].flatMap(row => [row.pkmn, ...(row.covers ?? [])]
      .filter(value => !this.used.has(`${row.pokeapi}:${value}`))
      .map(value => error('history:move-target-stale', `pokeapi-move-targets maps "${row.pokeapi}" to "${value}", which no move reaches`)));
    return [...[...this.missing].map(name => error('history:move-target', `no pokeapi-move-targets row maps "${name}"`)), ...stale];
  }
}
