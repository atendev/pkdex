import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { buildDrops } from '../../scripts/history/drops';
import { DROP_PAGE, Serebii, SerebiiNamesSchema } from '../../scripts/history/serebii';
import { parseDrops, type SerebiiData, type SerebiiDropRow, type SerebiiDropTier } from '../../scripts/history/serebiiSource';

const root = join(import.meta.dirname, '../..');
const fixture = JSON.parse(gunzipSync(readFileSync(join(root, 'tests/fixtures/pipeline/serebii.json.gz'))).toString('utf-8')) as SerebiiData;
const names = SerebiiNamesSchema.parse(JSON.parse(readFileSync(join(root, 'tables/serebii-names.json'), 'utf-8')));

const slot = (item: string, pct: number) =>
  `<tr><td class="cen"><a href="/itemdex/${item}.shtml"><img src="/x.png"></a></td>\n<td class="fooinfo"><a href="/itemdex/${item}.shtml">N</a></td>\n<td class="fooinfo">${pct}%</td>\n</tr>`;
const list = (...slots: string[]) => `<table style="min-width:300px">\n${slots.join('')}</table></td>`;
const tier = (level: number, ...slots: string[]) => `<tr><td class="fooinfo">Level ${level}+</td><td class="cen">${list(...slots)}</tr>`;
const row = (no: number, key: string, icon: string, normal: string, alpha: string) =>
  `<tr><td align="center" class="fooinfo">\n#${no}\n</td><td><a href="/pokedex-swsh/${key}/"><img src="/legendsarceus/pokemon/icon/${icon}.png"/></a></td>\n<td align="center" class="fooinfo">${normal}</td>\n<td align="center" class="fooinfo">${alpha}</td>\n</tr>`;
const page = (...rows: string[]) =>
  `<h2>List of items dropped after battle</h2><table>${tier(15, slot('gritdust', 10))}${tier(30, slot('gritdust', 20), slot('gritgravel', 5))}</table></td></tr>${rows.join('')}`;

describe('parseDrops', () => {
  const html = page(
    row(1, 'rowlet', '722', list(slot('oranberry', 35)), list(slot('expcandys', 100), slot('', 0))),
    row(2, 'growlithe', '58-h', list(slot('oranberry', 30)), list(slot('oranberry', 100))),
  );

  test('reads the tiers, the species key, the national number and the form suffix, and drops the placeholder slot', () => {
    const r = parseDrops(html, 'p');
    expect(r.tiers).toEqual([{ minLevel: 15, items: [{ item: 'gritdust', chance: 10 }] }, { minLevel: 30, items: [{ item: 'gritdust', chance: 20 }, { item: 'gritgravel', chance: 5 }] }]);
    expect(r.rows).toEqual([
      { dex: 722, key: 'rowlet', normal: [{ item: 'oranberry', chance: 35 }], alpha: [{ item: 'expcandys', chance: 100 }] },
      { dex: 58, key: 'growlithe', tag: 'h', normal: [{ item: 'oranberry', chance: 30 }], alpha: [{ item: 'oranberry', chance: 100 }] },
    ]);
  });

  test('a page with no rows, a repeated form, a chance out of range, a repeated item or a missing list fails', () => {
    expect(() => parseDrops(page(), 'p')).toThrow();
    expect(() => parseDrops(page(row(1, 'rowlet', '722', list(slot('oranberry', 35)), list(slot('oranberry', 5))), row(2, 'rowlet', '722', list(slot('oranberry', 35)), list(slot('oranberry', 5)))), 'p')).toThrow(/twice/);
    expect(() => parseDrops(page(row(1, 'rowlet', '722', list(slot('oranberry', 135)), list(slot('oranberry', 5)))), 'p')).toThrow(/outside 1 to 100/);
    expect(() => parseDrops(page(row(1, 'rowlet', '722', list(slot('oranberry', 5), slot('oranberry', 6)), list(slot('oranberry', 5)))), 'p')).toThrow(/twice/);
    expect(() => parseDrops(page(row(1, 'rowlet', '722', list(slot('oranberry', 5)), '')), 'p')).toThrow(/list cells/);
  });
});

describe('buildDrops', () => {
  const species = { rowlet: { num: 722, formes: ['rowlet'] }, growlithe: { num: 58, formes: ['growlithe', 'growlithe-hisui'] }, pikachu: { num: 25, formes: ['pikachu'] } };
  const rosters = { 'legends-arceus': { formes: { present: ['rowlet', 'growlithe-hisui'] } } };
  const items = new Set(['oran-berry', 'grit-dust', 'grit-gravel', 'exp-candy-s']);
  const data = (rows: SerebiiDropRow[], tiers: SerebiiDropTier[]): SerebiiData => ({ ...fixture, arceus: { ...fixture.arceus, drops: { rows, tiers } } });
  const goodRows: SerebiiDropRow[] = [
    { dex: 722, key: 'rowlet', normal: [{ item: 'oranberry', chance: 35 }], alpha: [{ item: 'expcandys', chance: 100 }] },
    { dex: 58, key: 'growlithe', tag: 'h', normal: [{ item: 'oranberry', chance: 30 }], alpha: [] },
  ];
  const goodTiers: SerebiiDropTier[] = [{ minLevel: 15, items: [{ item: 'gritdust', chance: 10 }] }, { minLevel: 30, items: [{ item: 'gritdust', chance: 20 }, { item: 'gritgravel', chance: 5 }] }];
  const build = (rows = goodRows, tiers = goodTiers, over: { names?: typeof names; items?: Set<string> } = {}) =>
    buildDrops({ serebii: new Serebii(data(rows, tiers), over.names ?? { ...names, dropForms: { '58-h': { forme: 'growlithe-hisui', reason: 'x' } }, dropItems: {} }, []), species, itemIds: over.items ?? items, rosters });
  const errors = (r: ReturnType<typeof build>) => r.findings.filter(f => f.severity === 'error' && f.check !== 'serebii:drops-rows').map(f => `${f.check}: ${f.message}`);

  test('joins a row to its forme by species link or form icon, and the item by its link name', () => {
    const r = build();
    expect(errors(r)).toEqual([]);
    expect(r.drops.rowlet).toEqual([
      { version: 'legends-arceus', forme: 'rowlet', item: 'oran-berry', chance: 35, alpha: false },
      { version: 'legends-arceus', forme: 'rowlet', item: 'exp-candy-s', chance: 100, alpha: true },
    ]);
    expect(r.drops['growlithe-hisui']).toEqual([{ version: 'legends-arceus', forme: 'growlithe-hisui', item: 'oran-berry', chance: 30, alpha: false }]);
    expect(r.tiers).toEqual([
      { version: 'legends-arceus', minLevel: 15, item: 'grit-dust', chance: 10 },
      { version: 'legends-arceus', minLevel: 30, item: 'grit-dust', chance: 20 },
      { version: 'legends-arceus', minLevel: 30, item: 'grit-gravel', chance: 5 },
    ]);
    expect(r.counts).toEqual({ rows: 3, formes: 2, tiers: 3 });
  });

  test('a page of another size is an error, since it was checked at 224 rows and 7 tiers', () => {
    expect(DROP_PAGE).toMatchObject({ rows: 224, tiers: 7 });
    expect(build().findings.filter(f => f.check === 'serebii:drops-rows')).toHaveLength(2);
  });

  test('a number that does not match the forme, a form with no entry, an unused entry and a forme off the roster are errors', () => {
    expect(errors(build([{ ...goodRows[0]!, dex: 25 }, goodRows[1]!])).join('\n')).toContain('has no pkdex forme with that name and number');
    expect(errors(build([goodRows[0]!, { ...goodRows[1]!, tag: 'x' }])).join('\n')).toContain('has the form icon "x"');
    expect(errors(build([goodRows[0]!])).join('\n')).toContain('dropForms has 58-h, which no row');
    expect(errors(build(goodRows, goodTiers)).join('\n')).toBe('');
    const r = buildDrops({ serebii: new Serebii(data(goodRows, goodTiers), { ...names, dropForms: { '58-h': { forme: 'growlithe-hisui', reason: 'x' } }, dropItems: {} }, []), species, itemIds: items, rosters: { 'legends-arceus': { formes: { present: ['rowlet'] } } } });
    expect(r.findings.map(f => f.message).join('\n')).toContain('growlithe-hisui is not on the legends-arceus forme roster');
  });

  test('an unknown item, a material that is a shipped item, an unused material and a falling tier chance are errors', () => {
    expect(errors(build(goodRows, goodTiers, { items: new Set(['oran-berry', 'grit-dust', 'exp-candy-s']) })).join('\n')).toContain('the item "gritgravel" is no shipped item');
    const mat = { ...names, dropForms: { '58-h': { forme: 'growlithe-hisui', reason: 'x' } }, dropItems: { oranberry: { id: 'oran-berry', reason: 'x' }, nothing: { id: 'nothing', reason: 'x' } } };
    const e = errors(build(goodRows, goodTiers, { names: mat })).join('\n');
    expect(e).toContain('dropItems has nothing, which the items carried page does not list');
    expect(e).toContain('dropItems has oranberry (oran-berry), which is a shipped item');
    const falling = errors(build(goodRows, [goodTiers[0]!, { minLevel: 30, items: [{ item: 'gritdust', chance: 5 }, { item: 'gritgravel', chance: 5 }] }])).join('\n');
    expect(falling).toContain('gritdust falls from 10% at level 15+ to 5% at level 30+');
    const gone = errors(build(goodRows, [{ minLevel: 15, items: [{ item: 'gritdust', chance: 10 }, { item: 'gritgravel', chance: 1 }] }, { minLevel: 30, items: [{ item: 'gritdust', chance: 20 }] }])).join('\n');
    expect(gone).toContain('gritgravel drops at level 15+ and not at level 30+');
  });
});
