/** Numbers the trainer battles and lays out the files of one version group. */

import { toId } from '../ids/toId';
import { splitParts } from '../pipeline/parts';
import type { TrainerBattle, TrainerBattleIndexRow } from '../../src/records';

export type UnnumberedBattle = Omit<TrainerBattle, 'id'>;

/**
 * `tables/trainer-ids.json`: for each ID without its number, what told each battle apart when it got one, in number order. An entry is never removed, so a number is
 * never used again.
 */
export type TrainerIds = Readonly<Record<string, readonly string[]>>;

/** The id of a class or name. A cell such as `???` has none. */
export const idOf = (text: string): string => (/[a-z]/i.test(text) ? toId(text) : '');

const baseId = ({ location, facility, trainers }: UnnumberedBattle) =>
  [location ?? facility ?? 'no-place', ...trainers.flatMap(t => [t.class, t.name].flatMap(part => (part ? idOf(part) || [] : [])))].join('-');

/** Levels, moves and prizes are left out, so a corrected value keeps the battle's number. */
const fingerprint = ({ games, area, trainers }: UnnumberedBattle) =>
  JSON.stringify([games, area ?? '', trainers.map(t => t.teams.map(team => team.members.map(m => m.forme)))]);

export function numberBattles(battles: readonly UnnumberedBattle[], table: TrainerIds): { battles: TrainerBattle[]; table: TrainerIds } {
  const next: Record<string, string[]> = Object.fromEntries(Object.entries(table).map(([id, seen]) => [id, [...seen]]));
  const taken = new Set<string>();
  const numbered = battles.map(battle => {
    const base = baseId(battle);
    const print = fingerprint(battle);
    const seen = next[base] ??= [];
    let at = seen.findIndex((other, i) => other === print && !taken.has(`${base} ${i}`));
    if (at < 0) at = seen.push(print) - 1;
    taken.add(`${base} ${at}`);
    return { id: at === 0 ? base : `${base}-${at + 1}`, ...battle };
  });
  return { battles: numbered, table: next };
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
