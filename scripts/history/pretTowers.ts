/**
 * pret's Trainer Hill and Trainer Tower teams (ADR 0005, 2026-12-27), only the Pokémon each game's slot tables pick. Names, speech and nicknames are not read.
 */

import { cDefines } from './pretSource';

export interface PretTowerMon {
  species: string;
  item?: string;
  moves: string[];
  ivs: Record<'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe', number>;
  evs: Record<'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe', number>;
  abilityNum: number;
  personality: number;
  otId: number;
  friendship: number;
}

export interface PretTowerTrainer {
  facility: 'trainer-hill' | 'trainer-tower';
  /** The mode, or `japan` for Trainer Hill's default floors of the Japanese version. */
  course: string;
  floor: number;
  /** The `FACILITY_CLASS_` constant without its prefix, as pret writes it. */
  class: string;
  party: PretTowerMon[];
}

const fail = (where: string, why: string): never => { throw new Error(`pret ${where}: ${why}`); };

const STATS = [['hp', 'hp'], ['atk', 'attack'], ['def', 'defense'], ['spa', 'spAttack'], ['spd', 'spDefense'], ['spe', 'speed']] as const;

/** A number, a defined name, or `a | (b << 16)`. */
function value(text: string, defines: ReadonlyMap<string, number>): number {
  const pair = /^(\d+) \| \((\d+) << 16\)$/.exec(text);
  if (pair) return Number(pair[1]) + Number(pair[2]) * 0x10000;
  const number = defines.get(text) ?? Number(text);
  return Number.isInteger(number) ? number : fail('tower', `cannot read the value ${text}`);
}

/** The six Pokémon of one trainer's block of source. */
function party(block: string, defines: ReadonlyMap<string, number>): PretTowerMon[] {
  return block.split(/\.species\s*=\s*/).slice(1).map(chunk => {
    const field = (name: string) => new RegExp(`\\.${name}\\s*=\\s*([^\\n]*?),?\\s*(?://[^\\n]*)?$`, 'm').exec(chunk)?.[1]?.replace(/,$/, '');
    const number = (name: string) => value(field(name) ?? '0', defines);
    const constant = (text: string, prefix: string) => text.replace(prefix, '');
    const item = field('heldItem');
    const moves = /\.moves\s*=\s*\{([^}]*)\}/.exec(chunk)?.[1] ?? fail('tower', 'a Pokémon without moves');
    return {
      species: constant(/^SPECIES_\w+/.exec(chunk)?.[0] ?? fail('tower', 'a Pokémon without a species'), 'SPECIES_'),
      ...(item && item !== 'ITEM_NONE' && { item: constant(item, 'ITEM_') }),
      moves: moves.split(',').map(m => m.trim()).filter(m => m && m !== 'MOVE_NONE').map(m => constant(m, 'MOVE_')),
      ivs: Object.fromEntries(STATS.map(([stat, word]) => [stat, number(`${word}IV`)])) as PretTowerMon['ivs'],
      evs: Object.fromEntries(STATS.map(([stat, word]) => [stat, number(`${word}EV`)])) as PretTowerMon['evs'],
      abilityNum: number('abilityNum'),
      personality: number('personality'),
      otId: number('otId'),
      friendship: number('friendship'),
    };
  });
}

/** The rows of a slot table, such as `{ {0, 1, 2}, {3, 4, 5} }`. */
function slots(source: string, name: string): number[][] {
  const body = new RegExp(`\\b${name}\\b[^=]*=\\s*\\{([\\s\\S]*?)\\};`).exec(source)?.[1] ?? fail(name, 'is missing');
  return [...body.matchAll(/\{([^{}]*)\}/g)].map(row => row[1]!.split(',').map(Number));
}

/** A block of source per trainer: from its class to the next trainer's. */
const trainerBlocks = (source: string) => source.split(/\.facilityClass\s*=\s*FACILITY_CLASS_/).slice(1)
  .map(block => ({ class: /^\w+/.exec(block)![0], block }));

export function emeraldTrainerHill(floors: string, code: string, constants: string): PretTowerTrainer[] {
  const picked = slots(code, 'sTrainerPartySlots');
  const defines = new Map([...cDefines(constants), ['MAX_FRIENDSHIP', 255], ['MAX_PER_STAT_IVS', 31]]);
  return floors.split(/\bsFloors_(?=\w+\[\])/).slice(1).flatMap(section => {
    const name = /^\w+/.exec(section)![0];
    return trainerBlocks(section).map(({ class: cls, block }, i): PretTowerTrainer => {
      const mons = party(block, defines);
      return {
        facility: 'trainer-hill', course: name === 'JPDefault' ? 'japan' : name.toLowerCase(), floor: Math.floor(i / picked.length) + 1, class: cls,
        // The Japanese default trainers hold only the three each brings.
        party: mons.length === picked[0]!.length ? mons : picked[i % picked.length]!.map(at => mons[at] ?? fail(name, `a trainer without Pokémon ${at}`)),
      };
    });
  });
}

export function fireRedTrainerTower(sets: string, code: string): PretTowerTrainer[] {
  const picks: Record<string, number[][]> = {
    single: slots(code, 'sSingleBattleChallengeMonIdxs'), double: slots(code, 'sDoubleBattleChallengeMonIdxs'), knockout: slots(code, 'sKnockoutChallengeMonIdxs'),
  };
  const structs = new Map(sets.split(/\bstruct TrainerTowerFloor (?=sTrainerTowerFloor_)/).slice(1).map(text => {
    const type = /\.challengeType\s*=\s*CHALLENGE_TYPE_(\w+)/.exec(text)?.[1]!.toLowerCase();
    return [/^\w+/.exec(text)![0], { type, trainers: trainerBlocks(text.split(/\n\};/)[0]!) }] as const;
  }));
  const order = /gTrainerTowerFloors\b[^=]*=\s*\{([\s\S]*?)\n\};/.exec(sets)?.[1] ?? fail('gTrainerTowerFloors', 'is missing');
  return [...order.matchAll(/\[CHALLENGE_TYPE_(\w+)\]\s*=\s*\{([^}]*)\}/g)].flatMap(([, mode, list]) =>
    [...list!.matchAll(/&(\w+)/g)].flatMap(([, name], at): PretTowerTrainer[] => {
      const { type = fail(name!, 'no challenge type'), trainers } = structs.get(name!) ?? fail(name!, 'is not a floor');
      const floor = picks[type]?.[at] ?? fail(name!, `no slot table for ${type}`);
      const take = (block: string, picked: number[]) => {
        const mons = party(block, new Map([['MAX_FRIENDSHIP', 255], ['MAX_PER_STAT_IVS', 31]]));
        return picked.map(n => mons[n] ?? fail(name!, `a trainer without Pokémon ${n}`));
      };
      const row = (cls: string, mons: PretTowerMon[]): PretTowerTrainer => ({ facility: 'trainer-tower', course: mode!.toLowerCase(), floor: at + 1, class: cls, party: mons });
      const one = (i: number) => [floor[i] ?? fail(name!, `no Pokémon for trainer ${i}`)];
      // A Single Battle has one trainer with two Pokémon. The other modes take one from each trainer, and a Double Battle's two are one opponent.
      if (type === 'single') return [row(trainers[0]!.class, take(trainers[0]!.block, floor))];
      if (type === 'double') return [row(trainers[0]!.class, trainers.flatMap(({ block }, i) => take(block, one(i))))];
      return trainers.map(({ class: cls, block }, i) => row(cls, take(block, one(i))));
    }));
}
