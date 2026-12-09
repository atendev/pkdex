import type { Finding } from '../pipeline/report';
import type { LearnRecord } from '../schema/learnset.ts';

/** The version group whose learnsets the `@pkmn/mods` Champions mod fills (ticket 096). */
export const CHAMPIONS_GROUP = 'champions';

/**
 * The method a mod row maps to. The mod carries `9M` only, Showdown's bucket for every move a Generation 9 forme learns outside
 * level-up, egg and tutor sources. PokeAPI files all 19,810 of its Champions rows under `train`, and Champions has no machines
 * (`machine` entries must join a `machines.json` row), so `train` is the method the group's own rows already use.
 */
export const CHAMPIONS_MOD_METHOD = 'train' as const;

/** Mod rows of one forme: Showdown move ID → source codes. Learnsets of the mod without a `learnset` key are empty. */
export type ModLearnsetTable = Readonly<Record<string, { learnset?: Readonly<Record<string, readonly string[]>> }>>;

export interface ChampionsModInput {
  /** The mod's `Learnsets` table, keyed by Showdown forme ID. */
  table: ModLearnsetTable;
  /** Showdown forme ID → pkdex forme ID. */
  formeByShowdown: ReadonlyMap<string, string>;
  /** Showdown move ID → pkdex move ID. */
  moveByShowdown: ReadonlyMap<string, string>;
  /** Whether a forme is in the Champions game by the mod's own listing, which decides who may take a base-species fallback. */
  inGame: (formeId: string) => boolean;
}

export interface ModRows {
  /** pkdex forme ID → record key → record, for formes whose mod entry lists moves. */
  rows: Map<string, Map<string, LearnRecord>>;
  findings: Finding[];
}

const err = (check: string, message: string): Finding => ({ severity: 'error', check, message });
const note = (check: string, message: string): Finding => ({ severity: 'report', check, message });

/**
 * Reads the mod's rows to learn records (ticket 096). A key that matches no pkdex forme is reported, a move that matches no pkdex
 * move or a source code other than `9M` fails the build, so a changed mod cannot slide in unread.
 */
export function readChampionsModRows(input: ChampionsModInput): ModRows {
  const rows = new Map<string, Map<string, LearnRecord>>();
  const findings: Finding[] = [];
  const unknownFormes: string[] = [];
  const unknownMoves = new Set<string>();
  const badCodes = new Set<string>();
  for (const [key, entry] of Object.entries(input.table)) {
    const moves = Object.entries(entry.learnset ?? {});
    if (moves.length === 0) continue;
    const forme = input.formeByShowdown.get(key);
    if (forme === undefined) { unknownFormes.push(key); continue; }
    const records = new Map<string, LearnRecord>();
    for (const [showdownMove, codes] of moves) {
      const move = input.moveByShowdown.get(showdownMove);
      if (move === undefined) { unknownMoves.add(showdownMove); continue; }
      for (const code of codes) if (code !== '9M') badCodes.add(code);
      if (codes.length > 0 && codes.every(code => code === '9M')) records.set(`${move}|${CHAMPIONS_MOD_METHOD}|`, { move, method: CHAMPIONS_MOD_METHOD, versionGroup: CHAMPIONS_GROUP });
    }
    if (records.size > 0) rows.set(forme, records);
  }
  if (unknownMoves.size > 0) findings.push(err('learnset-mod-rows', `the Champions mod lists ${unknownMoves.size} move(s) that match no pkdex move: ${[...unknownMoves].sort().slice(0, 10).join(', ')}`));
  if (badCodes.size > 0) findings.push(err('learnset-mod-rows', `the Champions mod has source code(s) other than 9M: ${[...badCodes].sort().join(', ')}`));
  if (unknownFormes.length > 0) findings.push(note('learnset-mod-rows', `${unknownFormes.length} Champions mod learnset key(s) match no pkdex forme and are skipped: ${unknownFormes.sort().join(', ')}`));
  return { rows, findings };
}
