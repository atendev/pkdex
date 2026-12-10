import { isDeepStrictEqual } from 'node:util';
import { z } from 'zod';
import type { Finding } from '../pipeline/report';
import { squash, type AlmarsData, type AlmarsGame, type AlmarsGameData, type AlmarsSpecies } from './almarsSource';
import type { XdCode } from './xdCode';

/** The name this source goes by in comparisons and conflict entries. */
export const ALMARS_NAME = 'almars';

/** The version groups the lists describe. They are the games' names too. */
export const ALMARS_GROUPS: readonly AlmarsGame[] = ['colosseum', 'xd'];

/** Colosseum's Shadow Pokémon rows and XD's, as pages of the lists count them. A list of another length is a new page layout. */
export const SHADOW_POKEMON_ROWS: Readonly<Record<AlmarsGame, number>> = { colosseum: 48, xd: 83 };

/** The committed name map: join keys the lists spell differently from pkdex, and the keys with no pkdex record. */
const MapSchema = z.object({
  /** A move's join key to its pkdex id, for the names the lists spell differently from pkdex. */
  moves: z.record(z.string().regex(/^[a-z0-9]+$/), z.object({ id: z.string().min(1), reason: z.string().min(1) }).strict()),
  /** An item's join key to its pkdex id. */
  items: z.record(z.string().regex(/^[a-z0-9]+$/), z.object({ id: z.string().min(1), reason: z.string().min(1) }).strict()),
  /** Item keys with no pkdex record, with the reason. They are listed so the check can tell a new name from a known gap. */
  unmapped: z.record(z.string().regex(/^[a-z0-9]+$/), z.string().min(1)),
}).strict();
export const AlmarsNamesSchema = MapSchema;
export type AlmarsNames = z.infer<typeof MapSchema>;

export interface AlmarsIds {
  moves: Iterable<string>;
  items: Iterable<string>;
  formes: Iterable<string>;
}

/** What the lists give for one item in one game. `null` means the list names the item and gives no price: the game does not sell it. */
export type AlmarsBuy = number | null;

const byKey = (ids: Iterable<string>): Map<string, string> => new Map([...ids].map(id => [squash(id), id] as const));

/** The parsed lists with the committed name map. */
export class Almars {
  private readonly moveByKey: Map<string, string>;
  private readonly itemByKey: Map<string, string>;
  private readonly formeByKey: Map<string, string>;
  private readonly prices = new Map<string, Map<string, AlmarsBuy>>();

  constructor(readonly data: AlmarsData, readonly names: AlmarsNames, ids: AlmarsIds) {
    this.moveByKey = byKey(ids.moves);
    this.itemByKey = byKey(ids.items);
    this.formeByKey = byKey(ids.formes);
    for (const game of ALMARS_GROUPS) {
      const table = new Map<string, AlmarsBuy>();
      for (const item of data[game].items) {
        const id = this.itemId(item.key);
        if (id !== undefined) table.set(id, item.price < 0 ? null : item.price);
      }
      for (const tm of data[game].tms) {
        const id = `tm${String(tm.tm).padStart(2, '0')}`;
        if (this.itemByKey.has(id)) table.set(id, tm.price < 0 ? null : tm.price);
      }
      this.prices.set(game, table);
    }
  }

  moveId(key: string): string | undefined {
    return this.names.moves[key]?.id ?? this.moveByKey.get(key);
  }

  itemId(key: string): string | undefined {
    return this.names.items[key]?.id ?? this.itemByKey.get(key);
  }

  formeId(key: string): string | undefined {
    return this.formeByKey.get(key);
  }

  game(game: AlmarsGame): AlmarsGameData {
    return this.data[game];
  }

  /** The species entry at a national number, for Colosseum, whose list holds every species. */
  colosseumSpecies(dex: number): AlmarsSpecies | undefined {
    return this.data.colosseum.species.find(s => s.dex === dex);
  }

  /** The buy price of an item in a game the lists describe: a number, `null` where the list gives none, `undefined` where it does not name the item. */
  buyPrice(itemId: string, group: string): AlmarsBuy | undefined {
    return this.prices.get(group)?.get(itemId);
  }

  /** The held items of the game's Shadow Pokémon of a forme, as item keys with the game's rarity (a Shadow Pokémon always holds its item). */
  heldItems(formeId: string, game: AlmarsGame): { item: string; rarity: number }[] {
    const key = squash(formeId);
    return this.data[game].shadowPokemon.filter(p => p.species === key && p.heldItem !== null).map(p => ({ item: p.heldItem!, rarity: 100 }));
  }
}

type Fields = Readonly<Record<string, unknown>>;

export interface AlmarsCheckInput {
  almars: Almars;
  xd: XdCode;
  /** Every shipped record, after history: the effective value of a group is its overlay's value, else the record's. */
  moves: Readonly<Record<string, { id: string; power?: unknown; accuracy?: unknown; pp?: unknown; history?: Record<string, Fields> }>>;
  /** Ids of every pkdex item, move and default forme. */
  itemIds: ReadonlySet<string>;
  formeIds: ReadonlySet<string>;
  /** Whether a comparison between two values is allowed by an entry of `exceptions/history-conflicts.json`. */
  allows(key: string): boolean;
}

const isMarker = (value: unknown): boolean => typeof value === 'object' && value !== null && 'missing' in value;

/** The value a group shows for a field of a move: the group's overlay when it has the field, else the record's own. */
const effective = (record: AlmarsCheckInput['moves'][string], group: string, field: 'power' | 'accuracy' | 'pp'): unknown => {
  const overlay = record.history?.[group];
  return overlay && field in overlay ? overlay[field] : record[field];
};

/** pkdex writes no power for a move with none and `always` for one that never misses. The lists write 0 for both. */
const asList = (value: unknown): number | undefined =>
  isMarker(value) ? undefined : value === null || value === 'always' || value === undefined ? 0 : typeof value === 'number' ? value : undefined;

export interface AlmarsChecked {
  findings: Finding[];
  /** What each game's lists give that the shipped values do not, and which are excused. Counted in the report. */
  disagreements: { group: string; kind: string; id: string; field: string; almars: unknown; shipped: unknown; excused: boolean }[];
}

/**
 * `almars:names`: every move, item and Shadow Pokémon species the lists name resolves to a pkdex id, or is a listed gap, and the lists have the length their
 * pages had when the check was written.
 * `almars:shadow-moves`: Almar's Shadow move rows agree with Pokemon-XD-Code's table for XD. A list that disagrees with the game's table is no longer read.
 * `almars:conflict`: where a list's value for a game differs from the value pkdex ships for it, a warning unless `exceptions/history-conflicts.json` records it. Almar's is
 * community compiled, so the shipped value wins and the lists never override one.
 */
export function checkAlmars({ almars, xd, moves, itemIds, formeIds, allows }: AlmarsCheckInput): AlmarsChecked {
  const findings: Finding[] = [];
  const disagreements: AlmarsChecked['disagreements'] = [];
  const error = (check: string, message: string) => findings.push({ severity: 'error', check, message });
  const warn = (check: string, message: string) => findings.push({ severity: 'warn', check, message });

  for (const [key, entry] of Object.entries(almars.names.moves)) if (!moves[entry.id]) error('almars:names', `the move name ${key} maps to ${entry.id}, which is no move`);
  for (const [key, entry] of Object.entries(almars.names.items)) if (!itemIds.has(entry.id)) error('almars:names', `the item name ${key} maps to ${entry.id}, which is no item`);

  for (const game of ALMARS_GROUPS) {
    const data = almars.game(game);
    const at = (what: string) => `${game} ${what}`;
    for (const move of [...data.moves, ...data.shadowMoves]) {
      const id = almars.moveId(move.key);
      if (id === undefined || !moves[id]) error('almars:names', `${at('move')} "${move.key}" has no pkdex move, and no entry in tables/almars-names.json`);
    }
    for (const item of data.items) {
      if (almars.itemId(item.key) === undefined && almars.names.unmapped[item.key] === undefined) error('almars:names', `${at('item')} "${item.key}" has no pkdex item and is not listed as a gap in tables/almars-names.json`);
    }
    for (const tm of data.tms) {
      const id = almars.moveId(tm.move);
      if (id === undefined || !moves[id]) error('almars:names', `${at('TM')}${String(tm.tm).padStart(2, '0')} names "${tm.move}", which has no pkdex move`);
      if (!itemIds.has(`tm${String(tm.tm).padStart(2, '0')}`)) error('almars:names', `${at('TM')}${tm.tm} has no pkdex item tm${String(tm.tm).padStart(2, '0')}`);
    }
    for (const pokemon of data.shadowPokemon) {
      if (almars.formeId(pokemon.species) === undefined || !formeIds.has(almars.formeId(pokemon.species)!)) error('almars:names', `${at('Shadow Pokémon')} "${pokemon.species}" has no pkdex forme`);
      if (pokemon.heldItem !== null && almars.itemId(pokemon.heldItem) === undefined) error('almars:names', `${at('Shadow Pokémon')} ${pokemon.species} holds "${pokemon.heldItem}", which has no pkdex item`);
      for (const key of [...pokemon.moves, ...pokemon.purified]) if (almars.moveId(key) === undefined) error('almars:names', `${at('Shadow Pokémon')} ${pokemon.species} knows "${key}", which has no pkdex move`);
    }
    if (data.shadowPokemon.length !== SHADOW_POKEMON_ROWS[game]) error('almars:names', `${game} lists ${data.shadowPokemon.length} Shadow Pokémon, not ${SHADOW_POKEMON_ROWS[game]}`);
  }
  if (new Set(almars.game('colosseum').species.map(s => s.dex)).size !== 386) error('almars:names', 'the Colosseum species list does not hold the 386 national numbers once each');

  // XD's Shadow moves: the lists and the game's table must agree, or the lists are not reading the same game.
  for (const move of almars.game('xd').shadowMoves) {
    const id = almars.moveId(move.key);
    const row = id === undefined ? undefined : xd.move(id);
    if (!row) continue;
    const table = { power: row.power ?? 0, accuracy: row.accuracy === 'always' ? 0 : row.accuracy, pp: row.pp };
    const list = { power: move.power, accuracy: move.accuracy, pp: move.pp };
    if (!isDeepStrictEqual(table, list)) error('almars:shadow-moves', `XD Shadow move ${id}: the table has ${JSON.stringify(table)} and Almar's list has ${JSON.stringify(list)}`);
  }

  // Each game's values against what ships. The lists lose: a difference is a warning, and a recorded one is not.
  for (const game of ALMARS_GROUPS) {
    const data = almars.game(game);
    for (const move of [...data.moves, ...data.shadowMoves]) {
      const id = almars.moveId(move.key);
      const record = id === undefined ? undefined : moves[id];
      if (!id || !record) continue;
      for (const field of ['power', 'accuracy', 'pp'] as const) {
        const shipped = asList(effective(record, game, field));
        if (shipped === undefined || shipped === move[field]) continue;
        const excused = allows(`move:${id}:${field}:${game}`);
        disagreements.push({ group: game, kind: 'move', id, field, almars: move[field], shipped: effective(record, game, field), excused });
        if (!excused) warn('almars:conflict', `move:${id}:${field}:${game}: Almar's lists ${move[field]}, pkdex ships ${JSON.stringify(effective(record, game, field))}. Not overridden: record it in exceptions/history-conflicts.json`);
      }
    }
  }
  return { findings, disagreements };
}
