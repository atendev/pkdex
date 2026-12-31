/** Numbers the trainer battles and lays out the files of one version group. */

import { toId } from '../ids/toId';
import { splitParts } from '../pipeline/parts';
import type { TrainerBattle, TrainerBattleIndexRow } from '../../src/records';

/** `tables/trainer-coverage.json`: the games with battles. A game in neither list has none. */
export interface TrainerCoverageTable {
  /** The games' own trainer table is read, so no battle is missing. */
  present: string[];
  partial: string[];
}

export type UnnumberedBattle = Omit<TrainerBattle, 'id'>;

/**
 * `tables/trainer-ids.json`: for each ID without its number, the number of each battle and what tells it apart from the others. An entry is never removed, so a number
 * is never used again.
 */
export type TrainerIds = Readonly<Record<string, readonly (readonly [number: number, print: string])[]>>;

/** The id of a class or name. A cell such as `???` has none. */
export const idOf = (text: string): string => (/[a-z]/i.test(text) ? toId(text) : '');

const baseId = ({ location, facility, trainers }: UnnumberedBattle) =>
  [location ?? facility ?? 'no-place', ...trainers.flatMap(t => [t.class, t.name].flatMap(part => (part ? idOf(part) || [] : [])))].join('-');

/** Levels, moves and prizes are left out, so a corrected value keeps the battle's number. A corrected Pokémon needs its entry in the table corrected too. */
const fingerprint = ({ games, area, trainers }: UnnumberedBattle) =>
  JSON.stringify([games, area ?? '', trainers.map(t => t.teams.map(team => team.members.map(m => m.forme)))]);

/**
 * Gives each battle its number from `table`. Numbers count within the version groups a battle is written to, so an ID names one battle in each. `added` is the entries
 * the table does not have.
 */
export function numberBattles(battles: readonly UnnumberedBattle[], table: TrainerIds, versionGroup: (game: string) => string): { battles: TrainerBattle[]; table: TrainerIds; added: string[] } {
  const next: Record<string, (readonly [number, string])[]> = Object.fromEntries(Object.entries(table).map(([id, seen]) => [id, [...seen]]));
  const taken = new Set<readonly [number, string]>();
  const added: string[] = [];
  // The last number used for each ID in each version group.
  const last = new Map<string, number>();
  const use = (base: string, games: readonly string[], number: number) => {
    for (const game of games) {
      const at = `${base} ${versionGroup(game)}`;
      last.set(at, Math.max(last.get(at) ?? 0, number));
    }
  };
  for (const [base, seen] of Object.entries(table)) for (const [number, print] of seen) use(base, (JSON.parse(print) as [string[]])[0], number);
  // Every battle the table knows takes its number before a new one gets the next.
  const entries = battles.map(battle => {
    const print = fingerprint(battle);
    const entry = table[baseId(battle)]?.find(e => e[1] === print && !taken.has(e));
    if (entry) taken.add(entry);
    return entry;
  });
  const numbered = battles.map((battle, i): TrainerBattle => {
    const base = baseId(battle);
    let entry = entries[i];
    if (!entry) {
      entry = [1 + Math.max(...battle.games.map(game => last.get(`${base} ${versionGroup(game)}`) ?? 0)), fingerprint(battle)];
      use(base, battle.games, entry[0]);
      (next[base] ??= []).push(entry);
      added.push(`${base} ${JSON.stringify(entry)}`);
    }
    return { id: entry[0] === 1 ? base : `${base}-${entry[0]}`, ...battle };
  });
  return { battles: numbered, table: next, added };
}

export function trainerFiles(versionGroup: string, battles: readonly TrainerBattle[]): [path: string, value: unknown][] {
  const sorted = battles.toSorted((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return splitParts(`trainers/${versionGroup}`, sorted, parts => parts.flatMap((part, i): TrainerBattleIndexRow[] => part.map(b => ({
    id: b.id,
    games: b.games,
    trainers: b.trainers.map(t => ({ ...(t.class && { class: t.class }), ...(t.name && { name: t.name }) })),
    ...(b.location && { location: b.location }),
    ...(b.facility && { facility: b.facility }),
    part: i + 1,
  }))));
}
