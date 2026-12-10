import { isDeepStrictEqual } from 'node:util';
import { z } from 'zod';
import type { Finding } from '../pipeline/report';
import type { Comparison } from './conflicts';
import { abilitySlots as pkhexAbilitySlots, GENDER_EIGHTHS, GROWTH_IDS, type Pkhex } from './pkhex';
import { PRET_COUNTS, PRET_TABLES, type PretData, type PretTable, type PretTableName } from './pretSource';

/** The name this source goes by in comparisons and conflict entries. */
export const PRET_NAME = 'pret';

/** The version group each table serves, and the PKHeX table it is compared with. */
export const PRET_GROUP: Readonly<Record<PretTableName, { group: string; pkhex: 'rb' | 'gs' | 'c' | 'e' | 'fr' }>> = {
  rb: { group: 'red-blue', pkhex: 'rb' },
  gold: { group: 'gold-silver', pkhex: 'gs' },
  crystal: { group: 'crystal', pkhex: 'c' },
  e: { group: 'emerald', pkhex: 'e' },
  fr: { group: 'firered-leafgreen', pkhex: 'fr' },
};

/** The games whose wild held items the tables give. Silver reads the table of Gold: pokegold builds both from it. */
export const HELD_GAMES = ['gold', 'silver', 'crystal', 'emerald', 'firered', 'leafgreen'] as const;
export type HeldGame = (typeof HELD_GAMES)[number];
/** Generation 2's games: the held items that no other source has. PokeAPI holds Generation 3's, so those only compare. */
export const FILLED_GAMES: readonly HeldGame[] = ['gold', 'silver', 'crystal'];
const TABLE_OF_GAME: Readonly<Record<HeldGame, Exclude<PretTableName, 'rb'>>> = { gold: 'gold', silver: 'gold', crystal: 'crystal', emerald: 'e', firered: 'fr', leafgreen: 'fr' };
/** Item numbers are the game's own. Gold and Silver share a numbering, and so do FireRed and LeafGreen. */
const ITEM_GAME = { gold: 'gold', crystal: 'crystal', e: 'emerald', fr: 'firered' } as const;

const Unread = z.object({ from: z.number().int().positive(), to: z.number().int().positive(), tables: z.array(z.enum(['rb', 'gold', 'crystal', 'e', 'fr'])).min(1), reason: z.string().min(1) }).strict();

export const FormeMapSchema = z.object({
  /** The default forme of each national number from 1 to 386. A table row is joined to its forme by this number, never by a name. */
  entries: z.array(z.object({ forme: z.string().min(1), national: z.number().int().positive() }).strict()),
  /** Rows of a table that are not the forme's own values, so they are not read. */
  unread: z.array(Unread),
}).strict();
export type FormeMap = z.infer<typeof FormeMapSchema>;

export const AbilityMapSchema = z.object({
  /** The game's ability numbers to pkdex's ability ids. Generation 3 numbers Air Lock 77, after the unused Cacophony at 76, where PKHeX has it at 76. */
  numbers: z.record(z.string().regex(/^\d+$/), z.string().min(1)),
}).strict();
export type AbilityMap = z.infer<typeof AbilityMapSchema>;

export const ItemMapSchema = z.object({
  /** The game's item numbers to pkdex's item ids, for every number a held item slot holds. */
  games: z.object({
    gold: z.record(z.string().regex(/^\d+$/), z.string().min(1)),
    crystal: z.record(z.string().regex(/^\d+$/), z.string().min(1)),
    emerald: z.record(z.string().regex(/^\d+$/), z.string().min(1)),
    firered: z.record(z.string().regex(/^\d+$/), z.string().min(1)),
  }).strict(),
  /** Numbers that a held slot holds and that have no pkdex item, so the slot gives no row. */
  unmapped: z.array(z.object({ game: z.enum(['gold', 'crystal', 'emerald', 'firered']), number: z.number().int().positive(), reason: z.string().min(1) }).strict()),
}).strict();
export type ItemMap = z.infer<typeof ItemMapSchema>;

export interface HeldRow {
  item: string;
  game: HeldGame;
  rarity: number;
}

/** The game's type codes. Generation 1 and 2 use their own, with Fire at 20; Generation 3 puts `???` at 9. */
const OLD_TYPES: Readonly<Record<number, string>> = { 0: 'normal', 1: 'fighting', 2: 'flying', 3: 'poison', 4: 'ground', 5: 'rock', 7: 'bug', 8: 'ghost', 9: 'steel', 20: 'fire', 21: 'water', 22: 'grass', 23: 'electric', 24: 'psychic', 25: 'ice', 26: 'dragon', 27: 'dark' };
const GEN3_TYPES = ['normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel', 'unknown', 'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark'] as const;
/** The egg group codes the three generations share (1 to 15). */
const EGG_GROUPS: Readonly<Record<number, string>> = { 1: 'monster', 2: 'water-1', 3: 'bug', 4: 'flying', 5: 'field', 6: 'fairy', 7: 'grass', 8: 'human-like', 9: 'water-3', 10: 'mineral', 11: 'amorphous', 12: 'water-2', 13: 'ditto', 14: 'dragon', 15: 'undiscovered' };

/** One species row, read into pkdex's vocabulary. A field a table lacks is `undefined`. */
export interface PretForme {
  table: PretTableName;
  national: number;
  types: string[];
  /** Generation 1 holds one Special stat, which stands for both. */
  baseStats: Record<'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe', number>;
  catchRate: number;
  baseExperience: number;
  growthRate: string;
  genderRatio?: 'genderless' | { female: number };
  hatchCycles?: number;
  baseFriendship?: number;
  /** Sorted. */
  eggGroups?: string[];
  evYield?: Partial<Record<'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe', number>>;
  /** Ability ids: slot 0, and slot 1 where it is a different ability. `undefined` where the slot is empty. */
  abilities?: Record<'0' | '1', string | undefined>;
}

/** The chance of each wild held item, in percent, from the engine's two rolls (Generation 2). */
export function wildItemPercents(rule: { none: number; second: number }): { any: number; item1: number; item2: number } {
  const any = 100 - rule.none;
  const item2 = Math.round((any * rule.second) / 100);
  return { any, item1: any - item2, item2 };
}

/** The parsed extract with the committed maps. */
export class Pret {
  private readonly nationals = new Map<string, number>();
  private readonly formeOf = new Map<number, string>();

  constructor(readonly data: PretData, readonly formeMap: FormeMap, readonly items: ItemMap, readonly abilityMap: AbilityMap) {
    for (const { forme, national } of formeMap.entries) { this.nationals.set(forme, national); this.formeOf.set(national, forme); }
  }

  /** The national number of a forme the map reads, or `undefined`. */
  national(forme: string): number | undefined {
    return this.nationals.get(forme);
  }

  /** The default forme of a national number. */
  forme(national: number): string | undefined {
    return this.formeOf.get(national);
  }

  isUnread(table: PretTableName, national: number): boolean {
    return this.formeMap.unread.some(u => u.tables.includes(table) && national >= u.from && national <= u.to);
  }

  /** The forme's row in a table, or `undefined` when the forme is not mapped, is past the table's last species, or its row is unread. */
  read(table: PretTableName, forme: string): PretForme | undefined {
    const national = this.nationals.get(forme);
    if (national === undefined || national > PRET_COUNTS[table] || this.isUnread(table, national)) return undefined;
    return this.decode(table, national, this.data.tables[table].rows[national]!);
  }

  /** The row of the species `forme` belongs to, read by the group the table serves. */
  readGroup(group: string, forme: string): PretForme | undefined {
    const table = PRET_TABLES.find(name => PRET_GROUP[name].group === group);
    return table ? this.read(table, forme) : undefined;
  }

  /** The base friendship of Generation 2's groups: the engine's constant for every species, which the base data has no byte for. */
  baseFriendship(group: string): number | undefined {
    if (group === PRET_GROUP.gold.group) return this.data.baseHappiness.gold;
    if (group === PRET_GROUP.crystal.group) return this.data.baseHappiness.crystal;
    return undefined;
  }

  /** The wild held items of a forme in a game: Item 1 and Item 2 of its base data with the engine's chances. A number with no pkdex item gives no row. */
  heldItems(forme: string, game: HeldGame): HeldRow[] {
    const national = this.nationals.get(forme);
    const table = TABLE_OF_GAME[game];
    if (national === undefined || national > PRET_COUNTS[table] || this.isUnread(table, national)) return [];
    const row = this.data.tables[table].rows[national]!;
    const f = this.fieldsOf(table, row);
    const [first, second] = [f.item1!, f.item2!];
    const itemGame = ITEM_GAME[table];
    const idOf = (n: number): string | undefined => (n === 0 ? undefined : this.items.games[itemGame][String(n)]);
    const ids = [idOf(first), idOf(second)];
    const out: HeldRow[] = [];
    if (table === 'gold' || table === 'crystal') {
      const rule = wildItemPercents(this.data.wildItemRule[table]);
      if (first !== 0 && first === second) { if (ids[0]) out.push({ item: ids[0], game, rarity: rule.any }); return out; }
      if (ids[0]) out.push({ item: ids[0], game, rarity: rule.item1 });
      if (ids[1]) out.push({ item: ids[1], game, rarity: rule.item2 });
    } else {
      // Generation 3: the common item 50%, the rare item 5%, and one item in both slots is always held.
      if (first !== 0 && first === second) { if (ids[0]) out.push({ item: ids[0], game, rarity: 100 }); return out; }
      if (ids[0]) out.push({ item: ids[0], game, rarity: 50 });
      if (ids[1]) out.push({ item: ids[1], game, rarity: 5 });
    }
    return out;
  }

  private fieldsOf(table: PretTableName, row: readonly number[]): Record<string, number | undefined> {
    return Object.fromEntries(this.data.tables[table].fields.map((name, i) => [name, row[i]]));
  }

  private decode(table: PretTableName, national: number, row: readonly number[]): PretForme {
    const f = this.fieldsOf(table, row);
    const where = `${table} ${national}`;
    const old = table === 'rb' || table === 'gold' || table === 'crystal';
    const typeOf = (code: number | undefined, label: string): string => {
      const id = old ? OLD_TYPES[code!] : GEN3_TYPES[code!];
      if (id === undefined) throw new Error(`pret ${where}: ${label} code ${code} is not one the table of codes lists`);
      return id;
    };
    const [t1, t2] = [typeOf(f.type1, 'type1'), typeOf(f.type2, 'type2')];
    const special = table === 'rb';
    const out: PretForme = {
      table,
      national,
      types: t1 === t2 ? [t1] : [t1, t2],
      baseStats: { hp: f.hp!, atk: f.atk!, def: f.def!, spa: special ? f.spc! : f.spa!, spd: special ? f.spc! : f.spd!, spe: f.spe! },
      catchRate: f.catchRate!,
      baseExperience: f.baseExp!,
      growthRate: GROWTH_IDS[f.growth!]!,
    };
    if (f.gender !== undefined) {
      const eighths = GENDER_EIGHTHS[f.gender];
      if (f.gender !== 255 && eighths === undefined) throw new Error(`pret ${where}: gender byte ${f.gender} is not one of the games' ratios`);
      out.genderRatio = f.gender === 255 ? 'genderless' : { female: eighths! };
    }
    if (f.hatchCycles !== undefined) out.hatchCycles = f.hatchCycles;
    if (f.friendship !== undefined) out.baseFriendship = f.friendship;
    if (f.egg1 !== undefined) {
      const ids = [f.egg1, f.egg2!].map(code => EGG_GROUPS[code] ?? (() => { throw new Error(`pret ${where}: egg group code ${code} is not one the table of codes lists`); })());
      out.eggGroups = [...new Set(ids)].sort();
    }
    if (f.ev !== undefined) {
      // Packed from the low bit: HP, Attack, Defense, Speed, Special Attack, Special Defense.
      const order = ['hp', 'atk', 'def', 'spe', 'spa', 'spd'] as const;
      out.evYield = Object.fromEntries(order.flatMap((stat, i) => (((f.ev! >> (2 * i)) & 3) > 0 ? [[stat, (f.ev! >> (2 * i)) & 3] as const] : [])));
    }
    if (f.ability1 !== undefined) {
      const id = (n: number) => {
        if (n === 0) return undefined;
        const found = this.abilityMap.numbers[String(n)];
        if (found === undefined) throw new Error(`pret ${where}: ability number ${n} has no id in tables/pret-abilities.json`);
        return found;
      };
      const [a, b] = [id(f.ability1), id(f.ability2!)];
      out.abilities = { '0': a, '1': b !== undefined && b !== a ? b : undefined };
    }
    return out;
  }
}

export interface PretCheckInput {
  pret: Pret;
  pkhex: Pkhex;
  /** Every shipped forme: id, species id and kind. */
  formes: Readonly<Record<string, { id: string; species: string; kind?: string }>>;
  species: Readonly<Record<string, { id: string; num: number }>>;
  /** Item ids pkdex has. */
  itemIds: ReadonlySet<string>;
  /** PokeAPI's wild held item rows on each forme, for the Generation 3 games. */
  held: Readonly<Record<string, { heldItems?: readonly { item: string; game: string; rarity: number }[] }>>;
}

export interface PretCheckResult {
  findings: Finding[];
  /** The values of each table against PKHeX's and PokeAPI's, for the conflict gate. */
  comparisons: Comparison[];
  /** Numbers for the build report: how many values were compared and how many agree. */
  compared: Record<string, { checked: number; agreed: number }>;
}

/**
 * `pret:forme-map` and `pret:item-map`, then every value the tables share with PKHeX against it, and Generation 3's wild held items against PokeAPI's.
 * ADR 0005 ranks the two raw tables equally, so a disagreement is an error until `exceptions/history-conflicts.json` records it.
 */
export function checkPret({ pret, pkhex, formes, species, itemIds, held }: PretCheckInput): PretCheckResult {
  const findings: Finding[] = [];
  const comparisons: Comparison[] = [];
  const compared: Record<string, { checked: number; agreed: number }> = {};
  const err = (check: 'pret:forme-map' | 'pret:item-map', message: string) => findings.push({ severity: 'error', check, message });

  const seen = new Set<number>();
  for (const { forme, national } of pret.formeMap.entries) {
    const record = formes[forme];
    if (!record) { err('pret:forme-map', `${forme} is mapped but is no forme`); continue; }
    if (record.kind !== undefined && record.kind !== 'default') err('pret:forme-map', `${forme} is mapped but is not a default forme`);
    if (species[record.species]?.num !== national) err('pret:forme-map', `${forme} maps to national number ${national}, but its species has number ${species[record.species]?.num}`);
    if (seen.has(national)) err('pret:forme-map', `national number ${national} is read by two formes`);
    seen.add(national);
    const at = pkhex.map.entries.find(e => e.forme === forme);
    if (!at || at.national !== national || at.form !== 0) err('pret:forme-map', `${forme} maps to ${national}, but the PKHeX map has it at ${at ? `${at.national}:${at.form}` : 'no row'}`);
  }
  for (let n = 1; n <= 386; n++) if (!seen.has(n)) err('pret:forme-map', `national number ${n} has no forme`);
  for (const { from, to, tables } of pret.formeMap.unread) {
    for (const table of tables) if (to > PRET_COUNTS[table]) err('pret:forme-map', `unread rows ${from} to ${to} of ${table} are past the table's last species`);
  }

  const unmapped = new Set(pret.items.unmapped.map(u => `${u.game}:${u.number}`));
  for (const [table, itemGame] of Object.entries(ITEM_GAME) as [PretTableName, keyof ItemMap['games']][]) {
    const t: PretTable = pret.data.tables[table];
    const at = (name: string) => t.fields.indexOf(name);
    const numbers = new Set<number>();
    for (let n = 1; n <= PRET_COUNTS[table]; n++) for (const slot of ['item1', 'item2']) { const v = t.rows[n]![at(slot)]!; if (v !== 0) numbers.add(v); }
    for (const number of [...numbers].sort((a, b) => a - b)) {
      const id = pret.items.games[itemGame][String(number)];
      if (id === undefined && !unmapped.has(`${itemGame}:${number}`)) err('pret:item-map', `${itemGame} item number ${number} is held by a species and has neither an id nor an unmapped entry`);
      else if (id !== undefined && unmapped.has(`${itemGame}:${number}`)) err('pret:item-map', `${itemGame} item number ${number} is both mapped and listed unmapped`);
      else if (id !== undefined && !itemIds.has(id)) err('pret:item-map', `${itemGame} item number ${number} maps to ${id}, which is no pkdex item`);
    }
    for (const key of Object.keys(pret.items.games[itemGame])) if (!numbers.has(Number(key))) err('pret:item-map', `${itemGame} item number ${key} is mapped but no species holds it`);
  }

  const tally = (label: string, ok: boolean) => {
    const c = (compared[label] ??= { checked: 0, agreed: 0 });
    c.checked++;
    if (ok) c.agreed++;
  };
  const push = (kind: 'forme' | 'species', id: string, fieldPath: string, group: string, a: unknown, b: unknown, label: string) => {
    tally(label, isDeepStrictEqual(a, b));
    if (!isDeepStrictEqual(a, b)) comparisons.push({ kind, id, fieldPath, versionGroup: group, a: { source: PRET_NAME, value: a }, b: { source: 'pkhex', value: b } });
  };
  for (const table of PRET_TABLES) {
    const { group } = PRET_GROUP[table];
    for (const { forme } of pret.formeMap.entries) {
      const p = pret.read(table, forme);
      if (!p) continue;
      const k = pkhex.forme(forme, group);
      if (!k) { tally(`${table}:rows without a PKHeX row`, false); continue; }
      const label = (field: string) => `${table}:${field}`;
      if (k.types) push('forme', forme, 'types', group, p.types, k.types, label('types'));
      if (k.baseStats) for (const stat of ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const) push('forme', forme, `baseStats.${stat}`, group, p.baseStats[stat], k.baseStats[stat], label('baseStats'));
      const speciesField = (field: 'catchRate' | 'growthRate' | 'genderRatio' | 'hatchCycles' | 'baseFriendship') => {
        if (p[field] !== undefined && k[field] !== undefined) push('species', formes[forme]!.species, field, group, p[field], k[field], label(field));
      };
      for (const field of ['catchRate', 'growthRate', 'genderRatio', 'hatchCycles', 'baseFriendship'] as const) speciesField(field);
      if (p.baseExperience !== undefined && k.baseExperience !== undefined) push('forme', forme, 'baseExperience', group, p.baseExperience, k.baseExperience, label('baseExperience'));
      if (p.eggGroups && k.eggGroups) push('species', formes[forme]!.species, 'eggGroups', group, p.eggGroups, [...new Set(k.eggGroups)].sort(), label('eggGroups'));
      if (p.evYield && k.evYield) for (const stat of ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const) push('forme', forme, `evYield.${stat}`, group, p.evYield[stat] ?? 0, k.evYield[stat] ?? 0, label('evYield'));
      const slots = pkhexAbilitySlots(k, pkhex.abilities);
      if (p.abilities && slots) {
        for (const slot of ['0', '1'] as const) push('forme', forme, `abilities.${slot}`, group, p.abilities[slot], slots[slot], label('abilities'));
      }
    }
  }

  // Generation 3's wild held items against PokeAPI's rows for the same game. Gold, Silver and Crystal have none to compare.
  const GEN3: readonly { game: HeldGame; group: string }[] = [{ game: 'emerald', group: 'emerald' }, { game: 'firered', group: 'firered-leafgreen' }, { game: 'leafgreen', group: 'firered-leafgreen' }];
  for (const { forme } of pret.formeMap.entries) {
    for (const { game, group } of GEN3) {
      const mine = pret.heldItems(forme, game).map(r => ({ item: r.item, rarity: r.rarity })).sort((a, b) => (a.item < b.item ? -1 : 1));
      const theirs = (held[forme]?.heldItems ?? []).filter(h => h.game === game).map(h => ({ item: h.item, rarity: h.rarity })).sort((a, b) => (a.item < b.item ? -1 : 1));
      const ok = isDeepStrictEqual(mine, theirs);
      tally(`held items in ${game}`, ok);
      if (!ok) comparisons.push({ kind: 'forme', id: forme, fieldPath: `heldItems.${game}`, versionGroup: group, a: { source: PRET_NAME, value: mine }, b: { source: 'pokeapi', value: theirs } });
    }
  }
  return { findings, comparisons, compared };
}
