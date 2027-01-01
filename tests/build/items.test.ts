import { describe, expect, test } from 'bun:test';
import { buildCrosswalk, loadCrosswalk } from '../../scripts/ids/crosswalk.ts';
import { toId } from '../../scripts/ids/toId.ts';
import { marker } from '../../scripts/history/markers.ts';
import { ExceptionSet } from '../../scripts/pipeline/exceptions.ts';
import type { RawItemSupplement } from '../../scripts/pipeline/rawTypes.ts';
import { checkMachineItems, pkmnItems, transformItems, validateItems, DropMaterialsSchema, type DropMaterial, type ItemInputs, type PkmnOnlyItem } from '../../scripts/build/items.ts';
import type { Item } from '../../scripts/schema/item.ts';
import rowsJson from '../fixtures/sources/item-rows.json';
import pkmnOnlyJson from '../../crosswalk/item-pkmn-only.json';
import redactionsJson from '../../exceptions/text-redactions.json';
import absentJson from '../../exceptions/absent-fields.json';
import golden from '../golden/items.json';
import addedItems from '../../tables/added-items.json';

const rows = rowsJson as RawItemSupplement[];
const PKMN_IDS = new Set(['master-ball', 'normalium-z', 'roseli-berry', 'leftovers', 'oran-berry', 'potion', 'stick', 'leek']);
const pkmn = pkmnItems().filter(i => PKMN_IDS.has(toId(i.name)));
const pkmnOnly = (pkmnOnlyJson.entries as PkmnOnlyItem[]).filter(e => e.id === 'leek');
const fullCrosswalk = await loadCrosswalk('crosswalk/crosswalk.json');
const fixtureCrosswalk = buildCrosswalk({
  entries: [
    { kind: 'map', resource: 'item', row: 'normalium-z--held', id: 'normalium-z' },
    { kind: 'map', resource: 'item', row: 'normalium-z--bag', id: 'normalium-z-bag' },
    { kind: 'merge', resource: 'item', rows: [723, 2279], primary: 723, target: 'roseli-berry' },
  ],
});

const inputs = (over: Partial<ItemInputs> = {}): ItemInputs => ({
  rows,
  fling: [],
  conflicts: new ExceptionSet('history-conflicts', []),
  pkmn,
  crosswalk: fullCrosswalk,
  pkmnOnly,
  materials: [],
  redactions: new ExceptionSet('text-redactions', redactionsJson.entries),
  absent: new ExceptionSet('absent-fields', absentJson.entries),
  ...over,
});

const ctx = () => ({
  rows,
  crosswalk: fixtureCrosswalk,
  redactions: new ExceptionSet('text-redactions', redactionsJson.entries),
  absent: new ExceptionSet('absent-fields', absentJson.entries),
});

describe('transformItems', () => {
  const { items, errors } = transformItems(inputs());

  test('builds one record per PokeAPI ID and @pkmn item, with no errors', () => {
    expect(errors).toEqual([]);
    expect(Object.keys(items)).toEqual([
      'hopo-berry', 'leek', 'leftovers', 'master-ball', 'normalium-z', 'normalium-z-bag',
      'oaks-parcel', 'oran-berry', 'potion', 'roseli-berry', 'stick', 'tm01',
    ]);
  });

  test('matches the golden records', () => {
    // `flavorText`, `history` and `berry` are added by the items-history step.
    // The trimmed rows hold no `gameplay` item to give the plush its pocket, and no `baking-only` item for the Hyper Berry.
    const category = (id: number, name: string, pocket: string) => ({ ...rows.find(r => r.name === 'potion')!, id, name: `${name}-row`, itemcategory: { name, itempocket: { name: pocket } } });
    const extra = [category(99998, 'gameplay', 'key'), category(99999, 'baking-only', 'berries')];
    const added = transformItems(inputs({ rows: [...rows, ...extra], materials: DropMaterialsSchema.parse(addedItems).entries })).items;
    // These need rows the trimmed set does not hold. The full fixture build checks them.
    const fullBuildOnly = new Set(['berserk-gene', 'weakness-policy', 'macho-brace', 'antidote', 'flower-sweet']);
    for (const [id, { flavorText, history, berry, ...record }] of Object.entries(golden as Record<string, Item>)) {
      if (!fullBuildOnly.has(id)) expect(added[id]).toEqual(record as Item);
    }
  });

  test('items carry no tags field', () => {
    for (const item of Object.values(items)) expect('tags' in item).toBe(false);
  });

  test('a name with `--` and no crosswalk entry is an error, not an ID', () => {
    const bad = { ...rows.find(r => r.name === 'potion')!, id: 99999, name: 'potion--odd' };
    expect(transformItems(inputs({ rows: [...rows, bad] })).errors).toContain('items: PokeAPI row 99999 potion--odd has no valid ID and no crosswalk entry');
  });

  test('an @pkmn item with no PokeAPI row needs a table row', () => {
    expect(transformItems(inputs({ pkmnOnly: [] })).errors).toContain('items: @pkmn item leek has no PokeAPI match and no @pkmn-only table row');
  });

  test('a table row that now has a PokeAPI row, or names an unknown category, is an error', () => {
    const { errors: e } = transformItems(inputs({ pkmnOnly: [...pkmnOnly, { id: 'potion', category: 'nope', reason: 'x' }] }));
    expect(e).toContain('items: @pkmn-only table row potion now has a PokeAPI row');
    expect(e).toContain('items: @pkmn-only table row potion has unknown category nope');
  });

  test('an @pkmn item with no desc falls back to the PokeAPI effect', () => {
    const { items: out } = transformItems(inputs({ pkmn: pkmn.map(i => toId(i.name) === 'potion' ? { ...i, desc: '', shortDesc: '' } as typeof i : i) }));
    const row = rows.find(r => r.name === 'potion')!.itemeffecttexts[0]!;
    expect(out.potion!.effect).toBe(row.effect);
    expect(out.potion!.shortEffect).toBe(row.short_effect);
  });

  test('a drop material becomes an item with no source ids and its own introducedIn', () => {
    const material: DropMaterial = { id: 'grit-dust', name: 'Grit Dust', category: 'healing', introducedIn: 8 };
    const { items: out, errors: e } = transformItems(inputs({ materials: [material] }));
    expect(e).toEqual([]);
    const rec = out['grit-dust'];
    expect(rec?.name).toBe('Grit Dust');
    expect(rec?.introducedIn).toBe(8);
    expect(rec?.sourceIds).toEqual({});
    expect(Object.keys(out).length).toBe(Object.keys(items).length + 1);
  });

  test('a drop material whose id a PokeAPI row or an @pkmn item has, that repeats, or that names an unknown category, is an error', () => {
    const base: DropMaterial = { id: 'grit-dust', name: 'Grit Dust', category: 'healing', introducedIn: 8 };
    const clash = transformItems(inputs({ materials: [{ ...base, id: 'potion' }, { ...base, id: 'leek' }] })).errors;
    expect(clash).toContain('items: drop material potion is now an item of PokeAPI or @pkmn, so its row of the table goes');
    expect(clash).toContain('items: drop material leek is now an item of PokeAPI or @pkmn, so its row of the table goes');
    expect(transformItems(inputs({ materials: [base, base] })).errors).toContain('items: tables/drop-materials.json and added-items.json repeat an id');
    expect(transformItems(inputs({ materials: [{ ...base, category: 'nope' }] })).errors).toContain('items: drop material grit-dust has unknown category nope');
  });

  test('an @pkmn-only category must map to exactly one pocket', () => {
    const split = rows.map(r => r.name === 'leftovers' ? { ...r, itemcategory: { name: 'species-specific', itempocket: { name: 'battle' } } } : r);
    expect(transformItems(inputs({ rows: split })).errors).toContain('items: @pkmn-only table row leek has category species-specific, which spans pockets battle, misc');
  });

  test('a redaction that matches no item, or no upstream value, fails', () => {
    const redactions = new ExceptionSet('text-redactions', [
      ...redactionsJson.entries,
      { key: 'item:gone-item:effect', reason: 'x', added: '2026-12-02' },
      { key: 'item:leek:effect', reason: 'x', added: '2026-12-02' },
    ]);
    const { errors: e, items: out } = transformItems(inputs({ redactions, pkmn: pkmn.map(i => toId(i.name) === 'leek' ? { ...i, desc: '' } as typeof i : i) }));
    expect(e).toContain('items: redaction item:gone-item:effect matches no item');
    expect(e).toContain('items: redaction item:leek:effect names a field with no upstream value');
    expect(out.leek!.effect).toBeUndefined();
  });
});

describe('validateItems', () => {
  const { items } = transformItems(inputs());

  test('passes the fixture build', () => {
    expect(validateItems(items, ctx())).toEqual([]);
  });

  test('rejects tags, a mismatched pocket and @pkmn-only fields on a PokeAPI-only item', () => {
    const bad = {
      ...items,
      potion: { ...items.potion!, tags: ['x'] } as Item,
      'oaks-parcel': { ...items['oaks-parcel']!, pocket: 'berries' } as Item,
      'hopo-berry': { ...items['hopo-berry']!, availability: 'standard', ignoresKlutz: true } as Item,
    };
    const errors = validateItems(bad, ctx());
    expect(errors).toContain('items: potion: items carry no tags field');
    expect(errors).toContain('items: oaks-parcel: pocket berries does not match category plot-advancement');
    expect(errors).toContain('items: hopo-berry: availability must be present exactly when @pkmn has the item');
    expect(errors).toContain('items: hopo-berry: ignoresKlutz comes only from @pkmn');
  });

  test('a name marker, or a missing @pkmn effect, needs an exceptions entry', () => {
    const bad = { ...items, leftovers: { ...items.leftovers!, name: marker('no-source'), shortEffect: undefined } as Item };
    const errors = validateItems(bad, ctx());
    expect(errors).toContain('items: leftovers: name is absent with no exceptions entry');
    expect(errors).toContain('items: leftovers: @pkmn item has no shortEffect');
  });

  test('a name or introducedIn that is neither a value nor a marker fails the schema', () => {
    const errors = validateItems({ ...items, leftovers: { ...items.leftovers!, name: undefined, introducedIn: undefined } as unknown as Item }, ctx());
    expect(errors.some(e => e.startsWith('items: leftovers: name Invalid input'))).toBe(true);
    expect(errors.some(e => e.includes('introducedIn Invalid input'))).toBe(true);
  });

  test('the items an exceptions entry names hold a no-source marker', () => {
    expect(items['hopo-berry']!.name).toEqual(marker('no-source'));
    expect(items['hopo-berry']!.introducedIn).toEqual(marker('no-source'));
    expect(items['oaks-parcel']!.introducedIn).toEqual(marker('no-source'));
    expect(items['oaks-parcel']!.name).not.toEqual(marker('no-source'));
  });

  test('a stale crosswalk row fails', () => {
    const stale = buildCrosswalk({ entries: [{ kind: 'map', resource: 'item', row: 'gone--held', id: 'gone' }] });
    expect(validateItems(items, { ...ctx(), crosswalk: stale }).some(e => e.includes('gone--held'))).toBe(true);
  });
});

describe('checkMachineItems', () => {
  const { items } = transformItems(inputs());

  test('fails on an all-machines item missing from machines.json', () => {
    expect(checkMachineItems(items, new Set())).toEqual(['items: machine item tm01 is missing from machines.json']);
    expect(checkMachineItems(items, new Set(['tm01']))).toEqual([]);
  });
});
