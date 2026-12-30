import { isDeepStrictEqual } from 'node:util';
import { Dex } from '@pkmn/dex';
import type { Move as PkmnMove } from '@pkmn/dex';
import type { Crosswalk } from '../ids/crosswalk.ts';
import { sourceIds } from '../ids/sourceIds.ts';
import { toId } from '../ids/toId.ts';
import type { RawNamedRow } from '../pipeline/rawTypes';
import type { TextRedactions } from '../pipeline/redactions';
import { MoveSchema, ShadowMoveSchema, type Move } from '../schema/moves.ts';
import { availabilityOf } from './lib/availability';
import { introducedInOverrides, MOVE_INTRODUCED_IN, type MoveIntroducedEntry } from './lib/moveIntroducedIn';
import { pokeapiNames } from './lib/pokeapiNames';
import { simulatorTagsOf } from './lib/simulatorTags';
import { moveDuration, selfVolatileOf, simulatorFields, type MoveContext } from './moveValues';
import { buildShadowMoves, type ShadowMoveInput } from './shadow';

type Boosts = Partial<Record<string, number>>;
interface Secondary {
  chance?: number;
  boosts?: Boosts;
  self?: { boosts?: Boosts };
  status?: string;
  volatileStatus?: string;
}
type StatChange = NonNullable<Move['statChanges']>[number];
type Ailment = NonNullable<Move['ailments']>[number];

/** Targets whose own `boosts` land on the user's side. */
const USER_SIDE = new Set(['self', 'allySide', 'allyTeam']);

const isBaseMove = (m: PkmnMove) => !m.isZ && !m.isMax;

/** Every non-CAP @pkmn move, one per ID. The 16 Hidden Power type variants are copies of the base entry. */
export function moveCandidates(): PkmnMove[] {
  return Dex.moves.all().filter(m => m.isNonstandard !== 'CAP' && !m.placeholderFor);
}

const boostsOf = (boosts: Boosts | undefined, target: StatChange['target'], chance?: number): StatChange[] =>
  Object.entries(boosts ?? {}).flatMap(([stat, stages]) =>
    stages ? [{ stat: stat as StatChange['stat'], stages, target, ...(chance !== undefined ? { chance } : {}) }] : []);

const statChangesOf = (m: PkmnMove): StatChange[] => {
  const secondaries = ((m as { secondaries?: Secondary[] | null }).secondaries ?? []) as Secondary[];
  return [
    ...boostsOf(m.boosts, USER_SIDE.has(m.target) ? 'user' : 'target'),
    ...boostsOf(m.self?.boosts, 'user'),
    ...boostsOf((m as { selfBoost?: { boosts?: Boosts } }).selfBoost?.boosts, 'user'),
    ...secondaries.flatMap(s => [...boostsOf(s.boosts, 'target', s.chance), ...boostsOf(s.self?.boosts, 'user', s.chance)]),
  ];
};

const ailmentsOf = (m: PkmnMove, generation: number): Ailment[] => {
  const secondaries = ((m as { secondaries?: Secondary[] | null }).secondaries ?? []) as Secondary[];
  const own = USER_SIDE.has(m.target) ? 'user' : 'target';
  const one = (src: { status?: string; volatileStatus?: string }, target: Ailment['target'], chance?: number): Ailment[] => [
    ...(src.status ? [{ status: src.status, target, ...(chance !== undefined ? { chance } : {}) }] : []),
    ...(src.volatileStatus ? [{ volatile: src.volatileStatus, target, ...(chance !== undefined ? { chance } : {}) }] : []),
  ];
  const all = [...one(m, own), ...one({ volatileStatus: selfVolatileOf(m) }, 'user'), ...secondaries.flatMap(s => one(s, 'target', s.chance))];
  const lasting = moveDuration(m, generation).ailment;
  return all.map(a => (lasting && a.volatile === lasting.volatile ? { ...a, turns: lasting.turns } : a));
};

/** `power` is absent on status moves, where @pkmn's basePower is 0, and on every Max, G-Max and generic Z-move placeholder (spec 6.1, 6.4). */
export const hasPower = (m: PkmnMove) => m.category !== 'Status' && m.basePower > 0 && !m.isMax && !(m.isZ && m.basePower === 1);

/** Moves whose text states a cost in maximum HP that not every successful use pays: crash damage follows a miss. */
const HP_CUT_LEFT_OUT: ReadonlySet<string> = new Set(['jumpkick', 'highjumpkick', 'axekick', 'supercellslam']);
const HP_COST_TEXT = /the user (?:loses|takes|losing) (\d+)(?:\/(\d+)|%) of its maximum HP/i;
const ANY_HP_COST_TEXT = /the user (?:loses|takes|is losing|losing)\b[^.]*\bof its maximum HP/i;
/** `@pkmn`'s cost flags, with the share the simulator takes for each. */
const HP_COST_FLAGS = { struggleRecoil: [1, 4], mindBlownRecoil: [1, 2], chloroblastRecoil: [1, 2] } as const;

/** The HP every successful use of the move takes from its user. Throws where the effect text, the cost flags and `selfdestruct` do not give one answer. */
export function hpCutOf(m: PkmnMove): NonNullable<Move['hpCut']> | undefined {
  // Curse's text states the cost of a Ghost alone (Bulbapedia, Curse 4680601).
  if (m.id === 'curse') return [{ target: 'user', fraction: [1, 2], of: 'max', userType: 'ghost' }];
  const leftOut = HP_CUT_LEFT_OUT.has(m.id);
  const read = leftOut ? null : HP_COST_TEXT.exec(m.desc ?? '');
  const fraction: [number, number] | undefined = read ? [Number(read[1]), Number(read[2] ?? 100)] : undefined;
  for (const [flag, share] of Object.entries(HP_COST_FLAGS)) {
    if (m[flag as keyof typeof HP_COST_FLAGS] && !isDeepStrictEqual(fraction, share)) throw new Error(`move ${m.id}: ${flag} takes ${share.join('/')}, and the effect text gives ${fraction?.join('/') ?? 'no cost'}`);
  }
  if (!fraction && !leftOut && ANY_HP_COST_TEXT.test(m.desc ?? '')) throw new Error(`move ${m.id}: the effect text states a cost in maximum HP that is neither read nor left out`);
  if (fraction && m.selfdestruct) throw new Error(`move ${m.id}: has both an HP cost in its text and selfdestruct`);
  if (m.selfdestruct) return [{ target: 'user', fraction: [1, 1], of: 'current' }];
  return fraction && [{ target: 'user', fraction, of: 'max' }];
}

/** The move fields read from one `@pkmn` entry, for the snapshot and the history overlays. A field the entry lacks is left out. */
export function moveEffectFields(m: PkmnMove, context: MoveContext) {
  const statChanges = statChangesOf(m);
  const ailments = ailmentsOf(m, context.generation);
  const hpCut = hpCutOf(m);
  return {
    ...(m.critRatio ? { critRatio: m.critRatio } : {}),
    flags: Object.keys(m.flags).sort(),
    ...(m.desc ? { effect: m.desc } : {}),
    ...(m.shortDesc ? { shortEffect: m.shortDesc } : {}),
    ...(statChanges.length > 0 ? { statChanges } : {}),
    ...(ailments.length > 0 ? { ailments } : {}),
    ...(m.drain ? { drain: m.drain } : {}),
    ...(m.recoil ? { recoil: m.recoil } : {}),
    ...(m.heal ? { heal: m.heal } : {}),
    ...(m.multihit ? { multihit: m.multihit } : {}),
    ...(m.ohko ? { ohko: true } : {}),
    ...(hpCut ? { hpCut } : {}),
    ...simulatorFields(m, context),
  };
}

/** Reads a move's `zMove` and `maxMove` fields, with the Max moves taken from `moves`. */
function zAndMaxReader(moves: readonly PkmnMove[]) {
  const maxByType = new Map<string, string>();
  for (const m of moves) {
    if (m.isMax !== true || m.category === 'Status') continue;
    if (maxByType.has(toId(m.type))) throw new Error(`two Max moves of type ${m.type}`);
    maxByType.set(toId(m.type), toId(m.name));
  }
  const guard = moves.find(m => m.isMax === true && m.category === 'Status');
  if (!guard) throw new Error('no status Max move');
  const maxGuard = toId(guard.name);
  return (m: PkmnMove): Pick<Move, 'zMove' | 'maxMove'> => {
    const zMove = isBaseMove(m) && m.zMove ? {
      ...(m.zMove.basePower ? { power: m.zMove.basePower } : {}),
      ...(m.zMove.boost ? { boost: m.zMove.boost as Record<string, number> } : {}),
      ...(m.zMove.effect ? { effect: m.zMove.effect } : {}),
    } : undefined;
    let maxMove: Move['maxMove'];
    if (isBaseMove(m) && m.category === 'Status') maxMove = { move: maxGuard };
    else if (isBaseMove(m) && m.maxMove?.basePower) {
      const move = maxByType.get(toId(m.type));
      if (!move) throw new Error(`move ${m.id}: no Max move of type ${m.type}`);
      maxMove = { power: m.maxMove.basePower, move };
    }
    return { ...(zMove && Object.keys(zMove).length > 0 ? { zMove } : {}), ...(maxMove ? { maxMove } : {}) };
  };
}

export const zAndMaxOf = (m: PkmnMove) => zAndMaxReader(moveCandidates())(m);

/**
 * `introducedIn` is `@pkmn`'s `gen`, except for the moves `tables/move-introduced-in.json` lists. An entry for a move `@pkmn` already
 * gives that generation, or for a move that does not exist, throws, so the table cannot go stale.
 */
export function buildMoves(
  rows: readonly RawNamedRow[],
  crosswalk: Crosswalk,
  redactions: TextRedactions,
  introducedTable: readonly MoveIntroducedEntry[] = MOVE_INTRODUCED_IN,
  shadow?: Omit<ShadowMoveInput, 'redactions'>,
): Record<string, Move> {
  const candidates = moveCandidates();
  const ids = new Map(candidates.map(m => [toId(m.name), m]));
  if (ids.size !== candidates.length) throw new Error('two @pkmn moves share a pkdex ID');
  const introduced = introducedInOverrides(introducedTable);
  for (const [id, generation] of introduced) {
    const m = ids.get(id);
    if (!m) throw new Error(`tables/move-introduced-in.json lists ${id}, which is not a move`);
    if (m.gen === generation) throw new Error(`tables/move-introduced-in.json lists ${id} as generation ${generation}, which @pkmn already gives. Remove the entry`);
  }
  const shadowNames = new Set(shadow?.rows.map(r => r.name));
  const names = pokeapiNames('move', rows.filter(r => !shadowNames.has(r.name)), new Set(ids.keys()), crosswalk);

  const zAndMaxOf = zAndMaxReader([...ids.values()]);

  const out: Record<string, Move> = {};
  for (const id of [...ids.keys()].sort()) {
    const m = ids.get(id)!;
    const pokeapi = names.get(id);
    const { effect: desc, shortEffect: shortDesc, ...effects } = moveEffectFields(m, { raw: (Dex.data.Moves as Record<string, object>)[m.id] ?? {}, generation: 9 });
    const simulatorTags = simulatorTagsOf(m);
    const effect = redactions.text('move', id, 'effect', desc);
    const shortEffect = redactions.text('move', id, 'shortEffect', shortDesc);
    const record = {
      id,
      name: m.name,
      sourceIds: sourceIds(m.id, pokeapi),
      introducedIn: introduced.get(id) ?? m.gen,
      num: m.num,
      availability: availabilityOf(m.isNonstandard),
      type: toId(m.type),
      category: m.category.toLowerCase(),
      ...(hasPower(m) ? { power: m.basePower } : {}),
      accuracy: m.accuracy === true ? 'always' : m.accuracy,
      pp: m.pp,
      priority: m.priority,
      target: m.target,
      ...effects,
      ...(simulatorTags ? { simulatorTags } : {}),
      ...(effect ? { effect } : {}),
      ...(shortEffect ? { shortEffect } : {}),
      ...(m.isZ ? { gimmick: 'z' } : m.isMax ? { gimmick: 'max' } : {}),
      ...zAndMaxOf(m),
      ...(typeof m.isZ === 'string' ? { zCrystal: toId(Dex.items.get(m.isZ).name) } : {}),
      ...(typeof m.isMax === 'string' ? { gmaxForme: toId(Dex.species.get(`${m.isMax}-Gmax`).name) } : {}),
    };
    out[id] = MoveSchema.parse(record);
  }
  for (const record of shadow ? buildShadowMoves({ ...shadow, redactions }) : []) {
    if (out[record.id]) throw new Error(`Shadow move ${record.id} shares its pkdex ID with another move`);
    out[record.id] = ShadowMoveSchema.parse(record) as unknown as Move;
  }
  redactions.assertNoStale(['move']);
  return Object.fromEntries(Object.keys(out).sort().map(id => [id, out[id]!]));
}
