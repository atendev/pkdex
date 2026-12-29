import { z } from 'zod';
import type { Finding } from '../pipeline/report';
import { PKHEX_GAMES, type PkhexData, type PkhexField, type PkhexGame, type PkhexTable } from './pkhexSource';
import type { Rosters } from './entityGate';

/** The name this source goes by in comparisons and conflict entries. */
export const PKHEX_NAME = 'pkhex';

const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;
export type StatKey = (typeof STATS)[number];
export type StatTable = Record<StatKey, number>;

/** The version groups each table serves. FireRed and LeafGreen have two tables that differ in Deoxys only, so the FireRed table stands for the group. */
export const GAME_GROUPS: Readonly<Record<PkhexGame, readonly string[]>> = {
  rb: ['red-blue'], y: ['yellow'], gs: ['gold-silver'], c: ['crystal'],
  rs: ['ruby-sapphire'], e: ['emerald'], fr: ['firered-leafgreen'], lg: [],
  dp: ['diamond-pearl'], pt: ['platinum'], hgss: ['heartgold-soulsilver'],
  bw: ['black-white'], b2w2: ['black-2-white-2'], xy: ['x-y'], ao: ['omega-ruby-alpha-sapphire'],
  sm: ['sun-moon'], uu: ['ultra-sun-ultra-moon'], gg: ['lets-go-pikachu-lets-go-eevee'],
  swsh: ['sword-shield', 'the-isle-of-armor', 'the-crown-tundra'], bdsp: ['brilliant-diamond-shining-pearl'], la: ['legends-arceus'],
  sv: ['scarlet-violet', 'the-teal-mask', 'the-indigo-disk'],
};

const GAME_OF_GROUP = new Map<string, PkhexGame>(PKHEX_GAMES.flatMap(game => GAME_GROUPS[game].map(group => [group, game] as const)));

/** The game a version group's values come from, or `undefined` for a group with no table. */
export const gameOfGroup = (group: string): PkhexGame | undefined => GAME_OF_GROUP.get(group);

/** The groups with a table. */
export const PKHEX_GROUPS: readonly string[] = [...GAME_OF_GROUP.keys()];

/** Type codes of the Generation 1 and 2 tables. Later tables number the types 0 Normal to 17 Fairy. */
const OLD_TYPE_IDS: Readonly<Record<number, string>> = {
  0: 'normal', 1: 'fighting', 2: 'flying', 3: 'poison', 4: 'ground', 5: 'rock', 7: 'bug', 8: 'ghost', 9: 'steel',
  20: 'fire', 21: 'water', 22: 'grass', 23: 'electric', 24: 'psychic', 25: 'ice', 26: 'dragon', 27: 'dark',
};
const TYPE_IDS = ['normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel', 'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark', 'fairy'] as const;

/** The game's egg group codes (1 to 15). Names are pkdex's ids. */
const EGG_GROUP_IDS: Readonly<Record<number, string>> = {
  1: 'monster', 2: 'water-1', 3: 'bug', 4: 'flying', 5: 'field', 6: 'fairy', 7: 'grass', 8: 'human-like', 9: 'water-3',
  10: 'mineral', 11: 'amorphous', 12: 'water-2', 13: 'ditto', 14: 'dragon', 15: 'undiscovered',
};

/** Growth codes. pkdex names the curves as PokeAPI does. */
export const GROWTH_IDS = ['medium', 'slow-then-very-fast', 'fast-then-very-slow', 'medium-slow', 'fast', 'slow'] as const;

/** The gender byte is the chance of a female out of 254; the games use these eight values. */
export const GENDER_EIGHTHS: Readonly<Record<number, number>> = { 0: 0, 31: 1, 63: 2, 127: 4, 191: 6, 225: 7, 254: 8 };

export const UNREAD_FIELDS = ['types', 'baseStats', 'abilities', 'evYield', 'eggGroups', 'species', 'catchRate', 'genderRatio'] as const;
export type UnreadField = (typeof UNREAD_FIELDS)[number];

export const FormeMapSchema = z.object({
  entries: z.array(z.object({ forme: z.string().min(1), national: z.number().int().positive(), form: z.number().int().min(0) }).strict()),
  /** Formes of a table's roster that the table has no row of their own for. */
  unmapped: z.array(z.object({ forme: z.string().min(1), reason: z.string().min(1) }).strict()),
  /** Rows whose values are not the forme's own, so they are not read. */
  unread: z.array(z.object({
    forme: z.string().min(1),
    games: z.array(z.enum(PKHEX_GAMES)).min(1).optional(),
    fields: z.union([z.literal('all'), z.array(z.enum(UNREAD_FIELDS)).min(1)]),
    reason: z.string().min(1),
  }).strict()),
}).strict();
export type FormeMap = z.infer<typeof FormeMapSchema>;

export const AbilityMapSchema = z.object({
  /** The game's ability numbers to pkdex's ability ids. They are not PokeAPI's numbers from 299 on. */
  numbers: z.record(z.string().regex(/^\d+$/), z.string().min(1)),
}).strict();
export type AbilityMap = z.infer<typeof AbilityMapSchema>;

/** One forme's row of a game's table, read into pkdex's vocabulary. A field a table lacks is `undefined`. */
export interface PkhexForme {
  game: PkhexGame;
  national: number;
  form: number;
  /** Types in slot order, one when the two codes agree. Left out when the row is read for no types. */
  types?: string[];
  /** Generation 1 holds one Special stat, which stands for both. */
  baseStats?: StatTable;
  catchRate?: number;
  baseExperience?: number;
  /** Only the stats that yield. Absent in the Generation 1 and 2 tables, which have no yield field. */
  evYield?: Partial<StatTable>;
  /** `'genderless'`, or the female share in eighths. Absent before Generation 2. */
  genderRatio?: 'genderless' | { female: number };
  hatchCycles?: number;
  /** Absent before Generation 3: the Generation 2 table has no field for it. */
  baseFriendship?: number;
  growthRate?: string;
  /** Egg group ids, one when the two agree. Absent in Generation 1. */
  eggGroups?: string[];
  /** Ability numbers in slot order: slot 0, slot 1, hidden. Absent before Generation 3. */
  abilityNumbers?: readonly [number, number, number];
  /** Metres. Absent before Generation 5. */
  height?: number;
  /** Kilograms. Absent before Generation 5. */
  weight?: number;
}

type Fields = Readonly<Record<PkhexField, number | undefined>>;

const idOf = (value: number | undefined, table: Readonly<Record<number, string>>, where: string): string => {
  const id = value === undefined ? undefined : table[value];
  if (id === undefined) throw new Error(`PKHeX ${where}: code ${value} is not one the table of codes lists`);
  return id;
};

/** The parsed tables with the committed forme map. */
export class Pkhex {
  private readonly byForme = new Map<string, { national: number; form: number }>();
  private readonly unreadByForme = new Map<string, FormeMap['unread']>();
  private readonly cache = new Map<string, PkhexForme | undefined>();
  private readonly index = new Map<PkhexGame, Map<string, number>>();
  private readonly zaIndex: Map<string, number>;

  constructor(readonly data: PkhexData, readonly map: FormeMap, readonly abilities: AbilityMap) {
    for (const { forme, national, form } of map.entries) this.byForme.set(forme, { national, form });
    for (const entry of map.unread) this.unreadByForme.set(entry.forme, [...(this.unreadByForme.get(entry.forme) ?? []), entry]);
    for (const game of PKHEX_GAMES) this.index.set(game, rowIndex(data.games[game]));
    this.zaIndex = rowIndex(data.za);
  }

  /** The base PP of a Legends: Arceus move by move number, or `undefined` for a move the table does not number or gives no PP (0). */
  arceusPp(moveNum: number): number | undefined {
    const pp = this.data.arceusMovePp[moveNum];
    return pp === undefined || pp === 0 ? undefined : pp;
  }

  /** The Legends: Z-A base experience at a national number and form, or `undefined` when `personal_za` has no row. */
  zaBaseExperience(national: number, form: number): number | undefined {
    const at = this.zaIndex.get(`${national}:${form}`);
    return at === undefined ? undefined : this.data.za.rows[at]![this.data.za.fields.indexOf('baseExp')];
  }

  /** The alpha move of each national number and form that Legends: Z-A has and that holds one. */
  zaAlphaMoves(): { national: number; form: number; move: number }[] {
    const [present, alpha] = [this.data.za.fields.indexOf('present'), this.data.za.fields.indexOf('alphaMove')];
    return [...this.zaIndex].flatMap(([key, at]) => {
      const row = this.data.za.rows[at]!;
      if (!row[present] || !row[alpha]) return [];
      const [national, form] = key.split(':').map(Number);
      return [{ national: national!, form: form!, move: row[alpha]! }];
    });
  }

  /** The table of a game. */
  table(game: PkhexGame): PkhexTable {
    return this.data.games[game];
  }

  /** The row at a national number and form of a game's table, or `undefined` when the table has none. */
  row(game: PkhexGame, national: number, form: number): number[] | undefined {
    const at = this.index.get(game)!.get(`${national}:${form}`);
    return at === undefined ? undefined : this.data.games[game].rows[at];
  }

  /** Whether the forme's rows are left out of a field in a game, by the `unread` list. */
  isUnread(forme: string, game: PkhexGame, field: UnreadField): boolean {
    return (this.unreadByForme.get(forme) ?? []).some(entry => (entry.games === undefined || entry.games.includes(game)) && (entry.fields === 'all' || entry.fields.includes(field)));
  }

  /** The forme's row in the group's table, or `undefined` when the map has no entry, the group has no table, or the table has no such row. */
  forme(id: string, group: string): PkhexForme | undefined {
    const game = gameOfGroup(group);
    if (!game) return undefined;
    const key = `${game}:${id}`;
    if (this.cache.has(key)) return this.cache.get(key);
    const at = this.byForme.get(id);
    const row = at && this.row(game, at.national, at.form);
    const read = row ? this.read(game, at!.national, at!.form, row, id) : undefined;
    this.cache.set(key, read);
    return read;
  }

  /** The row that stands for a species in a group: the first of its formes, in order, that the group has and the table has a row for. */
  speciesRow(formeIds: readonly string[], group: string, placed: (id: string) => boolean): PkhexForme | undefined {
    for (const id of formeIds) {
      if (!placed(id)) continue;
      const row = this.forme(id, group);
      if (row) return row;
    }
    return undefined;
  }

  private read(game: PkhexGame, national: number, form: number, row: number[], id: string): PkhexForme {
    const table = this.data.games[game];
    const at = (name: PkhexField): number | undefined => {
      const i = table.fields.indexOf(name);
      return i < 0 ? undefined : row[i];
    };
    const where = `${game} ${national}:${form}`;
    const f: Fields = Object.fromEntries(table.fields.map((name, i) => [name, row[i]])) as Fields;
    const out: PkhexForme = { game, national, form };
    const old = game === 'rb' || game === 'y' || game === 'gs' || game === 'c';
    const typeIds = old ? OLD_TYPE_IDS : TYPE_IDS;
    const skip = (field: UnreadField) => this.isUnread(id, game, field);
    if (!skip('types')) {
      const [first, second] = [idOf(f.type1, typeIds, `${where} type1`), idOf(f.type2, typeIds, `${where} type2`)];
      out.types = second === first ? [first] : [first, second];
    }
    if (!skip('baseStats')) {
      const special = at('spd') === undefined;
      out.baseStats = { hp: f.hp!, atk: f.atk!, def: f.def!, spa: f.spa!, spd: special ? f.spa! : f.spd!, spe: f.spe! };
    }
    if (!skip('species')) {
      if (f.catchRate !== undefined && !skip('catchRate')) out.catchRate = f.catchRate;
      if (f.baseExp !== undefined) out.baseExperience = f.baseExp;
      if (f.growth !== undefined) out.growthRate = GROWTH_IDS[f.growth]!;
      if (f.hatchCycles !== undefined) out.hatchCycles = f.hatchCycles;
      if (f.friendship !== undefined) out.baseFriendship = f.friendship;
      if (f.gender !== undefined && !skip('genderRatio')) out.genderRatio = f.gender === 255 ? 'genderless' : { female: idOfGender(f.gender, where) };
      if (f.height !== undefined) out.height = f.height / 100;
      if (f.weight !== undefined) out.weight = f.weight / 10;
    }
    if (!skip('eggGroups') && f.egg1 !== undefined && f.egg2 !== undefined) {
      const first = idOf(f.egg1, EGG_GROUP_IDS, `${where} egg1`);
      const second = idOf(f.egg2, EGG_GROUP_IDS, `${where} egg2`);
      out.eggGroups = second === first ? [first] : [first, second];
    }
    if (!skip('evYield') && f.ev !== undefined) {
      const yields = [f.ev & 3, (f.ev >> 2) & 3, (f.ev >> 4) & 3, (f.ev >> 6) & 3, (f.ev >> 8) & 3, (f.ev >> 10) & 3];
      // The table orders the stats HP, Attack, Defense, Speed, Special Attack, Special Defense.
      const order: StatKey[] = ['hp', 'atk', 'def', 'spe', 'spa', 'spd'];
      out.evYield = Object.fromEntries(order.flatMap((stat, i) => (yields[i]! > 0 ? [[stat, yields[i]!] as const] : []))) as Partial<StatTable>;
    }
    if (!skip('abilities') && f.ability1 !== undefined) out.abilityNumbers = [f.ability1, f.ability2!, f.abilityH ?? 0];
    return out;
  }

  /** Whether any row of the game yields effort points. */
  hasEffortYield(game: PkhexGame): boolean {
    const table = this.data.games[game];
    const i = table.fields.indexOf('ev');
    return i >= 0 && table.rows.some(row => (row[i]! & 0xfff) !== 0);
  }
}

function idOfGender(byte: number, where: string): number {
  const eighths = GENDER_EIGHTHS[byte];
  if (eighths === undefined) throw new Error(`PKHeX ${where}: gender byte ${byte} is not one of the games' ratios`);
  return eighths;
}

/** National number and form index to the row that holds it. Form 0 is the species row; later forms follow the table's own pointer. */
function rowIndex(table: PkhexTable): Map<string, number> {
  const out = new Map<string, number>();
  const first = table.fields.indexOf('formIndex');
  const count = table.fields.indexOf('formCount');
  for (let n = 1; n <= table.species; n++) {
    out.set(`${n}:0`, n);
    if (first < 0 || count < 0) continue;
    const [start, forms] = [table.rows[n]![first]!, table.rows[n]![count]!];
    if (forms > 1 && start > 0) for (let k = 1; k < forms; k++) out.set(`${n}:${k}`, start + k - 1);
  }
  return out;
}

/**
 * The ability slots of a forme in pkdex's shape: slot 0, slot 1 when it differs from slot 0 and is set, and the hidden slot when it
 * differs from both and is set. `undefined` where the table has no abilities or a number has no id.
 */
export function abilitySlots(forme: PkhexForme, abilities: AbilityMap): Record<'0' | '1' | 'H', string | undefined> | undefined {
  if (!forme.abilityNumbers) return undefined;
  const [first, second, hidden] = forme.abilityNumbers;
  const id = (n: number) => (n === 0 ? undefined : abilities.numbers[String(n)]);
  const [a, b, h] = [id(first), id(second), id(hidden)];
  return { '0': a, '1': b !== undefined && b !== a ? b : undefined, H: h !== undefined && h !== a && h !== b ? h : undefined };
}

export interface PkhexCheckInput {
  pkhex: Pkhex;
  /** Every shipped forme: id and species id. */
  formes: Readonly<Record<string, { id: string; species: string }>>;
  species: Readonly<Record<string, { id: string; num: number }>>;
  /** Each version group's forme roster. */
  rosters: Rosters;
  /** Ability ids pkdex has. */
  abilityIds: ReadonlySet<string>;
}

/**
 * `pkhex:forme-map`: the map and the tables agree on every row, each roster forme of a game is mapped or listed, and every ability
 * number a read row holds has an id.
 */
export function checkPkhex({ pkhex, formes, species, rosters, abilityIds }: PkhexCheckInput): Finding[] {
  const out: Finding[] = [];
  const error = (message: string) => out.push({ severity: 'error', check: 'pkhex:forme-map', message });
  const mapped = new Set<string>();
  for (const { forme, national, form } of pkhex.map.entries) {
    if (mapped.has(forme)) error(`${forme} is mapped twice`);
    mapped.add(forme);
    const record = formes[forme];
    if (!record) { error(`${forme} is mapped but is no forme`); continue; }
    const num = species[record.species]?.num;
    if (num !== national) error(`${forme} maps to national number ${national}, but its species has number ${num}`);
    if (!PKHEX_GAMES.some(game => pkhex.row(game, national, form))) error(`${forme} maps to ${national}:${form}, which no table has a row for`);
  }
  const listed = new Set<string>();
  for (const { forme } of pkhex.map.unmapped) {
    if (!formes[forme]) error(`${forme} is listed unmapped but is no forme`);
    if (mapped.has(forme)) error(`${forme} is both mapped and listed unmapped`);
    listed.add(forme);
  }
  for (const { forme, games } of pkhex.map.unread) {
    if (!formes[forme]) error(`${forme} is listed unread but is no forme`);
    if (!mapped.has(forme)) error(`${forme} is listed unread but is not mapped`);
    for (const game of games ?? []) if (!pkhex.row(game, pkhex.map.entries.find(e => e.forme === forme)?.national ?? 0, 0)) error(`${forme} is listed unread in ${game}, which has no row for its species`);
  }
  const used = new Set<string>();
  for (const game of PKHEX_GAMES) {
    const table = pkhex.table(game);
    const roster = new Set(GAME_GROUPS[game === 'lg' ? 'fr' : game].flatMap(group => [...(rosters[group]?.formes?.present ?? []), ...(rosters[group]?.formes?.unknown ?? [])]));
    for (const id of [...roster].sort()) {
      const record = formes[id];
      const num = record ? species[record.species]?.num : undefined;
      if (num === undefined || num > table.species) continue;
      if (!mapped.has(id) && !listed.has(id)) { error(`${id} is on the ${game} roster and neither mapped nor listed unmapped`); continue; }
      const at = pkhex.map.entries.find(e => e.forme === id);
      // A forme the game has no row of its own for, such as a weather form, has no values there.
      if (at && pkhex.row(game, at.national, at.form)) used.add(`${game}:${id}`);
      else if (at && at.form === 0) error(`${id} is on the ${game} roster and maps to ${at.national}:0, which the table has no row for`);
    }
  }
  for (const id of mapped) {
    if (!PKHEX_GAMES.some(game => used.has(`${game}:${id}`))) error(`${id} is mapped but is on no table's roster`);
  }
  for (const key of [...used].sort()) {
    const [game, id] = key.split(':') as [PkhexGame, string];
    const group = GAME_GROUPS[game === 'lg' ? 'fr' : game][0]!;
    const row = pkhex.forme(id, group);
    if (!row?.abilityNumbers) continue;
    for (const number of row.abilityNumbers) {
      if (number === 0) continue;
      const ability = pkhex.abilities.numbers[String(number)];
      if (ability === undefined) error(`${id} in ${group} has ability number ${number}, which the ability table has no id for`);
      else if (!abilityIds.has(ability)) error(`${id} in ${group} has ability ${ability}, which is no pkdex ability`);
    }
  }
  const [fr, lg] = [pkhex.table('fr'), pkhex.table('lg')];
  fr.rows.forEach((row, i) => {
    if (i !== fr.species && JSON.stringify(row) !== JSON.stringify(lg.rows[i])) error(`the FireRed and LeafGreen tables differ at row ${i}, and only the Deoxys row is expected to`);
  });
  return out;
}
