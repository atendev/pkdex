import { Dex } from '@pkmn/dex';
import type { Crosswalk } from '../ids/crosswalk.ts';
import { sourceIds } from '../ids/sourceIds.ts';
import { toId } from '../ids/toId.ts';
import type { RawNature, RawNatureTraits } from '../pipeline/rawTypes';
import { NatureSchema, type Nature } from '../schema/moves.ts';
import { pokeapiNames } from './lib/pokeapiNames';

const STAT_KEYS: Readonly<Record<string, Nature['increased'] & string>> = {
  hp: 'hp', attack: 'atk', defense: 'def', 'special-attack': 'spa', 'special-defense': 'spd', speed: 'spe',
};

/**
 * Builds the 25 @pkmn natures. `increased` and `decreased` come from PokeAPI, and any disagreement with @pkmn's plus and minus is an error (spec 6.4).
 * PokeAPI gives a neutral nature the same stat on both sides, and a neutral nature ships neither field.
 */
export function buildNatures(rows: readonly RawNature[], traitRows: readonly RawNatureTraits[], crosswalk: Crosswalk): Record<string, Nature> {
  const natures = Dex.natures.all().filter(n => n.exists);
  const ids = new Map(natures.map(n => [toId(n.name), n]));
  const names = pokeapiNames('nature', rows, new Set(ids.keys()), crosswalk);
  const byName = new Map(rows.map(r => [r.name, r]));
  const errors: string[] = [];
  const traitsByName = new Map(traitRows.map(r => [r.name, r]));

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
    const traits = traitsByName.get(row.name);
    if (!traits) { errors.push(`nature ${id}: no PokeAPI trait row`); continue; }
    const pokeathlon = Object.fromEntries(traits.naturepokeathlonstats.filter(s => s.max_change !== 0).map(s => [s.pokeathlonstat.name, s.max_change]));
    const styles = traits.naturebattlestylepreferences;
    const palace = (hp: 'low_hp_preference' | 'high_hp_preference') => Object.fromEntries(styles.map(s => [s.movebattlestyle.name, s[hp]]));
    out[id] = NatureSchema.parse({
      id,
      name: n.name,
      sourceIds: sourceIds(n.id, row.name),
      introducedIn: n.gen,
      ...(increased ? { increased } : {}),
      ...(decreased ? { decreased } : {}),
      ...(traits.liked && increased ? { likedFlavor: traits.liked.name } : {}),
      ...(traits.disliked && decreased ? { dislikedFlavor: traits.disliked.name } : {}),
      ...(Object.keys(pokeathlon).length ? { pokeathlon } : {}),
      ...(styles.length ? { battlePalace: { lowHp: palace('low_hp_preference'), highHp: palace('high_hp_preference') } } : {}),
    });
  }
  if (errors.length > 0) throw new Error(`natures build failed:\n  ${errors.join('\n  ')}`);
  return out;
}
