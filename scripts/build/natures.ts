import { Dex } from '@pkmn/dex';
import type { Crosswalk } from '../ids/crosswalk.ts';
import { sourceIds } from '../ids/sourceIds.ts';
import { toId } from '../ids/toId.ts';
import type { RawNature } from '../pipeline/rawTypes';
import { NatureSchema, type Nature } from '../schema/moves.ts';
import { pokeapiNames } from './lib/pokeapiNames';

const STAT_KEYS: Readonly<Record<string, Nature['increased'] & string>> = {
  hp: 'hp', attack: 'atk', defense: 'def', 'special-attack': 'spa', 'special-defense': 'spd', speed: 'spe',
};

/**
 * Builds the 25 @pkmn natures. `increased` and `decreased` come from PokeAPI, and any disagreement with @pkmn's plus and minus is an error (spec 6.4).
 * PokeAPI gives a neutral nature the same stat on both sides, and a neutral nature ships neither field.
 */
export function buildNatures(rows: readonly RawNature[], crosswalk: Crosswalk): Record<string, Nature> {
  const natures = Dex.natures.all().filter(n => n.exists);
  const ids = new Map(natures.map(n => [toId(n.name), n]));
  const names = pokeapiNames('nature', rows, new Set(ids.keys()), crosswalk);
  const byName = new Map(rows.map(r => [r.name, r]));
  const errors: string[] = [];

  const out: Record<string, Nature> = {};
  for (const id of [...ids.keys()].sort()) {
    const n = ids.get(id)!;
    const row = byName.get(names.get(id) ?? '');
    if (!row) { errors.push(`nature ${id}: no PokeAPI row`); continue; }
    const pick = (stat: { name: string } | null) => {
      if (stat === null) return undefined;
      const key = STAT_KEYS[stat.name];
      if (!key) errors.push(`nature ${id}: unknown stat ${stat.name}`);
      return key;
    };
    let increased = pick(row.statByIncreasedStatId);
    let decreased = pick(row.statByDecreasedStatId);
    if (increased === decreased) increased = decreased = undefined;
    if (increased !== (n.plus ?? undefined) || decreased !== (n.minus ?? undefined)) {
      errors.push(`nature ${id}: PokeAPI gives +${increased ?? '-'} -${decreased ?? '-'}, @pkmn gives +${n.plus ?? '-'} -${n.minus ?? '-'}`);
    }
    out[id] = NatureSchema.parse({
      id,
      name: n.name,
      sourceIds: sourceIds(n.id, row.name),
      introducedIn: n.gen,
      ...(increased ? { increased } : {}),
      ...(decreased ? { decreased } : {}),
    });
  }
  if (errors.length > 0) throw new Error(`natures build failed:\n  ${errors.join('\n  ')}`);
  return out;
}
