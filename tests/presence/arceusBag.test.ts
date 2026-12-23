import { describe, expect, test } from 'bun:test';
import { ArceusBagMapSchema, arceusBagItems } from '../../scripts/presence/arceusBag';
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { PkhexData } from '../../scripts/history/pkhexSource';
import committed from '../../tables/pkhex-arceus-items.json';

const fixture = JSON.parse(gunzipSync(readFileSync(join(import.meta.dirname, '../fixtures/pipeline/pkhex.json.gz'))).toString('utf-8')) as PkhexData;
const unmapped = (id: number) => ({ id, reason: 'no item' });

describe('arceusBagItems', () => {
  test('gives the items of the mapped numbers', () => {
    const built = arceusBagItems([17, 1640], { entries: [{ id: 17, item: 'potion' }], unmapped: [unmapped(1640)] }, new Set(['potion']));
    expect([...built.items]).toEqual(['potion']);
    expect(built.errors).toEqual([]);
  });

  test('reports a number with no row, a row with no number, a doubled row and an unknown or doubled item', () => {
    const map = { entries: [{ id: 17, item: 'potion' }, { id: 18, item: 'potion' }, { id: 19, item: 'gone' }], unmapped: [unmapped(17)] };
    expect(arceusBagItems([17, 19, 20], map, new Set(['potion'])).errors).toEqual([
      'number 18 is not on the bag list',
      'number 17 has two rows',
      '"potion" has two numbers',
      'number 19 names "gone", which is no item record',
      'bag list number 20 has no row',
    ]);
  });

  test('the committed table has one row for each number of the pinned bag lists', () => {
    const table = ArceusBagMapSchema.parse(committed);
    const ids = new Set(table.entries.map(e => e.item));
    expect(arceusBagItems(fixture.arceusBag, table, ids).errors).toEqual([]);
  });
});
