import { z } from 'zod';
import type { Finding } from '../pipeline/report';
import type { Pkhex } from './pkhex';
import { ZA_DEBUT_VERSION, type ZaItemRow, type ZaMoveRow, type ZaPersonalRow, type ZaTextportData, type ZaTimingRow } from './zaTextportSource';

/** The name this source goes by in comparisons and conflict entries. */
export const ZA_TEXTPORT_NAME = 'za-textport';

const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;
export type StatKey = (typeof STATS)[number];
export type StatTable = Record<StatKey, number>;

/** The game's type codes, in order. Stellar and Shadow have no code in this table. */
const TYPE_IDS = ['normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel', 'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark', 'fairy'] as const;

/** The game's egg group codes (1 to 15). Names are pkdex's ids. */
const EGG_GROUP_IDS: Readonly<Record<number, string>> = {
  1: 'monster', 2: 'water-1', 3: 'bug', 4: 'flying', 5: 'field', 6: 'fairy', 7: 'grass', 8: 'human-like', 9: 'water-3',
  10: 'mineral', 11: 'amorphous', 12: 'water-2', 13: 'ditto', 14: 'dragon', 15: 'undiscovered',
};

export const FormeMapSchema = z.object({
  entries: z.array(z.object({ forme: z.string().min(1), national: z.number().int().positive(), form: z.number().int().min(0) }).strict()),
  /** Formes of the Z-A roster the personal table has no row for. */
  unmapped: z.array(z.object({ forme: z.string().min(1), reason: z.string().min(1) }).strict()),
}).strict();
export type FormeMap = z.infer<typeof FormeMapSchema>;

/** The dump's item numbers that carry a price or a TM number, mapped to pkdex item ids. Names were the join key when the table was written and are not kept. */
export const ItemMapSchema = z.object({
  entries: z.array(z.object({ id: z.number().int().positive(), item: z.string().min(1) }).strict()),
  /** Priced items, or TMs, that pkdex has no item for. */
  unmapped: z.array(z.object({ id: z.number().int().positive(), reason: z.string().min(1) }).strict()),
}).strict();
export type ItemMap = z.infer<typeof ItemMapSchema>;

/** One forme's row of the personal table, read into pkdex's vocabulary. */
export interface ZaForme {
  national: number;
  form: number;
  /** True for a Mega introduced by Legends: Z-A. Its ability slots hold the base species' abilities and are not read (see `ownAbilities`). */
  newMega: boolean;
  types: string[];
  baseStats: StatTable;
  /** Ability numbers in slot order: `Ability1`, `Ability2`, `AbilityH`. */
  abilityNumbers: readonly [number, number, number];
  eggGroups: string[];
  /** Only the stats that yield. */
  evYield: Partial<StatTable>;
  catchRate: number;
  baseFriendship: number;
}

/** The cooldown, timing and range of a move or of one of its variants, in the order the fields ship. */
export interface ZaTiming {
  cooldown: number;
  duration: number;
  windUpFrames: number;
  executionFrames: number;
  range: { min: number; max: number; effective: number };
}

/** The number added to a move number for each variant's row. */
const VARIANT_OFFSET = { base: 0, plus: 1000, rogue: 2000 } as const;

/** A move of the table, read into pkdex's vocabulary. */
export interface ZaMove {
  type: string;
  /** `null` where the table gives 0 or 1, its placeholder for a move with no fixed power. */
  power: number | null;
  /** The power of the Plus Move variant row, `null` where it is the placeholder, `undefined` where the move has no such row. */
  plusPower?: number | null;
  /** The power of the Rogue Mega Evolution variant row, read like `plusPower`. */
  roguePower?: number | null;
  /** The crit ratio, or `undefined` when the rank is not a plain 0 to 2. */
  critRatio?: number;
  heal?: [number, number];
  drain?: [number, number];
  recoil?: [number, number];
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
/** A percent as a reduced fraction of 1: 50 is [1, 2], 33 is [33, 100]. 0 is no value. */
const fraction = (percent: number): [number, number] | undefined => (percent === 0 ? undefined : [percent / gcd(percent, 100), 100 / gcd(percent, 100)]);

const statsOf = (values: readonly number[]): StatTable => Object.fromEntries(STATS.map((stat, i) => [stat, values[i]!])) as StatTable;

/** The parsed dump with the committed forme map. */
export class ZaTextport {
  private readonly rows = new Map<string, ZaPersonalRow>();
  private readonly byForme = new Map<string, ZaPersonalRow>();
  private readonly moveRows = new Map<number, ZaMoveRow>();
  private readonly itemRows = new Map<string, ZaItemRow>();
  private readonly timingRows = new Map<number, ZaTimingRow>();

  constructor(readonly data: ZaTextportData, readonly map: FormeMap, readonly itemMap: ItemMap = { entries: [], unmapped: [] }) {
    const byNumber = new Map(data.items?.map(row => [row.id, row]));
    for (const { id, item } of itemMap.entries) { const row = byNumber.get(id); if (row) this.itemRows.set(item, row); }
    for (const row of data.personal) this.rows.set(`${row.national}:${row.form}`, row);
    for (const { forme, national, form } of map.entries) {
      const row = this.rows.get(`${national}:${form}`);
      if (row) this.byForme.set(forme, row);
    }
    for (const move of data.moves) this.moveRows.set(move.id, move);
    for (const row of data.timings) this.timingRows.set(row.id, row);
  }

  /** The dump's own row of a forme. */
  personalRow(id: string): ZaPersonalRow | undefined {
    return this.byForme.get(id);
  }

  /** The forme's row, or undefined when the map has none or points at no row. */
  forme(id: string): ZaForme | undefined {
    const row = this.byForme.get(id);
    if (!row) return undefined;
    const [first, second] = row.types;
    return {
      national: row.national,
      form: row.form,
      newMega: row.debut === ZA_DEBUT_VERSION,
      types: [TYPE_IDS[first]!, ...(second === first ? [] : [TYPE_IDS[second]!])],
      baseStats: statsOf(row.baseStats),
      abilityNumbers: row.abilities,
      eggGroups: [...new Set(row.eggGroups.map(code => EGG_GROUP_IDS[code]!))],
      evYield: Object.fromEntries(STATS.flatMap((stat, i) => (row.evYield[i]! > 0 ? [[stat, row.evYield[i]!] as const] : []))),
      catchRate: row.catchRate,
      baseFriendship: row.baseFriendship,
    };
  }

  move(num: number): ZaMove | undefined {
    const row = this.moveRows.get(num);
    if (!row) return undefined;
    return {
      type: TYPE_IDS[row.type]!,
      power: row.power <= 1 ? null : row.power,
      ...(row.plusPower === undefined ? {} : { plusPower: row.plusPower <= 1 ? null : row.plusPower }),
      ...(row.roguePower === undefined ? {} : { roguePower: row.roguePower <= 1 ? null : row.roguePower }),
      ...(row.critRank <= 2 ? { critRatio: row.critRank + 1 } : {}),
      ...(fraction(row.heal) ? { heal: fraction(row.heal)! } : {}),
      ...(fraction(row.drain) ? { drain: fraction(row.drain)! } : {}),
      ...(fraction(row.recoil) ? { recoil: fraction(row.recoil)! } : {}),
    };
  }

  /** The cooldown, timing and range of a move or variant, or undefined where the shot table has no row for it. */
  timing(num: number, variant: keyof typeof VARIANT_OFFSET = 'base'): ZaTiming | undefined {
    const row = this.timingRows.get(num + VARIANT_OFFSET[variant]);
    if (!row) return undefined;
    const [min, max, effective] = row.range;
    return { cooldown: row.recast, duration: row.duration, windUpFrames: row.windUp, executionFrames: row.execution, range: { min, max, effective } };
  }

  /**
   * The buy price of an item in Pokédollars, `null` where the table says the item is not sold (price 0), and `undefined` where the table has no row for it.
   * The price in Mega Shards is a different currency and is not read here. There is no sell price in the table.
   */
  buyPrice(itemId: string): number | null | undefined {
    const row = this.itemRows.get(itemId);
    return row === undefined ? undefined : row.price > 0 ? row.price : null;
  }

  /** The price of every item of the Colorful Screw exchange, by item id. */
  colorfulScrews(): Record<string, number> {
    return Object.fromEntries([...this.itemRows].flatMap(([id, row]) => (row.colorfulScrew > 0 ? [[id, row.colorfulScrew] as const] : [])));
  }

  /** The number of every move with a row, in order. */
  moveNumbers(): number[] {
    return [...this.moveRows.keys()];
  }

  /** Whether the dump has a move row at all, which is every move the game lets a Pokémon use. */
  hasMove(num: number): boolean {
    return this.moveRows.has(num);
  }

  /** Whether any row carries a hidden ability distinct from both of its normal slots. */
  hasHiddenSlot(): boolean {
    return this.data.personal.some(r => r.abilities[2] !== r.abilities[0] && r.abilities[2] !== r.abilities[1]);
  }

  /** Whether any row yields effort points. */
  hasEffortYield(): boolean {
    return this.data.personal.some(r => r.evYield.some(v => v > 0));
  }
}

/**
 * The ability slots of a forme in pkdex's shape: slot 0, slot 1 when it differs from slot 0, and the hidden slot when it
 * differs from both. `idOf` turns an ability number into pkdex's id, or `undefined` for a number no pkdex ability has.
 * Returns `undefined` for a Mega introduced by Z-A, whose slots are not read.
 */
export function abilitySlots(forme: ZaForme, idOf: (number: number) => string | undefined): Record<'0' | '1' | 'H', string | undefined> | undefined {
  if (forme.newMega) return undefined;
  const [first, second, hidden] = forme.abilityNumbers.map(idOf);
  return { '0': first, '1': second !== undefined && second !== first ? second : undefined, H: hidden !== undefined && hidden !== first && hidden !== second ? hidden : undefined };
}

/** The share of the base stat total in the base experience, in percent, by evolution stage. */
const BASE_EXP_PERCENT: Readonly<Record<number, number>> = { 1: 20, 2: 35, 3: 50 };

/**
 * The dump stores the parts of the base experience and PKHeX's `personal_za` the result, so each mapped forme checks one extraction
 * against the other: `ceil(base stat total x share) + addend`.
 */
export function checkZaBaseExperience(zat: ZaTextport, pkhex: Pick<Pkhex, 'zaBaseExperience'>): Finding[] {
  return zat.map.entries.flatMap(({ forme }) => {
    const row = zat.personalRow(forme);
    if (!row) return [];
    const total = row.baseStats.reduce((sum, stat) => sum + stat, 0);
    const computed = Math.ceil((total * BASE_EXP_PERCENT[row.evoStage]!) / 100) + row.baseExpAddend;
    const held = pkhex.zaBaseExperience(row.national, row.form);
    return held === computed ? [] : [{ severity: 'error' as const, check: 'za-base-experience', message: `forme ${forme}: personal_za gives ${held ?? 'no row'} and the za-textport parts give ${computed}` }];
  });
}

export interface ZaCheckInput {
  zat: ZaTextport;
  /** Every shipped forme: id, species id and the species' national number. */
  formes: Readonly<Record<string, { id: string; species: string }>>;
  species: Readonly<Record<string, { id: string; num: number }>>;
  /** The formes the Legends: Z-A and Mega Dimension rosters list as present. */
  roster: readonly string[];
  /** Every shipped move, by id. */
  moves: Readonly<Record<string, { id: string; num?: unknown }>>;
  /** The moves the Legends: Z-A roster lists as present. */
  moveRoster: readonly string[];
  /** Ability numbers pkdex has an ability for. */
  abilityNumbers: ReadonlySet<number>;
  /** Every shipped item id. */
  items?: ReadonlySet<string>;
}

/** `za-textport:forme-map`: the map and the dump agree on every row, and the Z-A roster is covered. */
export function checkZaTextport({ zat, formes, species, roster, moves, moveRoster, abilityNumbers, items }: ZaCheckInput): Finding[] {
  const out: Finding[] = [];
  const error = (message: string) => out.push({ severity: 'error', check: 'za-textport:forme-map', message });
  const seen = new Set<string>();
  const mapped = new Set<string>();
  for (const { forme, national, form } of zat.map.entries) {
    if (mapped.has(forme)) error(`${forme} is mapped twice`);
    mapped.add(forme);
    const record = formes[forme];
    if (!record) { error(`${forme} is mapped but is no forme`); continue; }
    const row = zat.forme(forme);
    if (!row) { error(`${forme} maps to ${national}:${form}, which the dump has no row for`); continue; }
    const num = species[record.species]?.num;
    if (num !== national) error(`${forme} maps to national number ${national}, but its species has number ${num}`);
    seen.add(`${national}:${form}`);
    if (!row.newMega) for (const ability of row.abilityNumbers) if (!abilityNumbers.has(ability)) error(`${forme} has ability number ${ability}, which no pkdex ability carries`);
  }
  for (const { forme } of zat.map.unmapped) {
    if (mapped.has(forme)) error(`${forme} is both mapped and listed unmapped`);
    mapped.add(forme);
  }
  for (const id of roster) if (!mapped.has(id)) error(`${id} is on the Legends: Z-A roster and neither mapped nor listed unmapped`);
  const present = new Set(roster);
  for (const id of mapped) if (!present.has(id)) error(`${id} is mapped but not on the Legends: Z-A roster`);
  const nums = new Set<number>();
  for (const id of moveRoster) {
    const num = moves[id]?.num;
    if (typeof num !== 'number') { error(`${id} is on the Legends: Z-A move roster and has no move number`); continue; }
    nums.add(num);
    if (!zat.hasMove(num)) error(`${id} is on the Legends: Z-A move roster, and the dump has no usable move ${num}`);
  }
  for (const row of zat.data.moves) if (!nums.has(row.id)) error(`the dump's usable move ${row.id} is not on the Legends: Z-A move roster`);
  out.push(...checkItemMap(zat, items));
  return out;
}

/** `za-textport:item-map`: every dump row with a price or a TM number is mapped to a shipped item or listed unmapped, and no item is mapped twice. */
export function checkItemMap(zat: ZaTextport, items: ReadonlySet<string> | undefined): Finding[] {
  const out: Finding[] = [];
  const error = (message: string) => out.push({ severity: 'error', check: 'za-textport:item-map', message });
  const rows = new Map(zat.data.items.map(row => [row.id, row]));
  const seen = new Set<number>();
  const used = new Set<string>();
  for (const { id, item } of zat.itemMap.entries) {
    if (seen.has(id)) error(`item number ${id} is mapped twice`);
    seen.add(id);
    if (used.has(item)) error(`${item} is mapped from two item numbers`);
    used.add(item);
    if (!rows.has(id)) error(`item number ${id} is mapped to ${item}, and the dump has no such row`);
    if (items && !items.has(item)) error(`item number ${id} is mapped to ${item}, which is no shipped item`);
  }
  for (const { id } of zat.itemMap.unmapped) {
    if (seen.has(id)) error(`item number ${id} is both mapped and listed unmapped`);
    seen.add(id);
  }
  for (const row of zat.data.items) if ((row.price > 0 || row.machine >= 0) && !seen.has(row.id)) error(`item number ${row.id} has a price or a TM number and is neither mapped nor listed unmapped`);
  return out;
}
