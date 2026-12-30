import { OVERLAY_ONLY_PLACES } from '../../src/missing.ts';

/**
 * The 017 mapping: each history field and the `@mechanic` tag it must carry (spec Appendix A row 4).
 * A tag is `none`, or one or more `<governor> <scope>` clauses joined by `;`. A governor is a mechanics key,
 * or `presence:<kind>` for the presence of the named entity. The scope is `field`, `part`, `shape`, `values` or `keys`.
 * A field not yet tagged `@history` is not checked, so a row waits for the task that ships its history.
 */
export const MECHANIC_TABLE: Readonly<Record<string, string>> = {
  'Forme.abilities': 'abilities field; hiddenAbilities part',
  'Forme.hiddenAbilityUnreleased': 'hiddenAbilities field',
  'Forme.hiddenAbilityMaleOnly': 'hiddenAbilities field',
  'Forme.baseStats': 'specialStat shape',
  'Forme.evYield': 'effortYield field',
  'Forme.types': 'presence:type values',
  'Species.eggGroups': 'breeding field',
  ...Object.fromEntries(['catchRate', 'baseFriendship', 'growthRate', 'hatchCycles', 'genderRatio'].map(f => [`Species.${f}`, 'none'])),
  ...Object.fromEntries(['baseExperience', 'baseFriendship', 'height', 'weight'].map(f => [`Forme.${f}`, 'none'])),
  ...Object.fromEntries(['power', 'effect', 'shortEffect', 'hpCut'].map(f => [`ShadowMove.${f}`, 'none'])),
  'Move.name': 'none',
  'Ability.name': 'none',
  'Item.name': 'none',
  'Item.pocket': 'none',
  'Move.category': 'moveCategory shape',
  'Move.accuracy': 'accuracy field',
  'Move.pp': 'pp field',
  'Move.type': 'presence:type values',
  'Type.damageTaken': 'presence:type keys',
  'PokemonType.damageTaken': 'presence:type keys',
  'Type.immuneTo': 'none',
  'PokemonType.immuneTo': 'none',
  'Item.fling': 'presence:move field',
  'Item.naturalGift': 'presence:move field',
  ...Object.fromEntries(['power', 'priority', 'target', 'critRatio', 'cooldown', 'duration', 'windUpFrames', 'executionFrames', 'range', 'plusMove', 'rogueMega', 'hpCut', 'styles', 'flags', 'effect', 'shortEffect', 'statChanges', 'swapsStats', 'ailments', 'drain', 'recoil', 'heal', 'multihit', 'ohko',
    'alwaysCrits', 'breaksProtect', 'stalling', 'callsMove', 'thawsTarget', 'cures', 'switchesTarget', 'switchesUser', 'crashDamage', 'ignoresDefenseStages', 'ignoresEvasionStages', 'ignoresAbility', 'typeImmunity',
    'accuracyPerHit', 'noPpBoosts', 'ignoresRedirection', 'usableAsleep', 'boostedBySheerForce', 'stealsBoosts', 'smartTarget', 'defensiveStat', 'offensiveStat', 'offensiveStatOwner', 'fixedDamage', 'weather', 'fieldEffect', 'effectTurns'].map(f => [`Move.${f}`, 'none'])),
  ...Object.fromEntries(['effect', 'shortEffect', 'flags'].map(f => [`Ability.${f}`, 'none'])),
  ...Object.fromEntries(['effect', 'shortEffect', 'price'].map(f => [`Item.${f}`, 'none'])),
};

const overlayOnly = Object.entries(OVERLAY_ONLY_PLACES).flatMap(([record, places]) => places.map(place => `${record}.${place}`));

/**
 * Whole fields that only an overlay fills with a marker (spec 3.1), so the record type does not list `Missing` and the view
 * types add it. `no-source` is a side-game value, and `none-in-this-game` an optional field with no value in a group.
 */
export const OVERLAY_MARKER_FIELDS: ReadonlySet<string> = new Set(overlayOnly.filter(path => path.split('.').length === 2));

/** Places inside a field that only an overlay fills with a marker (spec 3.1): `<Record>.<field>.<key>`. */
export const OVERLAY_MARKER_PLACES: ReadonlySet<string> = new Set(overlayOnly.filter(path => path.split('.').length > 2));

/**
 * Entities whose presence governs a whole field (spec 12.2 ruling 5). A governor that is `unknown` in a group fails the build,
 * because the field could not be written either way. Types have no `unknown` state.
 */
export const PRESENCE_GOVERNORS: Readonly<Record<string, { kind: 'moves'; id: string }>> = {
  'Item.fling': { kind: 'moves', id: 'fling' },
  'Item.naturalGift': { kind: 'moves', id: 'natural-gift' },
};
