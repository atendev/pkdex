/**
 * The cures and reversions of status conditions (ticket 015), read by hand from Bulbapedia (ticket 013's research: Status condition 4680223, Burn 4693411, Freeze
 * 4693415, Paralysis 4693408, Poison 4693422, Sleep 4694577). Only the moves those pages name are here.
 */
import { isDeepStrictEqual } from 'node:util';
import { marker } from '../history/markers.ts';
import { SIDE_GAMES } from '../history/groups.ts';
import type { StatusConditionId } from '../schema/statusCondition.ts';
import type { Rosters } from '../history/entityGate.ts';
import { MoveSchema, type Move } from '../schema/moves.ts';
import type { Forme } from '../schema/species.ts';

type Cure = { status: StatusConditionId; target: 'user' | 'target' };

const cures = (target: Cure['target'], ...statuses: StatusConditionId[]): Cure[] => statuses.map(status => ({ status, target }));

const HEALED: readonly StatusConditionId[] = ['burn', 'paralysis', 'poison', 'bad-poison'];

/** The cure in the main games, from the first generation given to the last. */
const MAIN_CURES: Readonly<Record<string, { from: number; to?: number; cures: Cure[] }>> = {
  'heal-bell': { from: 2, cures: cures('user', 'burn', 'freeze', 'paralysis', 'poison', 'bad-poison', 'sleep') },
  aromatherapy: { from: 3, cures: cures('user', 'burn', 'freeze', 'paralysis', 'poison', 'bad-poison', 'sleep') },
  rest: { from: 1, cures: cures('user', ...HEALED) },
  refresh: { from: 3, cures: cures('user', ...HEALED) },
  'psycho-shift': { from: 4, cures: cures('user', ...HEALED) },
  'sparkling-aria': { from: 7, cures: cures('target', 'burn') },
  'smelling-salts': { from: 3, cures: cures('target', 'paralysis') },
  'wake-up-slap': { from: 4, cures: cures('target', 'sleep') },
  uproar: { from: 3, cures: cures('target', 'sleep') },
  haze: { from: 1, to: 1, cures: cures('target', 'burn', 'freeze') },
};

const ARCEUS_CURES: Readonly<Record<string, Cure[]>> = {
  spark: cures('user', 'drowsy'),
  'volt-tackle': cures('user', 'drowsy'),
  'wild-charge': cures('user', 'drowsy'),
  'flame-wheel': cures('user', 'frostbite'),
  'flare-blitz': cures('user', 'frostbite'),
};

/** Games whose cures no source states. Brilliant Diamond and Shining Pearl take the statements about their generation. */
const UNSTATED_GROUPS = new Set([...SIDE_GAMES.filter(g => g !== 'brilliant-diamond-shining-pearl'), 'mega-dimension']);

const LATEST_GENERATION = 9;

const FIELD_ORDER = Object.keys(MoveSchema.shape);

/** A move's history with the given overlay values added, groups in the given order and fields in record order. */
function overlaid(history: Move['history'], added: Readonly<Record<string, Record<string, unknown>>>, groups: readonly string[]): Move['history'] {
  const out: Record<string, Record<string, unknown>> = {};
  for (const group of groups) {
    const merged = { ...history?.[group], ...added[group] };
    const entries = Object.entries(merged).sort(([a], [b]) => FIELD_ORDER.indexOf(a) - FIELD_ORDER.indexOf(b));
    if (entries.length > 0) out[group] = Object.fromEntries(entries);
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/** Adds `cures` to the moves, and the drowsiness Rest gives its user in Legends: Arceus. A group whose roster lacks the move is left alone. */
export function addStatusCures(
  moves: Readonly<Record<string, Move>>,
  groups: Readonly<Record<string, { generation: number }>>,
  rosters: Rosters,
): Record<string, Move> {
  const out: Record<string, Move> = { ...moves };
  for (const id of new Set([...Object.keys(MAIN_CURES), ...Object.keys(ARCEUS_CURES)])) {
    const move = out[id];
    if (!move) throw new Error(`status cures: unknown move ${id}`);
    const main = MAIN_CURES[id];
    const snapshot = main && (main.to ?? LATEST_GENERATION) >= LATEST_GENERATION ? main.cures : undefined;
    const added: Record<string, Record<string, unknown>> = {};
    for (const [group, { generation }] of Object.entries(groups)) {
      const roster = rosters[group]?.moves;
      if (generation < move.introducedIn || (roster && !roster.present?.includes(id) && !roster.unknown?.includes(id))) continue;
      const stated = group === 'legends-arceus' ? ARCEUS_CURES[id]
        : !UNSTATED_GROUPS.has(group) && main && generation >= main.from && generation <= (main.to ?? LATEST_GENERATION) ? main.cures : undefined;
      let value: unknown;
      if (stated) value = isDeepStrictEqual(stated, snapshot) ? undefined : stated;
      else if (snapshot) value = marker(UNSTATED_GROUPS.has(group) ? 'no-source' : 'none-in-this-game');
      if (value !== undefined) added[group] = { cures: value };
      if (id === 'rest' && group === 'legends-arceus') added[group] = { ...added[group], ailments: [{ status: 'drowsy', target: 'user', turns: 4 }] };
    }
    const history = overlaid(move.history, added, Object.keys(groups));
    out[id] = { ...move, ...(snapshot ? { cures: snapshot } : {}), ...(history ? { history } : {}) };
  }
  return out;
}

/** Shaymin's Sky Forme turns back into Land Forme when frozen or frostbitten. No source states it for Legends: Z-A, which has no Shaymin. */
export function addReversions<T extends Pick<Forme, 'revertsOn'>>(formes: Readonly<Record<string, T>>): Record<string, T> {
  const sky = formes['shaymin-sky'];
  if (!sky) throw new Error('status reversions: unknown forme shaymin-sky');
  return { ...formes, 'shaymin-sky': { ...sky, revertsOn: ['freeze', 'frostbite'] } };
}
