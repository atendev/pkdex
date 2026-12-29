import { readFile } from 'node:fs/promises';
import { Dex, type Item as PkmnItem } from '@pkmn/dex';
import { z } from 'zod';
import { checkCrosswalk, loadCrosswalk, resolveRow, type Crosswalk } from '../ids/crosswalk.ts';
import { checkUniquePokeapiIds, sourceIds } from '../ids/sourceIds.ts';
import { toId } from '../ids/toId.ts';
import { availabilityOf } from './lib/availability.ts';
import { simulatorTagsOf } from './lib/simulatorTags.ts';
import { loadExceptions, type ExceptionSet } from '../pipeline/exceptions.ts';
import type { RawItemFling, RawItemSupplement } from '../pipeline/rawTypes.ts';
import { loadHistoryConflicts } from '../history/conflicts.ts';
import { marker } from '../history/markers.ts';
import { isMissing } from '../../src/missing.ts';
import { ITEM_CATEGORIES, ITEM_POCKETS, ItemSchema, type Item } from '../schema/item.ts';
import { isFlavorText } from '../pipeline/redactions';

const ROOT = new URL('../../', import.meta.url);

/** One row of `crosswalk/item-pkmn-only.json`: an @pkmn item with no PokeAPI row (spec 6.5). */
export interface PkmnOnlyItem {
  id: string;
  category: string;
  reason: string;
}

/** One row of `tables/drop-materials.json`: a Legends: Arceus drop material that neither PokeAPI nor @pkmn has an item for. */
export interface DropMaterial {
  id: string;
  name: string;
  category: string;
  introducedIn: number;
  level?: number;
  plushEffect?: Item['plushEffect'];
  hpRestored?: number;
  /** The Legends: Z-A group the item is in: the base game, with its DLC, or the DLC alone. */
  versionGroup?: 'legends-za' | 'mega-dimension';
}

export const DropMaterialsSchema = z.object({
  about: z.string().min(1),
  entries: z.array(z.object({
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    name: z.string().min(1),
    category: z.string().min(1),
    introducedIn: z.number().int().min(1),
    level: ItemSchema.shape.level,
    plushEffect: ItemSchema.shape.plushEffect,
    hpRestored: ItemSchema.shape.hpRestored,
    versionGroup: z.enum(['legends-za', 'mega-dimension']).optional(),
  }).strict().refine(e => e.introducedIn !== 9 || e.versionGroup !== undefined, 'a Generation 9 item names its Legends: Z-A group')),
}).strict();

export interface ItemInputs {
  rows: readonly RawItemSupplement[];
  /** PokeAPI fling powers. They fill the items `@pkmn` gives none for. */
  fling: readonly RawItemFling[];
  /** `history-conflicts`: an `item:<id>:fling.power:<vg>` entry lets PokeAPI's power replace `@pkmn`'s. */
  conflicts: ExceptionSet;
  pkmn: readonly PkmnItem[];
  crosswalk: Crosswalk;
  pkmnOnly: readonly PkmnOnlyItem[];
  /** Items no source lists, read from `tables/drop-materials.json` and `tables/added-items.json`. An id that a PokeAPI row or an @pkmn item now has is a build error. */
  materials: readonly DropMaterial[];
  redactions: ExceptionSet;
  absent: ExceptionSet;
}

export interface ItemBuild {
  items: Record<string, Item>;
  errors: string[];
}

/** The @pkmn item set of spec 6.5: Gen 9, no CAP entries, positive `num`, plus Berserk Gene, whose number is 0. */
export const pkmnItems = (): PkmnItem[] =>
  Dex.forGen(9).items.all().filter(i => i.isNonstandard !== 'CAP' && (i.num > 0 || i.id === 'berserkgene'));

const typeOf = (i: PkmnItem): string | undefined => {
  const t = i.onPlate ?? i.onMemory ?? i.onDrive ?? (i.zMove === true ? i.zMoveType : undefined);
  return t ? toId(t) : undefined;
};

const formeId = (name: string): string => toId(Dex.species.get(name).name);

/** The PokeAPI category-to-pocket mapping of the snapshot. It is never checked in. */
export const pocketsByCategory = (rows: readonly RawItemSupplement[]): Map<string, Set<string>> => {
  const map = new Map<string, Set<string>>();
  for (const r of rows) {
    const set = map.get(r.itemcategory.name) ?? new Set<string>();
    set.add(r.itemcategory.itempocket.name);
    map.set(r.itemcategory.name, set);
  }
  return map;
};

const minGen = (r: RawItemSupplement): number | undefined =>
  r.itemgameindices.length ? Math.min(...r.itemgameindices.map(g => g.generation_id)) : undefined;

/** Pure item transform (spec 6.5). Returns the records keyed by ID and every build error found on the way. */
export function transformItems(input: ItemInputs): ItemBuild {
  const errors: string[] = [];
  const byPkmnId = new Map(input.pkmn.map(i => [toId(i.name), i]));
  const known = new Set(byPkmnId.keys());
  const rowFor = new Map<string, RawItemSupplement>();
  const items: Record<string, Item> = {};

  for (const row of input.rows) {
    const r = resolveRow(input.crosswalk, 'item', { name: row.name, id: row.id }, known);
    if (r.kind === 'drop') continue;
    if (r.kind !== 'id') {
      if (r.kind === 'unresolved' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(row.name)) rowFor.set(row.name, row);
      else errors.push(`items: PokeAPI row ${row.id} ${row.name} has no valid ID and no crosswalk entry`);
      continue;
    }
    if (r.primary) rowFor.set(r.id, row);
  }

  const flingPower = new Map(input.fling.map(f => [f.name, f.fling_power]));
  const pkmnOnly = new Map(input.pkmnOnly.map(e => [e.id, e]));
  const pockets = pocketsByCategory(input.rows);
  for (const [id, entry] of pkmnOnly) {
    if (rowFor.has(id)) errors.push(`items: @pkmn-only table row ${id} now has a PokeAPI row`);
    if (!byPkmnId.has(id)) errors.push(`items: @pkmn-only table row ${id} is not an @pkmn item`);
    const set = pockets.get(entry.category);
    if (!set) errors.push(`items: @pkmn-only table row ${id} has unknown category ${entry.category}`);
    else if (set.size > 1) errors.push(`items: @pkmn-only table row ${id} has category ${entry.category}, which spans pockets ${[...set].sort().join(', ')}`);
  }
  for (const id of known) {
    if (!rowFor.has(id) && !pkmnOnly.has(id)) errors.push(`items: @pkmn item ${id} has no PokeAPI match and no @pkmn-only table row`);
  }
  const materials = new Map(input.materials.map(m => [m.id, m]));
  if (materials.size !== input.materials.length) errors.push('items: tables/drop-materials.json and added-items.json repeat an id');
  for (const [id, entry] of materials) {
    if (rowFor.has(id) || known.has(id) || pkmnOnly.has(id)) errors.push(`items: drop material ${id} is now an item of PokeAPI or @pkmn, so its row of the table goes`);
    const set = pockets.get(entry.category);
    if (!set) errors.push(`items: drop material ${id} has unknown category ${entry.category}`);
    else if (set.size > 1) errors.push(`items: drop material ${id} has category ${entry.category}, which spans pockets ${[...set].sort().join(', ')}`);
  }

  for (const id of [...new Set([...rowFor.keys(), ...known, ...materials.keys()])].sort()) {
    const p = byPkmnId.get(id);
    const row = rowFor.get(id);
    const only = pkmnOnly.get(id);
    const material = materials.get(id);
    const category = row?.itemcategory.name ?? only?.category ?? material?.category;
    if (!category) continue;
    const pocket = row?.itemcategory.itempocket.name ?? [...(pockets.get(category) ?? [])][0];
    const effect = row?.itemeffecttexts[0];
    const name = p?.name ?? row?.itemnames[0]?.name ?? material?.name;
    const introducedIn = p?.gen ?? (row ? minGen(row) : undefined) ?? material?.introducedIn;
    const rec: Record<string, unknown> = {
      id,
      name: name ?? marker('no-source'),
      sourceIds: sourceIds(p?.id, row?.name),
      introducedIn: introducedIn ?? marker('no-source'),
      category,
      pocket,
    };
    if (p) {
      rec.availability = availabilityOf(p.isNonstandard);
      const desc = p.desc || effect?.effect;
      const shortDesc = p.shortDesc || effect?.short_effect;
      if (desc) rec.effect = desc;
      if (shortDesc) rec.shortEffect = shortDesc;
      if (p.fling) rec.fling = { power: p.fling.basePower, ...(p.fling.status ? { status: p.fling.status } : {}), ...(p.fling.volatileStatus ? { volatileStatus: p.fling.volatileStatus } : {}) };
      if (p.boosts) rec.boosts = p.boosts;
      if (p.ignoreKlutz) rec.ignoresKlutz = true;
      const type = typeOf(p);
      if (type) rec.type = type;
      if (p.itemUser?.length) rec.users = p.itemUser.map(formeId);
      if (p.zMoveFrom) rec.zMoveBase = toId(Dex.moves.get(p.zMoveFrom).name);
      if (p.isChoice) rec.locksMove = true;
      const simulatorTags = simulatorTagsOf(p);
      if (simulatorTags) rec.simulatorTags = simulatorTags;
    } else if (effect) {
      if (effect.effect) rec.effect = effect.effect;
      if (effect.short_effect) rec.shortEffect = effect.short_effect;
    }
    const power = row ? flingPower.get(row.name) : undefined;
    if (power !== undefined && (p?.fling === undefined || (p.fling.basePower !== power && input.conflicts.allows(`item:${id}:fling.power:scarlet-violet`)))) {
      rec.fling = { ...(rec.fling as object | undefined), power };
    }
    const attributes = row?.itemattributemaps.map(a => a.itemattribute.name) ?? [];
    if (attributes.length) rec.attributes = attributes;
    // Natural Gift is not in scarlet-violet, the snapshot's group. Overlays hold the values.
    rec.naturalGift = marker('did-not-exist');
    for (const field of ['level', 'plushEffect', 'hpRestored'] as const) if (material?.[field] !== undefined) rec[field] = material[field];
    for (const field of ['effect', 'shortEffect'] as const) {
      if (input.redactions.allows(`item:${id}:${field}`)) {
        if (rec[field] === undefined) errors.push(`items: redaction item:${id}:${field} names a field with no upstream value`);
        delete rec[field];
      }
    }
    items[id] = rec as Item;
  }
  for (const stale of input.redactions.stale().filter(e => e.key.startsWith('item:') && !isFlavorText(e.key))) errors.push(`items: redaction ${stale.key} matches no item`);
  return { items, errors };
}

export interface ItemCheckContext {
  rows: readonly RawItemSupplement[];
  crosswalk: Crosswalk;
  redactions: ExceptionSet;
  absent: ExceptionSet;
}

/** Validator rules of spec 6.5 and 6.6 for items. An empty list means the items pass. */
export function validateItems(items: Readonly<Record<string, Item>>, ctx: ItemCheckContext): string[] {
  const errors: string[] = [];
  const pockets = pocketsByCategory(ctx.rows);
  const known = new Set(Object.values(items).filter(i => i.sourceIds.showdown).map(i => i.id));
  errors.push(...checkCrosswalk(ctx.crosswalk, {
    rows: { item: ctx.rows.map(r => ({ name: r.name, id: r.id })) },
    known: { item: known },
    targets: { item: new Set(Object.keys(items)) },
  }));
  errors.push(...checkUniquePokeapiIds('items', Object.values(items)));
  for (const item of Object.values(items)) {
    const where = `items: ${item.id}`;
    const parsed = ItemSchema.safeParse(item);
    if (!parsed.success) errors.push(`${where}: ${parsed.error.issues.map(i => `${i.path.join('.')} ${i.message}`).join('; ')}`);
    if ('tags' in item) errors.push(`${where}: items carry no tags field`);
    if (!(ITEM_CATEGORIES as readonly string[]).includes(item.category)) errors.push(`${where}: unknown category ${item.category}`);
    if (!(ITEM_POCKETS as readonly string[]).includes(item.pocket)) errors.push(`${where}: unknown pocket ${item.pocket}`);
    if (!pockets.get(item.category)?.has(item.pocket)) errors.push(`${where}: pocket ${item.pocket} does not match category ${item.category}`);
    const fromPkmn = item.sourceIds.showdown !== undefined;
    if (fromPkmn !== (item.availability !== undefined)) errors.push(`${where}: availability must be present exactly when @pkmn has the item`);
    for (const field of ['name', 'introducedIn'] as const) {
      if (isMissing(item[field]) && !ctx.absent.allows(`item:${item.id}:${field}`)) errors.push(`${where}: ${field} is absent with no exceptions entry`);
    }
    if (fromPkmn) {
      for (const field of ['effect', 'shortEffect'] as const) {
        if (item[field] === undefined && !ctx.redactions.allows(`item:${item.id}:${field}`)) errors.push(`${where}: @pkmn item has no ${field}`);
      }
    } else {
<<<<<<< HEAD
      for (const field of ['type', 'users', 'availability', 'boosts', 'ignoresKlutz'] as const) {
=======
      for (const field of ['fling', 'type', 'users', 'zMoveBase', 'locksMove', 'simulatorTags', 'availability'] as const) {
>>>>>>> wayfinder/restore-omitted-data-build-master
        if (item[field] !== undefined) errors.push(`${where}: ${field} comes only from @pkmn`);
      }
    }
    if (item.attributes?.length === 0) errors.push(`${where}: attributes is never an empty array`);
  }
  return errors;
}

/** Fails on an `all-machines` item missing from `machines.json` (spec 6.5). The machines step (ticket 030) calls it. */
export function checkMachineItems(items: Readonly<Record<string, Item>>, machineItemIds: ReadonlySet<string>): string[] {
  return Object.values(items)
    .filter(i => i.category === 'all-machines' && !machineItemIds.has(i.id))
    .map(i => `items: machine item ${i.id} is missing from machines.json`);
}

/** Loads the checked-in tables, runs the transform and the validator, and throws on any error. */
export async function buildItems(rows: readonly RawItemSupplement[], fling: readonly RawItemFling[]): Promise<Record<string, Item>> {
  const crosswalk = await loadCrosswalk(new URL('crosswalk/crosswalk.json', ROOT).pathname);
  const pkmnOnly = (JSON.parse(await readFile(new URL('crosswalk/item-pkmn-only.json', ROOT), 'utf8')) as { entries: PkmnOnlyItem[] }).entries;
  const materials = (await Promise.all(['tables/drop-materials.json', 'tables/added-items.json'].map(async path =>
    DropMaterialsSchema.parse(JSON.parse(await readFile(new URL(path, ROOT), 'utf8'))).entries))).flat();
  const exceptionsDir = new URL('exceptions', ROOT).pathname;
  const redactions = await loadExceptions('text-redactions', exceptionsDir);
  const absent = await loadExceptions('absent-fields', exceptionsDir);
  const built = transformItems({ rows, fling, conflicts: await loadHistoryConflicts(exceptionsDir), pkmn: pkmnItems(), crosswalk, pkmnOnly, materials, redactions, absent });
  const errors = [...redactions.errors, ...absent.errors, ...built.errors, ...validateItems(built.items, { rows, crosswalk, redactions, absent })];
  if (errors.length) throw new Error(`items failed validation:\n${errors.slice(0, 40).join('\n')}${errors.length > 40 ? `\n… ${errors.length - 40} more` : ''}`);
  return built.items;
}
