import { isDeepStrictEqual } from 'node:util';
import { z } from 'zod';
import type { Finding } from '../pipeline/report';
import { GENDER_EIGHTHS, GROWTH_IDS, type StatTable } from './pkhex';
import { XDCODE_HARSH_STATS, type XdCodeData, type XdCodeMoveField, type XdCodeSpeciesField } from './xdCodeSource';

/** The name this source goes by in comparisons and conflict entries. */
export const XDCODE_NAME = 'xd-code';

/** The only version group the tables describe. The Colosseum folder of the repository holds name lists and no numbers. */
export const XD_GROUP = 'xd';

/** The game's type codes. Code 9 is the `???` type, which sits between Steel and Fire. */
const TYPE_IDS = ['normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel', 'unknown', 'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark'] as const;

/** A row range of a table that no entry reads, with the reason. */
const UnreadRange = z.object({ from: z.number().int().min(0), to: z.number().int().min(0), reason: z.string().min(1) }).strict();

export const FormeMapSchema = z.object({
  /** The species row each default forme reads. The rows are in Generation 3's own order after row 251, not in national order. */
  entries: z.array(z.object({ forme: z.string().min(1), row: z.number().int().positive() }).strict()),
  unread: z.array(UnreadRange),
}).strict();
export type FormeMap = z.infer<typeof FormeMapSchema>;

export const MoveMapSchema = z.object({
  entries: z.array(z.object({ move: z.string().min(1), row: z.number().int().positive() }).strict()),
  unread: z.array(UnreadRange),
}).strict();
export type MoveMap = z.infer<typeof MoveMapSchema>;

export const AbilityMapSchema = z.object({
  /** The game's ability numbers to pkdex's ability ids. XD numbers Air Lock 77, after the unused Cacophony at 76, where PokeAPI has it at 76. */
  numbers: z.record(z.string().regex(/^\d+$/), z.string().min(1)),
}).strict();
export type AbilityMap = z.infer<typeof AbilityMapSchema>;

/** One species row, read into pkdex's vocabulary. */
export interface XdForme {
  hatchCycles?: undefined;
  row: number;
  types: string[];
  baseStats: StatTable;
  /** Ability numbers: slot 0 and slot 1. The game has no hidden slot. */
  abilityNumbers: readonly [number, number];
  catchRate: number;
  baseExperience: number;
  baseFriendship: number;
  growthRate: string;
  genderRatio: 'genderless' | { female: number };
}

/** The flags pkdex names that the table holds, for a Shadow move. The table has no field for the others (Metronome, Mimic, Sleep Talk and so on). */
export const XD_FLAG_NAMES = { contact: 'contact', protect: 'protect', magicCoat: 'reflectable', snatch: 'snatch', mirrorMove: 'mirror', sound: 'sound' } as const;

/** One move row, read into pkdex's vocabulary. */
export interface XdMove {
  row: number;
  /** The type code's id. Every Shadow move holds `normal` here, so the byte is not read as their type. */
  type: string;
  /** `null` where the table gives 0 or 1, its placeholder for a move with no fixed power. */
  power: number | null;
  /** `always` where the table gives 0. */
  accuracy: number | 'always';
  pp: number;
  /** Signed: the table stores the byte, so 250 is -6. */
  priority: number;
  /** The table's own target code. It is not pkdex's target vocabulary, so it is never read as one. */
  target: number;
  effect: number;
  effectAccuracy: number;
  /** pkdex's names of the flags the table holds, sorted. */
  flags: string[];
  /** The table's own damage class byte (0 for every move before the Shadow moves, 1 physical and 2 special for them). */
  category: number;
}

type Fields<F extends string> = Readonly<Record<F, number>>;

const named = <F extends string>(fields: readonly F[], row: readonly number[]): Fields<F> => Object.fromEntries(fields.map((f, i) => [f, row[i]!])) as Fields<F>;

const typeId = (code: number, where: string): string => {
  const id = TYPE_IDS[code];
  if (id === undefined) throw new Error(`XD-Code ${where}: type code ${code} is not one the table of codes lists`);
  return id;
};

/** What a Shadow move's table row says about its effect fields, or `undefined` where the build cannot read the effect number. */
export interface EffectFields {
  critRatio: number;
  statChanges?: { stat: string; stages: number; target: 'target' }[];
  ailments?: ({ status: string; target: 'target'; chance?: number } | { volatile: string; target: 'target'; chance?: number })[];
}

/**
 * The effect numbers read for a Shadow move. Each is one that ordinary moves of the table share, and `checkXdCode` holds the reading to every one of
 * those moves in `@pkmn`'s Generation 3 entries. The other effect numbers (48, 215 to 217) are not read here: 48 is the 1/4-of-damage recoil of Take Down,
 * Submission and Struggle, but Shadow End's self damage is half its current HP (ticket 137), and the rest are used by no ordinary move. Bulbapedia's
 * sentence fills them (`bulbapediaShadow.ts`, ticket 125).
 */
const EFFECTS: Readonly<Record<number, (move: XdMove) => EffectFields>> = {
  0: () => ({ critRatio: 1 }),
  4: m => ({ critRatio: 1, ailments: [{ status: 'brn', target: 'target', chance: m.effectAccuracy }] }),
  5: m => ({ critRatio: 1, ailments: [{ status: 'frz', target: 'target', chance: m.effectAccuracy }] }),
  6: m => ({ critRatio: 1, ailments: [{ status: 'par', target: 'target', chance: m.effectAccuracy }] }),
  49: () => ({ critRatio: 1, ailments: [{ volatile: 'confusion', target: 'target' }] }),
  59: () => ({ critRatio: 1, statChanges: [{ stat: 'def', stages: -2, target: 'target' }] }),
  106: () => ({ critRatio: 1 }),
};

/**
 * Moves whose `@pkmn` Generation 3 entry gives a secondary effect that the table's row does not. Waterfall has effect 0 and effect chance 0 in XD, where
 * @pkmn gives it a 20% flinch. The check does not hold the effect number to them, and the build does not overlay their effects.
 */
export const EFFECT_CHECK_EXCEPTIONS: ReadonlySet<string> = new Set(['waterfall']);

/**
 * `harshly` is the effects file's word for a drop of two stages, as in effect 59 (Screech), which `checkXdCode` holds to every ordinary move that shares it.
 * An effect the file describes as "harshly lowers foes <stat>" is read the same way, which gives Shadow Mist (214) its evasion drop. The check holds 58, 60 and 62 to
 * the ordinary moves that use them (Charm, Scary Face and Metal Sound), and 214 has none.
 */
export const effectFields = (move: XdMove, harshlyLowers: ReadonlyMap<number, string> = new Map()): EffectFields | undefined => {
  const known = EFFECTS[move.effect]?.(move);
  if (known) return known;
  const stat = harshlyLowers.get(move.effect);
  return stat === undefined ? undefined : { critRatio: 1, statChanges: [{ stat, stages: -2, target: 'target' }] };
};
export const READ_EFFECTS: readonly number[] = Object.keys(EFFECTS).map(Number);

/** The Shadow move IDs present in each game that has any. */
export type ShadowLists = Readonly<Record<string, ReadonlySet<string>>>;

/** The parsed tables with the committed row maps. */
export class XdCode {
  private readonly formeRows = new Map<string, number>();
  private readonly moveRows = new Map<string, number>();
  private readonly formes = new Map<string, XdForme>();
  private readonly moves = new Map<string, XdMove>();

  /** Effect number to the stat a "harshly lowers foes ..." effect drops, from the effects file. */
  readonly harshlyLowers: ReadonlyMap<number, string>;

  /** The Shadow moves each game's own move list holds, out of the candidates: Colosseum's name list and XD's move table. A list only removes. */
  shadowMoves(candidates: readonly string[]): ShadowLists {
    const colosseum = new Set(this.data.colosseumMoves);
    return { colosseum: new Set(candidates.filter(id => colosseum.has(id))), xd: new Set(candidates.filter(id => this.move(id))) };
  }

  constructor(readonly data: XdCodeData, readonly formeMap: FormeMap, readonly moveMap: MoveMap, readonly abilities: AbilityMap) {
    this.harshlyLowers = new Map((data.harshlyLowers ?? []).map(([effect, stat]) => [effect, XDCODE_HARSH_STATS[stat]!]));
    for (const { forme, row } of formeMap.entries) this.formeRows.set(forme, row);
    for (const { move, row } of moveMap.entries) this.moveRows.set(move, row);
  }

  /** Whether the table row exists and holds data: an all-zero row is padding. */
  private filled(row: readonly number[] | undefined): row is readonly number[] {
    return row !== undefined && row.some(value => value !== 0);
  }

  /** The forme's species row, or `undefined` when the map has no entry for the forme. */
  forme(id: string): XdForme | undefined {
    if (this.formes.has(id)) return this.formes.get(id);
    const at = this.formeRows.get(id);
    const row = at === undefined ? undefined : this.data.species.rows[at];
    const read = this.filled(row) ? this.readForme(at!, row) : undefined;
    if (read) this.formes.set(id, read);
    return read;
  }

  /** The row that stands for a species: the first of its formes, in order, that the game has and the map has a row for. */
  speciesRow(formeIds: readonly string[], placed: (id: string) => boolean): XdForme | undefined {
    for (const id of formeIds) {
      if (!placed(id)) continue;
      const row = this.forme(id);
      if (row) return row;
    }
    return undefined;
  }

  /** The move's row, or `undefined` when the map has no entry for it. */
  move(id: string): XdMove | undefined {
    if (this.moves.has(id)) return this.moves.get(id);
    const at = this.moveRows.get(id);
    const row = at === undefined ? undefined : this.data.moves.rows[at];
    const read = row ? this.readMove(at!, row) : undefined;
    if (read) this.moves.set(id, read);
    return read;
  }

  private readForme(at: number, row: readonly number[]): XdForme {
    const f = named<XdCodeSpeciesField>(this.data.species.fields, row);
    const where = `species row ${at}`;
    const [first, second] = [typeId(f.type1, `${where} type1`), typeId(f.type2, `${where} type2`)];
    const gender = f.genderRatio;
    const eighths = GENDER_EIGHTHS[gender];
    if (gender !== 255 && eighths === undefined) throw new Error(`XD-Code ${where}: gender byte ${gender} is not one of the games' ratios`);
    return {
      row: at,
      types: second === first ? [first] : [first, second],
      baseStats: { hp: f.hp, atk: f.atk, def: f.def, spa: f.spa, spd: f.spd, spe: f.spe },
      abilityNumbers: [f.ability1, f.ability2],
      catchRate: f.catchRate,
      baseExperience: f.baseExp,
      baseFriendship: f.baseHappiness,
      growthRate: GROWTH_IDS[f.levelUpRate]!,
      genderRatio: gender === 255 ? 'genderless' : { female: eighths! },
    };
  }

  private readMove(at: number, row: readonly number[]): XdMove {
    const m = named<XdCodeMoveField>(this.data.moves.fields, row);
    const held = (name: keyof typeof XD_FLAG_NAMES) => m[name] === 1;
    return {
      row: at,
      type: typeId(m.type, `move row ${at}`),
      power: m.power <= 1 ? null : m.power,
      accuracy: m.accuracy === 0 ? 'always' : m.accuracy,
      pp: m.pp,
      priority: m.priority > 127 ? m.priority - 256 : m.priority,
      target: m.target,
      effect: m.effect,
      effectAccuracy: m.effectAccuracy,
      flags: (Object.keys(XD_FLAG_NAMES) as (keyof typeof XD_FLAG_NAMES)[]).filter(held).map(name => XD_FLAG_NAMES[name]).sort(),
      category: m.category,
    };
  }
}

/** The ability slots of a species row in pkdex's shape: slot 0, and slot 1 when it differs from slot 0 and is set. `undefined` for a number with no id. */
export function abilitySlots(forme: XdForme, abilities: AbilityMap): Record<'0' | '1', string | undefined> {
  const [first, second] = forme.abilityNumbers;
  const id = (n: number) => (n === 0 ? undefined : abilities.numbers[String(n)]);
  const [a, b] = [id(first), id(second)];
  return { '0': a, '1': b !== undefined && b !== a ? b : undefined };
}

export interface XdCodeCheckInput {
  xd: XdCode;
  /** Every shipped forme: id, species id and kind. */
  formes: Readonly<Record<string, { id: string; species: string; kind?: string }>>;
  species: Readonly<Record<string, { id: string; num: number }>>;
  /** Every shipped move: id, number, type and generation. */
  moves: Readonly<Record<string, { id: string; num?: unknown; type: string; introducedIn: number }>>;
  /** Ability ids pkdex has. */
  abilityIds: ReadonlySet<string>;
  /** The effect fields of an ordinary move in `@pkmn`'s Generation 3 entry, or `undefined` where it has none. */
  gen3Effects(move: string): { critRatio?: number; statChanges?: unknown; ailments?: unknown; drain?: unknown; recoil?: unknown; heal?: unknown; multihit?: unknown; ohko?: unknown } | undefined;
}

const SPECIES_ROWS = 415;
const MOVE_ROWS = 375;
/** Species national numbers at or below this are in the table at their own number. */
const NATIONAL_ROWS = 251;
const FIRST_SHADOW_ROW = 356;
const LAST_SHADOW_ROW = 373;
const LAST_ORDINARY_ROW = 354;

/** Every row of `0..count-1` is read by an entry or by one range, once. */
function coverage(label: string, count: number, mapped: readonly number[], unread: FormeMap['unread'], error: (message: string) => void): void {
  const seen = new Map<number, string>();
  for (const row of mapped) {
    if (row >= count) error(`${label} maps row ${row}, which the table does not have`);
    if (seen.has(row)) error(`${label} row ${row} is read twice`);
    seen.set(row, 'entry');
  }
  for (const { from, to } of unread) {
    if (to < from || to >= count) error(`${label} lists unread rows ${from} to ${to}, which the table does not have`);
    for (let row = from; row <= to; row++) {
      if (seen.has(row)) error(`${label} row ${row} is both read and listed unread`);
      seen.set(row, 'unread');
    }
  }
  for (let row = 0; row < count; row++) if (!seen.has(row)) error(`${label} row ${row} is neither read nor listed unread`);
}

/**
 * `xdcode:forme-map` and `xdcode:move-map`: every row of both tables is read or listed, every mapped forme is a default forme whose species number
 * agrees with its row where the table is in national order, every ordinary move row holds the move of that number, the Shadow rows hold Shadow
 * moves, every ability number a read row holds has an id, and the effect numbers read for the Shadow moves give what `@pkmn` gives each ordinary
 * move that shares them.
 */
export function checkXdCode({ xd, formes, species, moves, abilityIds, gen3Effects }: XdCodeCheckInput): Finding[] {
  const out: Finding[] = [];
  const error = (check: 'xdcode:forme-map' | 'xdcode:move-map') => (message: string) => out.push({ severity: 'error', check, message });
  const formeError = error('xdcode:forme-map');
  const moveError = error('xdcode:move-map');

  const { species: table, moves: moveTable } = xd.data;
  if (table.rows.length !== SPECIES_ROWS) formeError(`the species table has ${table.rows.length} rows, not ${SPECIES_ROWS}`);
  if (moveTable.rows.length !== MOVE_ROWS) moveError(`the move table has ${moveTable.rows.length} rows, not ${MOVE_ROWS}`);

  const seenFormes = new Set<string>();
  const nationals = new Set<number>();
  for (const { forme, row } of xd.formeMap.entries) {
    if (seenFormes.has(forme)) formeError(`${forme} is mapped twice`);
    seenFormes.add(forme);
    const record = formes[forme];
    if (!record) { formeError(`${forme} is mapped but is no forme`); continue; }
    if (record.kind !== undefined && record.kind !== 'default') formeError(`${forme} is mapped but is not a default forme`);
    const num = species[record.species]?.num;
    if (num === undefined || num < 1 || num > 386) formeError(`${forme} is mapped but its species number ${num} is not a Generation 1 to 3 species`);
    else {
      if (nationals.has(num)) formeError(`species number ${num} is read by two rows`);
      nationals.add(num);
      if (row <= NATIONAL_ROWS && row !== num) formeError(`${forme} maps to row ${row}, but its species has number ${num}, and rows to ${NATIONAL_ROWS} are in national order`);
    }
    if (!xd.forme(forme)) formeError(`${forme} maps to row ${row}, which holds no data`);
  }
  for (let n = 1; n <= 386; n++) if (!nationals.has(n)) formeError(`species number ${n} has no row`);
  coverage('the species table', SPECIES_ROWS, xd.formeMap.entries.map(e => e.row), xd.formeMap.unread, formeError);
  for (const { forme } of xd.formeMap.entries) {
    const row = xd.forme(forme);
    for (const number of row?.abilityNumbers ?? []) {
      if (number === 0) continue;
      const id = xd.abilities.numbers[String(number)];
      if (id === undefined) formeError(`${forme} has ability number ${number}, which the XD ability table has no id for`);
      else if (!abilityIds.has(id)) formeError(`${forme} has ability ${id}, which is no pkdex ability`);
    }
  }

  const seenMoves = new Set<string>();
  for (const { move, row } of xd.moveMap.entries) {
    if (seenMoves.has(move)) moveError(`${move} is mapped twice`);
    seenMoves.add(move);
    const record = moves[move];
    if (!record) { moveError(`${move} is mapped but is no move`); continue; }
    if (row <= LAST_ORDINARY_ROW) {
      if (record.num !== row) moveError(`${move} maps to row ${row}, but its move number is ${JSON.stringify(record.num)}`);
      if (record.type === 'shadow' || record.introducedIn > 3) moveError(`${move} maps to ordinary row ${row} but is not a Generation 1 to 3 move`);
    } else if (row < FIRST_SHADOW_ROW || row > LAST_SHADOW_ROW || record.type !== 'shadow') {
      moveError(`${move} maps to row ${row}, which is not a Shadow row, or is no Shadow move`);
    }
  }
  const shadows = Object.values(moves).filter(m => m.type === 'shadow').map(m => m.id);
  for (const id of shadows) if (!seenMoves.has(id)) moveError(`Shadow move ${id} has no row`);
  coverage('the move table', MOVE_ROWS, xd.moveMap.entries.map(e => e.row), xd.moveMap.unread, moveError);

  // An effect number read for a Shadow move must give what @pkmn gives every ordinary move that shares it.
  for (const { move, row } of xd.moveMap.entries) {
    if (row > LAST_ORDINARY_ROW || EFFECT_CHECK_EXCEPTIONS.has(move)) continue;
    const read = xd.move(move);
    const fields = read ? effectFields(read, xd.harshlyLowers) : undefined;
    const held = gen3Effects(move);
    if (!read || !fields || !held) continue;
    const same = (name: 'statChanges' | 'ailments') => isDeepStrictEqual(fields[name], held[name]);
    const none = (['drain', 'recoil', 'heal', 'multihit', 'ohko'] as const).every(name => held[name] === undefined);
    if (!same('statChanges') || !same('ailments') || !none || (held.critRatio ?? 1) !== fields.critRatio) {
      moveError(`effect ${read.effect} is read as ${JSON.stringify(fields)} for the Shadow moves, but ${move} (row ${row}) has ${JSON.stringify(held)} in Generation 3`);
    }
  }
  return out;
}
