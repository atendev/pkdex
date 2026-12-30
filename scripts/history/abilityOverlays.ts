import { isDeepStrictEqual } from 'node:util';
import type { RawAbilityChange } from '../pipeline/rawTypes';
import type { TextRedactions } from '../pipeline/redactions';
import type { Ability } from '../schema/moves.ts';
import { loadBase, type Base } from './base.ts';
import { hasOverlayPlace, sortedFlags, type GateGroup, type Rosters } from './entityGate.ts';
import { PKMN_MODS } from './mods.ts';

interface PkmnText { desc?: string; shortDesc?: string; flags?: object }

/** The group whose text a change row holds, by the game that changed it. `@pkmn` words effects once per generation, so it has no split inside one. */
const BEFORE: Readonly<Record<string, string>> = { emerald: 'ruby-sapphire', platinum: 'diamond-pearl' };

/**
 * Writes each ability's `history`: the group's `@pkmn` text and flags (the generation, then the group's mod) wherever they differ
 * from the snapshot. PokeAPI's change rows replace the text before Emerald and before Platinum. A redacted field is dropped from every overlay too, with no marker (spec 3.2).
 */
export function buildAbilityHistory(
  abilities: Readonly<Record<string, Ability>>,
  groups: Readonly<Record<string, GateGroup>>,
  presence: Rosters,
  redactions: TextRedactions,
  changes: readonly RawAbilityChange[] = [],
): Record<string, Ability> {
  const changed = new Map(changes.map(row => {
    const group = BEFORE[row.versiongroup.name];
    const text = row.abilitychangeeffecttexts[0]?.effect;
    if (!group || !text) throw new Error(`ability change of ${row.ability.name} in ${row.versiongroup.name}: no group or no text`);
    return [`${row.ability.name}:${group}`, text] as const;
  }));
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
      const effect = redactions.text('ability', id, 'effect', changed.get(`${ability.sourceIds.pokeapi}:${group}`) ?? mod?.desc ?? entry.desc);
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
