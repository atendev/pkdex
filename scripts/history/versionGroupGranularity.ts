import { isDeepStrictEqual } from 'node:util';
import { moveEffectFields } from '../build/moves.ts';
import { hasOwnPresenceSource, type AbilitiesMechanic } from '../presence/sources.ts';
import { DLC_BASE } from '../presence/build.ts';
import type { PresenceKind } from '../presence/rosters.ts';
import type { Item } from '../schema/item.ts';
import type { Ability, AnyMove, Move } from '../schema/moves.ts';
import type { Forme } from '../schema/species.ts';
import { PRESENCE_KINDS, type PresenceCoverage, type VersionGroup } from '../schema/world.ts';
import { loadBase } from './base.ts';
import type { GranularityRecord } from './granularity.ts';
import { isMissing } from '../../src/missing.ts';
import type { History } from '../../src/overlay.ts';
import { PKMN_MODS, type ModEntry } from './mods.ts';
import { pkmnMoveEffects } from './settleMoves.ts';
import type { ZaMod } from './zaMod.ts';
import { ZA_GROUPS } from './zaMod';

/** History field to the mod key that overrides it. `statChanges` and `ailments` have none, so they count when the mod changes them. */
const MOVE_KEYS: Readonly<Record<string, string | undefined>> = {
  critRatio: 'critRatio', flags: 'flags', effect: 'desc', shortEffect: 'shortDesc', statChanges: undefined, ailments: undefined,
  drain: 'drain', recoil: 'recoil', heal: 'heal', multihit: 'multihit', ohko: 'ohko', hpCut: undefined,
  alwaysCrits: 'willCrit', breaksProtect: 'breaksProtect', stalling: 'stallingMove', callsMove: 'callsMove', thawsTarget: 'thawsTarget', switchesTarget: 'forceSwitch', switchesUser: 'selfSwitch',
  crashDamage: 'hasCrashDamage', ignoresDefenseStages: 'ignoreDefensive', ignoresEvasionStages: 'ignoreEvasion', ignoresAbility: 'ignoreAbility', typeImmunity: 'ignoreImmunity', accuracyPerHit: 'multiaccuracy',
  noPpBoosts: 'noPPBoosts', ignoresRedirection: 'tracksTarget', usableAsleep: 'sleepUsable', boostedBySheerForce: 'hasSheerForceBoost', stealsBoosts: 'stealsBoosts', smartTarget: 'smartTarget',
  defensiveStat: 'overrideDefensiveStat', offensiveStat: 'overrideOffensiveStat', offensiveStatOwner: 'overrideOffensivePokemon', fixedDamage: 'damage', weather: 'weather', fieldEffect: undefined, effectTurns: undefined,
};
const ABILITY_KEYS = { effect: 'desc', shortEffect: 'shortDesc', flags: 'flags' } as const;
const ITEM_KEYS = { effect: 'desc', shortEffect: 'shortDesc', fling: 'fling', naturalGift: 'naturalGift' } as const;

type Records<T> = Readonly<Record<string, T>>;

export interface GranularityInput {
  versionGroups: Records<VersionGroup>;
  /** The fields the history resolver took from a group's own source. */
  resolved: GranularityRecord;
  formes: Records<Forme>;
  moves: Records<AnyMove>;
  abilities: Records<Ability>;
  items: Records<Item>;
  za: ZaMod;
  coverage: Records<PresenceCoverage>;
  /** Each group's `abilities` mechanic row. */
  abilitiesMechanic: Records<AbilitiesMechanic>;
  /** Cells `exceptions/presence-unknown.json` settles for one group, as present or absent. */
  citedExceptions: readonly { kind: PresenceKind; group: string }[];
  /** Groups with a forme the debut-group rule made absent. */
  debutGroups: readonly string[];
}

/**
 * Writes each version group's `granularity` (spec 2): the history fields and presence kinds a source of the group's own has a row
 * or override for. Everything else comes from the generation and is not listed.
 */
export function buildGranularity(input: GranularityInput): Record<string, VersionGroup> {
  const { versionGroups, resolved, za, coverage } = input;
  const out: Record<string, VersionGroup> = {};
  for (const [group, record] of Object.entries(versionGroups)) {
    const { generation } = record;
    const keys = new Set(resolved.fieldsIn(group));
    const mod = PKMN_MODS[group]?.data;

    /** The mod's rows for shipped records that exist by the group's generation. */
    function* rows<T extends { introducedIn: unknown; sourceIds: { showdown?: string } }>(records: Records<T>, table: Readonly<Record<string, ModEntry>> | undefined) {
      for (const entity of Object.values(records)) {
        const showdown = entity.sourceIds.showdown;
        const row = showdown === undefined ? undefined : table?.[showdown];
        const later = typeof entity.introducedIn === 'number' && entity.introducedIn > generation;
        if (row && !later) yield { entity, row, showdown: showdown! };
      }
    }
    const note = (kind: string, row: ModEntry, fields: Readonly<Record<string, string>>) => {
      for (const [field, key] of Object.entries(fields)) if (key in row) keys.add(`${kind}.${field}`);
    };

    for (const { row } of rows(input.abilities, mod?.Abilities)) note('ability', row, ABILITY_KEYS);
    for (const { row } of rows(input.items, mod?.Items)) note('item', row, ITEM_KEYS);
    for (const { entity, row, showdown } of rows(input.moves, mod?.Moves)) {
      const base = loadBase(generation).move(showdown);
      if (!base) continue;
      const plain = moveEffectFields(base, { raw: loadBase(generation).rawMove(showdown), generation }) as Record<string, unknown>;
      const modded = pkmnMoveEffects(entity, generation, group) as Record<string, unknown>;
      for (const [field, key] of Object.entries(MOVE_KEYS)) {
        if ((key !== undefined && key in row) || !isDeepStrictEqual(modded[field], plain[field])) keys.add(`move.${field}`);
      }
    }
    if (record.mechanics.hiddenAbilities === 'present' || (record.mechanics.hiddenAbilities === 'stored' && (ZA_GROUPS as readonly string[]).includes(record.id))) {
      for (const { row } of rows(input.formes, mod?.Species ?? mod?.Pokedex)) note('forme', row, { hiddenAbilityUnreleased: 'unreleasedHidden' });
    }

    // A Shadow record's overlay holds only what a source of the group's own supplies, and markers.
    for (const move of Object.values(input.moves)) {
      if (move.type !== 'shadow') continue;
      for (const [field, value] of Object.entries((move.history as History | undefined)?.[group] ?? {})) if (!isMissing(value)) keys.add(`move.${field}`);
    }

    const base = DLC_BASE[group] ?? group;
    for (const kind of PRESENCE_KINDS) {
      if (coverage[group]?.[kind] === 'not-in-sources') continue;
      if (hasOwnPresenceSource(base, kind, za, input.abilitiesMechanic[base]) || input.citedExceptions.some(e => e.kind === kind && e.group === base) || (kind === 'formes' && input.debutGroups.includes(base))) keys.add(`presence.${kind}`);
    }

    out[group] = { ...record, granularity: Object.fromEntries([...keys].sort().map(key => [key, 'version-group' as const])) };
  }
  return out;
}
