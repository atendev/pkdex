/**
 * Adds pret's numbers to the battles read from Bulbapedia (ADR 0005). A pret row never supplies a team of its own: it joins a team on game, class, species and levels.
 */

import { PRET_TRAINER_GAMES, PRET_TRAINER_REPOS, type PretMon, type PretTrainer, type PretTrainerData, type PretTrainerRepo } from '../history/pretTrainersSource';
import type { TrainerPokemon, TrainerTeam } from '../../src/records';
import { idOf, type UnnumberedBattle } from './trainers';

/** `tables/pret-trainers.json`: per repository, the Bulbapedia classes of each class constant (`name:` and a name for a trainer the pages give no class), and the constants whose names are not pkdex's. */
export interface PretTrainerTable {
  classes: Partial<Record<PretTrainerRepo, Record<string, string[]>>>;
  moves: Record<string, string>;
  items: Record<string, string>;
  species: Record<string, string>;
}

export interface PretJoinInput {
  data: PretTrainerData;
  table: PretTrainerTable;
  /** The national number of a forme's species. */
  numberOf(forme: string): number;
  species: Readonly<Record<string, { num: number }>>;
  moves: ReadonlySet<string>;
  items: ReadonlySet<string>;
  recorded(conflict: string): boolean;
}

export interface PretJoin<T> {
  battles: T[];
  /** The pret rows that join nothing, or two things. */
  unjoined: { repo: PretTrainerRepo; id: string; class: string; reason: 'joins nothing' | 'joins two things' }[];
}

const bare = (name: string) => idOf(name).replaceAll('-', '');

const lookup = (kind: string, ids: Iterable<string>, older: Readonly<Record<string, string>>) => {
  const by = new Map([...ids].map(id => [bare(id), id] as const));
  return (constant: string): string => {
    const id = older[constant] ?? by.get(bare(constant));
    if (!id) throw new Error(`Trainers: pret's ${kind} ${constant} is no pkdex ${kind}; add it to tables/pret-trainers.json`);
    return id;
  };
};

const sameMoves = (a: readonly string[] | undefined, b: readonly string[] | undefined) => a !== undefined && b !== undefined && JSON.stringify(a.toSorted()) === JSON.stringify(b.toSorted());

interface Row {
  trainer: PretTrainer;
  numbers: number[];
  /** Teams this row's species and levels are in, one per battle. */
  joined: Set<UnnumberedBattle>;
  ambiguous: boolean;
}

const shape = (members: readonly (readonly [number: number, level: number | undefined])[]) => members.map(([n, level]) => `${n}:${level}`).sort().join(' ');

/** What a row would ship, whichever row it is. */
const values = ({ trainer }: Row) => JSON.stringify([trainer.double, trainer.items, trainer.ai, trainer.party]);

export function joinPret<T extends UnnumberedBattle>(battles: readonly T[], { data, table, numberOf, species, moves, items, recorded }: PretJoinInput): PretJoin<T> {
  const moveId = lookup('move', moves, table.moves);
  const itemId = lookup('item', items, table.items);
  const speciesId = lookup('species', Object.keys(species), table.species);
  const repoOf = new Map(PRET_TRAINER_REPOS.flatMap(repo => PRET_TRAINER_GAMES[repo].map(game => [game, repo] as const)));
  const rows = new Map<PretTrainerRepo, Map<string, Row[]>>();
  for (const repo of PRET_TRAINER_REPOS) {
    const byShape = new Map<string, Row[]>();
    for (const trainer of data[repo]?.trainers ?? []) {
      // Rows with no Pokémon are placeholders of the table.
      if (trainer.party.length === 0) continue;
      const numbers = trainer.party.map(m => species[speciesId(m.species)]!.num);
      const at = shape(trainer.party.map((m, i) => [numbers[i]!, m.level]));
      byShape.set(at, [...(byShape.get(at) ?? []), { trainer, numbers, joined: new Set(), ambiguous: false }]);
    }
    rows.set(repo, byShape);
  }

  const candidates = (repo: PretTrainerRepo, trainer: { class?: string; name?: string }, team: TrainerTeam) => {
    // Pages state no class for many bosses and rivals, so the table names them.
    const as = trainer.class ?? `name:${trainer.name}`;
    return (rows.get(repo)!.get(shape(team.members.map(m => [numberOf(m.forme), m.level]))) ?? []).filter(row => table.classes[repo]?.[row.trainer.class]?.includes(as));
  };

  // First which battles each row could belong to: a row that fits more battles than there are rows like it joins two things.
  for (const battle of battles) {
    for (const trainer of battle.trainers) {
      for (const team of trainer.teams) {
        for (const repo of new Set((team.games ?? battle.games).flatMap(game => repoOf.get(game) ?? []))) {
          for (const row of candidates(repo, trainer, team)) row.joined.add(battle);
        }
      }
    }
  }
  for (const byShape of rows.values()) {
    for (const group of byShape.values()) {
      for (const alike of Map.groupBy(group, row => `${row.trainer.class} ${values(row)}`).values()) {
        const fought = new Set(alike.flatMap(row => [...row.joined]));
        for (const row of alike) row.ambiguous = fought.size > alike.length;
      }
    }
  }

  const unrecorded = new Set<string>();
  const used = new Set<Row>();

  const add = (team: TrainerTeam, row: Row, repo: PretTrainerRepo, battle: UnnumberedBattle, name: string): TrainerTeam => {
    const { trainer, numbers } = row;
    const conflict = (field: string) => {
      const key = `pret|${battle.location ?? battle.facility ?? 'no-place'}|${name}|${field}`;
      if (!recorded(key)) unrecorded.add(key);
    };
    const left = trainer.party.map((m, i) => ({ m, number: numbers[i]! }));
    const members = team.members.map((member): TrainerPokemon => {
      // Two Pokémon of one species and level are told apart by their moves.
      const alike = (x: (typeof left)[number]) => x.number === numberOf(member.forme) && x.m.level === member.level;
      const moved = left.findIndex(x => alike(x) && sameMoves(member.moves, x.m.moves?.map(moveId)));
      const at = moved >= 0 ? moved : left.findIndex(alike);
      return withMon(member, left.splice(at, 1)[0]!.m, repo, conflict);
    });
    const battleType = trainer.double ? 'double' : trainer.double === false && battle.trainers.length === 1 ? 'single' : undefined;
    // A Sky, Inverse or Rotation Battle is a rule the flag does not hold.
    if (team.battleType && battleType && team.battleType !== battleType && (team.battleType === 'single' || team.battleType === 'double')) conflict('battleType');
    const type = team.battleType === 'single' || team.battleType === 'double' ? battleType ?? team.battleType : team.battleType ?? battleType;
    const { members: _, ...rest } = team;
    return {
      ...rest,
      ...(type && { battleType: type }),
      ...(trainer.items.length > 0 && { items: trainer.items.map(itemId) as TrainerTeam['items'] }),
      ...(trainer.ai.length > 0 && { aiFlags: trainer.ai }),
      members,
    };
  };

  const withMon = (member: TrainerPokemon, mon: PretMon, repo: PretTrainerRepo, conflict: (field: string) => void): TrainerPokemon => {
    const out = { ...member };
    if (mon.item) {
      const held = itemId(mon.item) as TrainerPokemon['heldItem'];
      if (out.heldItem && out.heldItem !== held) conflict('heldItem');
      out.heldItem = held;
    }
    if (mon.moves?.length) {
      const known = mon.moves.map(moveId) as NonNullable<TrainerPokemon['moves']>;
      if (out.moves && !sameMoves(out.moves, known)) conflict('moves');
      out.moves = known;
    } else if (!out.moves && repo !== 'pokered' && repo !== 'pokeyellow') {
      // Generation 1 gives some Pokémon one move of their own, which these rows do not hold.
      out.defaultMoves = true;
    }
    if (mon.iv !== undefined) out.ivs = { hp: mon.iv, atk: mon.iv, def: mon.iv, spa: mon.iv, spd: mon.iv, spe: mon.iv };
    // One Special DV covers both special stats. The HP DV follows from the others.
    if (mon.dvs) out.dvs = { atk: mon.dvs.atk, def: mon.dvs.def, spa: mon.dvs.spc, spd: mon.dvs.spc, spe: mon.dvs.spe };
    return out;
  };

  const joinedBattles = battles.map((battle): T => ({
    ...battle,
    trainers: battle.trainers.map(trainer => ({
      ...trainer,
      teams: trainer.teams.flatMap(team => {
        const games = team.games ?? battle.games;
        // The games that end up with the same values share one team.
        const made = new Map<string, { team: TrainerTeam; games: TrainerTeam['games'] & string[] }>();
        for (const game of games) {
          const repo = repoOf.get(game);
          const found = repo ? candidates(repo, trainer, team) : [];
          const one = found.length > 0 && new Set(found.map(values)).size === 1 ? found.filter(row => !row.ambiguous) : [];
          // Twins of one class take the rows in the table's order.
          const row = one.find(r => !used.has(r)) ?? one[0];
          if (row) used.add(row);
          else for (const r of found) r.ambiguous = true;
          const built = row ? add(team, row, repo!, battle, trainer.name ?? trainer.class ?? '') : team;
          const key = JSON.stringify(built);
          const entry = made.get(key) ?? { team: built, games: [] };
          entry.games.push(game);
          made.set(key, entry);
        }
        return [...made.values()].map(entry => (made.size === 1 ? entry.team : { ...entry.team, games: entry.games }));
      }),
    })),
  }));
  if (unrecorded.size > 0) throw new Error(`Trainers: ${unrecorded.size} unrecorded pret conflicts, such as ${[...unrecorded].slice(0, 10).join(', ')}`);

  const unjoined: PretJoin<T>['unjoined'] = [];
  for (const [repo, byShape] of rows) {
    for (const group of byShape.values()) {
      for (const alike of Map.groupBy(group, row => `${row.trainer.class} ${values(row)}`).values()) {
        // Rows that are alike stand for one another.
        if (alike.some(row => used.has(row))) continue;
        for (const { trainer, joined } of alike) unjoined.push({ repo, id: trainer.id, class: trainer.class, reason: joined.size === 0 ? 'joins nothing' : 'joins two things' });
      }
    }
  }
  return { battles: joinedBattles, unjoined };
}
