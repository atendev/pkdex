/** The rules that turn source rows into the sets and pools of a battle facility file. */

import type { BattleFacility, FacilityPool, FacilitySet } from '../../src/records';
import type { FacilityListRow } from '../history/bulbapediaFacilityLists';
import type { PretSet } from '../history/pretFacilities';

/** Turns a name as a source writes it into an ID. A look or form stands in `dex`, after the number. */
export interface FacilityNames {
  forme(dex: string): string | Pick<FacilitySet, 'forme' | 'appearance'> | undefined;
  item(name: string): string | undefined;
  move(name: string): string | undefined;
  ability(name: string): string | undefined;
  /** A pret constant of a species, with the form number where the table has one. */
  species(constant: string, form?: number): string | undefined;
}

const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;

const byStat = (values: readonly (number | null)[]) => Object.fromEntries(STATS.flatMap((stat, i) => (values[i] ? [[stat, values[i]]] : [])));

const need = <T>(value: T | undefined, what: string): T => {
  if (value === undefined) throw new Error(`battle facilities: ${what}`);
  return value;
};

export interface ListReading {
  /** Where the rows come from, for errors. */
  where: string;
  /** The page's natures are stored by the game and then not used. */
  unusedNature?: boolean;
}

const formeFields = (forme: string | Pick<FacilitySet, 'forme' | 'appearance'>) => (typeof forme === 'string' ? { forme } : forme);

export function setFromRow(row: FacilityListRow, names: FacilityNames, { where, unusedNature }: ListReading): FacilitySet {
  const at = `${where} ${row.dex} ${row.name}`;
  const named = (kind: 'item' | 'move' | 'ability', name: string) => need(names[kind](name), `${at} has the unknown ${kind} ${name}`);
  const nature = row.nature?.toLowerCase();
  const level = row.level === undefined ? undefined : /^\d+$/.test(row.level) ? Number(row.level) : need(undefined, `${at} has the level ${row.level}`);
  return {
    ...formeFields(need(names.forme(row.dex), `${at} has no forme`)),
    ...(level !== undefined && { level }),
    ...(row.ability && { ability: named('ability', row.ability) }),
    ...(row.item !== undefined && { heldItem: row.item === '' || row.item === 'None' || row.item === 'No item' ? null : named('item', row.item) }),
    moves: row.moves.map(move => named('move', move)),
    ...(nature && (unusedNature ? { unusedNature: nature } : { nature })),
    ...(row.evs && { evs: byStat(row.evs) }),
    ...(row.stats && { stats: Object.fromEntries(STATS.map((stat, i) => [stat, row.stats![i]!])) as FacilitySet['stats'] }),
    ...(row.effort && { effortLevels: byStat(row.effort) }),
  };
}

/** Keys the sets `{forme}-{n}`, counted in the source's order. */
export function keySets(sets: readonly FacilitySet[]): [key: string, set: FacilitySet][] {
  const seen = new Map<string, number>();
  return sets.map(set => {
    const n = (seen.get(set.forme) ?? 0) + 1;
    seen.set(set.forme, n);
    return [`${set.forme}-${n}`, set];
  });
}

const joinKey = (set: Pick<FacilitySet, 'forme' | 'moves'>) => `${set.forme} ${set.moves.toSorted().join(' ')}`;

/** What tells apart two sets of one forme, moves and item, such as a page's rows for two pairs of games. */
const SPREAD: readonly (keyof FacilitySet)[] = ['nature', 'unusedNature', 'evs', 'ability'];

/** Two pages of one facility may write 252 and 255 for the same EVs. */
const compared = (value: unknown) => JSON.stringify(value, (_, v: unknown) => (v === 255 ? 252 : v));

/**
 * Finds sets by forme and moves, then by item, then by nature, EVs and ability. A set that joins nothing or two different things is `undefined`; two entries that are the same set in every
 * field give the first.
 */
export function joiner(sets: readonly (readonly [key: string, set: FacilitySet])[]): (set: Partial<FacilitySet> & Pick<FacilitySet, 'forme' | 'moves'>) => string | undefined {
  const by = Map.groupBy(sets, ([, set]) => joinKey(set));
  return (wanted: Partial<FacilitySet> & Pick<FacilitySet, 'forme' | 'moves'>) => {
    let found = by.get(joinKey(wanted)) ?? [];
    for (const field of ['heldItem', ...SPREAD] as const) {
      if (found.length < 2 || wanted[field] === undefined) continue;
      found = found.filter(([, set]) => compared(set[field]) === compared(wanted[field]));
    }
    if (new Set(found.map(([, set]) => JSON.stringify(set))).size !== 1) return undefined;
    return found[0]![0];
  };
}

/** pret's order of names for a stat in an EV spread, to ours. */
export const PRET_STATS: Readonly<Record<string, (typeof STATS)[number]>> = {
  hp: 'hp', attack: 'atk', defense: 'def', sp_attack: 'spa', sp_defense: 'spd', special_attack: 'spa', special_defense: 'spd', speed: 'spe',
};

/**
 * The EVs the game's code gives a set trained in `trained`: 510 shared out, at most 255 a stat. A page that writes 252 for 255 is corrected; any other difference
 * throws. `raised` counts the values corrected.
 */
export function codeEvs(page: Partial<Record<string, number>>, trained: readonly string[], where: string): { evs: Record<string, number>; raised: number } {
  const stats = trained.map(stat => need(PRET_STATS[stat], `${where} is trained in ${stat}`));
  const value = Math.min(255, Math.floor(510 / stats.length));
  const written = Object.keys(page).sort().join(' ');
  if (written !== [...stats].sort().join(' ')) throw new Error(`battle facilities: ${where} has EVs in ${written}, and the game trains ${stats.join(' ')}`);
  let raised = 0;
  for (const stat of stats) {
    if (page[stat] === value) continue;
    if (!(value === 255 && page[stat] === 252)) throw new Error(`battle facilities: ${where} has ${page[stat]} ${stat} EVs, and the game gives ${value}`);
    raised++;
  }
  return { evs: Object.fromEntries(STATS.filter(stat => stats.includes(stat)).map(stat => [stat, value])), raised };
}

export interface PretCheck {
  /** The keys of the sets pret has, by pret's position. */
  keys: string[];
  /** How many EV values were 252 on the page and 255 in the game. */
  raised: number;
  /** The differences between the two sources, one line each. */
  conflicts: string[];
}

/**
 * Checks a page's sets against pret's table of the same pool, which wins a conflict. `sets` is changed in place. A pret row that joins nothing or two things is a
 * conflict with no key, and throws; so does a difference `recorded` does not know.
 */
export function checkAgainstPret(sets: readonly (readonly [string, FacilitySet])[], pret: readonly PretSet[], names: FacilityNames, recorded: (conflict: string) => boolean, where: string): PretCheck {
  const join = joiner(sets);
  const by = new Map(sets);
  const conflicts: string[] = [];
  let raised = 0;
  const keys = pret.map((row, i) => {
    const at = `${where} set ${i + 1} (${row.species})`;
    const forme = need(names.species(row.species, row.form), `${at} has no forme`);
    const moves = row.moves.map(move => need(names.move(move), `${at} has the unknown move ${move}`));
    const item = row.item === undefined || row.item === 'none' ? null : need(names.item(row.item), `${at} has the unknown item ${row.item}`);
    // Where rows share forme, moves and item, the nature and then the EVs tell them apart.
    const wanted = { forme, moves, heldItem: item };
    const spread: Partial<FacilitySet>[] = row.nature ? [{ nature: row.nature }, { unusedNature: row.nature }] : [];
    if (row.trained) {
      const trained = new Set(row.trained.map(stat => PRET_STATS[stat]));
      const value = Math.min(255, Math.floor(510 / trained.size));
      const evs = Object.fromEntries(STATS.filter(stat => trained.has(stat)).map(stat => [stat, value]));
      spread.push(...[{ nature: row.nature, evs }, { unusedNature: row.nature, evs }]);
    }
    const key = need(spread.reduce<string | undefined>((found, extra) => found ?? join({ ...wanted, ...extra }), join(wanted)), `${at} joins no one set of the page`);
    const set = by.get(key)!;
    const differs = (field: 'heldItem' | 'nature', ours: string | null | undefined, theirs: string | null) => {
      if (ours === theirs) return;
      // A page with no cell states nothing, so pret's "no item" fills it.
      if (field === 'heldItem' && ours === undefined && theirs === null) {
        set.heldItem = null;
        return;
      }
      const conflict = `${where} ${key} ${field}: ${ours} on the page, ${theirs} in pret`;
      if (!recorded(conflict)) throw new Error(`battle facilities: unrecorded conflict: ${conflict}`);
      conflicts.push(conflict);
      set[field] = theirs as string;
    };
    differs('heldItem', set.heldItem, item);
    if (row.nature && set.unusedNature === undefined) differs('nature', set.nature, row.nature);
    if (row.trained) {
      const checked = codeEvs(set.evs ?? {}, row.trained, at);
      set.evs = checked.evs;
      raised += checked.raised;
    }
    return key;
  });
  return { keys, raised, conflicts };
}

export interface TrainerList {
  trainer: NonNullable<FacilityPool['trainers']>[number];
  /** Keys of the sets the trainer draws from. */
  sets: string[];
}

/**
 * The pools of a facility: trainers with one set list share a pool. With `highTier`, the game never picks a set it marks at Level 50, so a list that crosses the
 * mark gives two pools, and a list above it only the Open Level one.
 */
export function trainerPools(trainers: readonly TrainerList[], highTier?: (key: string) => boolean): BattleFacility['pools'] {
  const pools = new Map<string, FacilityPool & { sets: string[]; trainers: TrainerList['trainer'][] }>();
  const add = (trainer: TrainerList['trainer'], sets: string[], level?: 50 | 'open') => {
    const id = JSON.stringify([level, sets]);
    const pool = pools.get(id) ?? { ...(level !== undefined && { when: { level } }), trainers: [], sets };
    pool.trainers.push(trainer);
    pools.set(id, pool);
  };
  for (const { trainer, sets } of trainers) {
    const low = highTier ? sets.filter(key => !highTier(key)) : sets;
    if (low.length === sets.length) {
      add(trainer, sets);
      continue;
    }
    if (low.length > 0) add(trainer, low, 50);
    add(trainer, sets, 'open');
  }
  return [...pools.values()];
}
