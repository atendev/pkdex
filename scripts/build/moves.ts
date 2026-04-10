import { Dex } from '@pkmn/dex';
import { writeDataFile } from '../utils/write';
import { slugify } from '../utils/slugify';
import type { Move, MoveTarget } from '../../src/types/move';
import type { MoveId, Generation, StatKey } from '../../src/types';
import type { MoveTag } from '../../src/types/tag';

// @pkmn move flags → MoveTag values
// flags is a Record<string, 1> on the Move object
const tagsFromFlags = (flags: Record<string, 1 | undefined>): MoveTag[] => {
  const FLAG_MAP: Record<string, string> = {
    contact:    'contact',
    sound:      'sound',
    punch:      'punch',
    bite:       'bite',
    pulse:      'pulse',
    bullet:     'bullet',
    powder:     'powder',
    dance:      'dance',
    wind:       'wind',
    charge:     'charge',
    recharge:   'recharge',
    protect:    'protect',     // blocked by protect
    mirror:     'mirror',      // copyable by mirror move
    gravity:    'gravity',     // disabled by gravity
    defrost:    'defrost',     // thaws user
    distance:   'distance',    // can hit non-adjacent in triples
    heal:       'heal',
    snatch:     'snatch',
  };

  return Object.entries(flags)
    .filter(([_, val]) => val === 1)
    .map(([key]) => FLAG_MAP[key])
    .filter(Boolean) as MoveTag[];
}

// @pkmn StatID → your StatKey
const remapStatId = (stat: string): StatKey => {
  const MAP: Record<string, StatKey> = {
    atk:  'attack',
    def:  'defense',
    spa:  'specialAttack',
    spd:  'specialDefense',
    spe:  'speed',
    hp:   'hp',
    acc:  'accuracy',
    eva:  'evasion',
  };
  return MAP[stat] ?? stat as StatKey;
}

export const buildMoves = async (): Promise<void> => {
  const allMoves = Dex.moves.all();
  const result: Record<string, Move> = {};

  for (const move of allMoves) {
    if (move.isNonstandard && move.isNonstandard !== 'Past') continue;
    if (move.num <= 0) continue;

    const id = slugify(move.name) as MoveId;

    // power: @pkmn uses 0 for status/no-power moves
    const power = move.basePower === 0 ? null : move.basePower;

    // accuracy: @pkmn uses true for never-misses
    const accuracy = move.accuracy === true ? null : move.accuracy;

    // stat changes — pull from boosts (self) and secondary.boosts (opponent)
    const statChanges: Move['statChanges'] = [];

    if (move.boosts) {
      for (const [stat, change] of Object.entries(move.boosts)) {
        if (change !== undefined) {
          statChanges.push({
            stat: remapStatId(stat),
            change: change as number,
            target: 'user',
          });
        }
      }
    }

    if (move.secondary?.boosts) {
      for (const [stat, change] of Object.entries(move.secondary.boosts)) {
        if (change !== undefined) {
          statChanges.push({
            stat: remapStatId(stat),
            change: change as number,
            target: 'opponent',
          });
        }
      }
    }

    // z-move
    const zMove: Move['zMove'] = move.zMove?.basePower
      ? {
          basePower: move.zMove.basePower,
          ...(move.zMove.effect ? { effect: String(move.zMove.effect) } : {}),
        }
      : undefined;

    // max move
    const maxMove: Move['maxMove'] = move.maxMove?.basePower
      ? {
          id: slugify(`max-${move.name}`) as MoveId, // best approximation — supplement from pokeapi
          basePower: move.maxMove.basePower,
        }
      : undefined;

    const entry: Move = {
      id,
      name: move.name,
      generation: move.gen as Generation,
      tags: tagsFromFlags(move.flags as Record<string, 1 | undefined>),

      type: move.type,
      category: move.category,
      power,
      accuracy,
      pp: move.pp,
      priority: move.priority,
      target: move.target as MoveTarget,
    };

    if (move.desc)               entry.effect       = move.desc;
    if (move.shortDesc)          entry.shortEffect  = move.shortDesc;
    if (move.secondary?.chance)  entry.effectChance = move.secondary.chance;
    if (statChanges.length > 0)  entry.statChanges  = statChanges;
    if (zMove)                   entry.zMove        = zMove;
    if (maxMove)                 entry.maxMove      = maxMove;

    result[id] = entry;
  }

  await writeDataFile('moves.json', result);
}
