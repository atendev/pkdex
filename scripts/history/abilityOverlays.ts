import { isDeepStrictEqual } from 'node:util';
import type { TextRedactions } from '../pipeline/redactions';
import type { Ability } from '../schema/moves.ts';
import { loadBase, type Base } from './base.ts';
import { hasOverlayPlace, sortedFlags, type GateGroup, type Rosters } from './entityGate.ts';
import { PKMN_MODS } from './mods.ts';

interface PkmnText { desc?: string; shortDesc?: string; flags?: object }

/**
 * Writes each ability's `history`: the group's `@pkmn` text and flags (the generation, then the group's mod) wherever they differ
 * from the snapshot. A redacted field is dropped from every overlay too, with no marker (spec 3.2).
 */
export function buildAbilityHistory(
  abilities: Readonly<Record<string, Ability>>,
  groups: Readonly<Record<string, GateGroup>>,
  presence: Rosters,
  redactions: TextRedactions,
): Record<string, Ability> {
  const bases = new Map<number, Base>();
  const out: Record<string, Ability> = {};
  for (const [id, ability] of Object.entries(abilities)) {
    const history: NonNullable<Ability['history']> = {};
    const showdown = ability.sourceIds.showdown;
    for (const [group, { generation }] of Object.entries(groups)) {
      if (showdown === undefined || !hasOverlayPlace(ability, generation, presence[group]?.abilities)) continue;
      let base = bases.get(generation);
      if (!base) bases.set(generation, base = loadBase(generation));
      const entry = base.ability(showdown) as PkmnText | undefined;
      if (!entry) continue;
      const mod = PKMN_MODS[group]?.data.Abilities?.[showdown] as PkmnText | undefined;
      const effect = redactions.text('ability', id, 'effect', mod?.desc ?? entry.desc);
      const shortEffect = redactions.text('ability', id, 'shortEffect', mod?.shortDesc ?? entry.shortDesc);
      const flags = sortedFlags(mod?.flags ?? entry.flags ?? {});
      const overlay = {
        ...(effect !== undefined && effect !== ability.effect ? { effect } : {}),
        ...(shortEffect !== undefined && shortEffect !== ability.shortEffect ? { shortEffect } : {}),
        ...(isDeepStrictEqual(flags, ability.flags) ? {} : { flags }),
      };
      if (Object.keys(overlay).length > 0) history[group] = overlay;
    }
    out[id] = Object.keys(history).length === 0 ? ability : { ...ability, history };
  }
  return out;
}
