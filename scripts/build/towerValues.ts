/**
 * Adds pret's numbers to the Trainer Hill and Trainer Tower teams read from Bulbapedia (ADR 0005). A row joins on mode, floor, class and species, to exactly one pret
 * team; a held item decides between two.
 */

import type { PretTowerMon, PretTowerTrainer } from '../history/pretTowers';
import type { TrainerPokemon, TrainerTeam } from '../../src/records';
import { idOf, type UnnumberedBattle } from './trainers';

/** A forme as the games of the two towers have it. */
export interface TowerForme {
  num: number;
  /** The abilities of Generation 3, the second where it has one. */
  abilities: readonly string[];
  /** A Pokémon is female where the low byte of its personality value is under this. Absent for a species without a sex. */
  femaleUnder?: number;
}

export interface TowerInput {
  trainers: readonly PretTowerTrainer[];
  /** `tables/pret-trainers.json`: per kind, the constants whose names are not pkdex's. */
  names: Readonly<Record<'moves' | 'items' | 'species', Readonly<Record<string, string>>>>;
  /** `tables/pret-trainers.json`: a `FACILITY_CLASS_` constant to the classes Bulbapedia names for it. */
  classes: Readonly<Record<string, readonly string[]>>;
  forme(id: string): TowerForme;
  species: Readonly<Record<string, { num: number }>>;
  moves: ReadonlySet<string>;
  items: ReadonlySet<string>;
  recorded(conflict: string): boolean;
}

/** In the order of the number a personality value gives. */
const NATURES = ['hardy', 'lonely', 'brave', 'adamant', 'naughty', 'bold', 'docile', 'relaxed', 'impish', 'lax', 'timid', 'hasty', 'serious', 'jolly', 'naive',
  'modest', 'mild', 'quiet', 'bashful', 'rash', 'calm', 'gentle', 'sassy', 'careful', 'quirky'] as const;

const GROUPS = { 'trainer-hill': 'emerald', 'trainer-tower': 'firered-leafgreen' } as const;

const bare = (name: string) => idOf(name).replaceAll('-', '');

export function joinTowers<T extends UnnumberedBattle>(battles: readonly T[], input: TowerInput): { battles: T[]; unjoined: string[] } {
  const { trainers, classes, names, forme, species, moves, items, recorded } = input;
  const lookup = (kind: string, ids: Iterable<string>, older: Readonly<Record<string, string>>) => {
    const by = new Map([...ids].map(id => [bare(id), id] as const));
    return (name: string): string => older[name] ?? by.get(bare(name)) ?? fail(`pret's ${kind} ${name} is no pkdex ${kind}`);
  };
  const moveId = lookup('move', moves, names.moves);
  const itemId = lookup('item', items, names.items);
  const speciesId = lookup('species', Object.keys(species), names.species);
  const numberOf = (mon: PretTowerMon) => species[speciesId(mon.species)]!.num;
  const numbers = (list: readonly number[]) => JSON.stringify(list.toSorted((a, b) => a - b));

  const unjoined: string[] = [];
  const unrecorded = new Set<string>();

  const add = (member: TrainerPokemon, mon: PretTowerMon, conflict: (field: string) => void): TrainerPokemon => {
    const { abilities, femaleUnder } = forme(member.forme);
    const held = mon.item ? (itemId(mon.item) as TrainerPokemon['heldItem']) : undefined;
    if (member.heldItem && member.heldItem !== held) conflict('heldItem');
    const gender = femaleUnder === undefined ? undefined : (mon.personality & 0xff) < femaleUnder ? 'F' : 'M';
    if (member.gender && member.gender !== gender) conflict('gender');
    const shiny = ((mon.otId & 0xffff) ^ (mon.otId >>> 16) ^ (mon.personality >>> 16) ^ (mon.personality & 0xffff)) < 8;
    if (!!member.shiny !== shiny) conflict('shiny');
    const { heldItem: _, ...rest } = member;
    return {
      ...rest,
      ability: (abilities[mon.abilityNum] ?? abilities[0]) as TrainerPokemon['ability'],
      nature: NATURES[mon.personality % NATURES.length]!,
      ...(held && { heldItem: held }),
      moves: mon.moves.map(moveId) as TrainerPokemon['moves'],
      ivs: mon.ivs,
      evs: mon.evs,
      friendship: mon.friendship,
    };
  };

  const joined = battles.map((battle): T => {
    if (!battle.edition || !battle.facility) return battle;
    return {
      ...battle,
      trainers: battle.trainers.map(trainer => ({
        ...trainer,
        teams: trainer.teams.map((team): TrainerTeam => {
          const { course, floors } = team.when ?? {};
          // An e-Reader card's team is in no cartridge, and its page states no mode and no floor.
          if (!course && !floors) return team;
          const mode = typeof course === 'string' ? course : battle.edition === 'japan' ? 'japan' : undefined;
          const who = `${battle.facility} ${trainer.name ?? trainer.class}`;
          const wanted = numbers(team.members.map(m => forme(m.forme).num));
          let found = trainers.filter(row => row.facility === battle.facility && row.course === mode && row.floor === floors?.min
            && classes[row.class]?.includes(trainer.class ?? '') && numbers(row.party.map(numberOf)) === wanted);
          if (found.length > 1) {
            const holding = (held: readonly (string | undefined)[]) => JSON.stringify(held.map(i => i ?? '').sort());
            found = found.filter(row => holding(row.party.map(m => m.item && itemId(m.item))) === holding(team.members.map(m => m.heldItem)));
          }
          if (found.length !== 1) {
            unjoined.push(`${who} ${mode ?? 'no-mode'} floor ${floors?.min}: ${found.length === 0 ? 'joins nothing' : 'joins two things'}`);
            return team;
          }
          const left = [...found[0]!.party];
          return {
            ...team,
            members: team.members.map(member => {
              const alike = (m: PretTowerMon) => numberOf(m) === forme(member.forme).num;
              const at = left.findIndex(m => alike(m) && (m.item && itemId(m.item)) === member.heldItem);
              const [mon] = left.splice(at >= 0 ? at : left.findIndex(alike), 1);
              return add(member, mon!, field => {
                const conflict = `trainer:${idOf(who)}:${field}:${GROUPS[battle.facility as PretTowerTrainer['facility']]}`;
                if (!recorded(conflict)) unrecorded.add(conflict);
              });
            }),
          };
        }),
      })),
    };
  });
  if (unrecorded.size > 0) fail(`${unrecorded.size} unrecorded pret conflicts, such as ${[...unrecorded].slice(0, 12).join(', ')}`);
  return { battles: joined, unjoined };
}

function fail(why: string): never {
  throw new Error(`Trainers: ${why}`);
}
