import { describe, expect, test } from 'bun:test';
import { Dex } from '@pkmn/dex';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { AlphaRowsSchema, buildExtraLearnsets, movesByNumber, type ExtraLearnsetsInput } from '../../scripts/build/extraLearnsets.ts';
import { buildLearnsets, type ExtraRows, type LearnsetsInput } from '../../scripts/build/learnsets.ts';
import { zaAlphaMoves } from '../../scripts/history/pkhex.ts';
import type { PkhexData } from '../../scripts/history/pkhexSource.ts';
import { FormeMapSchema as ZaFormeMapSchema } from '../../scripts/history/zaTextport.ts';
import { buildCrosswalk } from '../../scripts/ids/crosswalk.ts';
import type { RawLearnsetSupplement } from '../../scripts/pipeline/rawTypes.ts';
import type { Forme } from '../../scripts/schema/species.ts';
import alphaTable from '../../tables/za-alpha-rows.json';
import zaFormes from '../../tables/za-textport-formes.json';

const data = JSON.parse(gunzipSync(readFileSync(join(import.meta.dirname, '../fixtures/pipeline/pkhex.json.gz'))).toString('utf-8')) as PkhexData;
const same = (ids: readonly string[]) => new Map(ids.map(id => [id, id]));

const input = (extra: Partial<ExtraLearnsetsInput> = {}): ExtraLearnsetsInput => ({
  dex: Dex,
  formeByShowdown: same(Dex.species.all().map(s => s.id)),
  moveByShowdown: same(Dex.moves.all().map(m => m.id)),
  moveByNumber: new Map(Dex.moves.all().filter(m => m.num > 0 && !m.isZ && !m.isMax).map(m => [m.num, m.id])),
  formeByNational: new Map(Dex.species.all().filter(s => s.num > 0 && !s.forme).map(s => [s.num, s.id])),
  walker: data.walker,
  alphaMoves: zaAlphaMoves(data),
  zaMap: ZaFormeMapSchema.parse(zaFormes).entries,
  alphaRows: AlphaRowsSchema.parse(alphaTable),
  ...extra,
});

const built = await buildExtraLearnsets(input());
const rowsOf = (method: ExtraRows['method']) => built.extraRows.find(r => r.method === method)!.rows;

describe('extra learnset sources', () => {
  test('a Shadow move does not take the move number of a main series move', () => {
    const moves = { 'spirit-shackle': { num: 662, type: 'ghost' }, 'shadow-panic': { num: 662, type: 'shadow' } };
    expect([...movesByNumber(moves)]).toEqual([[662, 'spirit-shackle']]);
  });

  test('Lunatone learns Moonlight from the Dream World', () => {
    expect(rowsOf('dream-world').get('lunatone')).toContain('moonlight');
  });

  test('Pikachu learns Fly from the Pokéwalker', () => {
    expect(rowsOf('pokewalker').get('pikachu')).toContain('fly');
  });

  test('every Legends: Z-A forme whose row holds an alpha move gets one', () => {
    expect(built.findings).toEqual([]);
    expect(rowsOf('alpha').size).toBe(513);
    expect([...rowsOf('alpha').values()].every(moves => moves.size === 1)).toBe(true);
  });

  const alphaErrors = async (extra: Partial<ExtraLearnsetsInput>) =>
    (await buildExtraLearnsets(input(extra))).findings.filter(f => f.check === 'learnset-alpha').map(f => f.message);

  test('a row with an alpha move and no forme fails unless the table lists it', async () => {
    expect(await alphaErrors({ alphaMoves: [...zaAlphaMoves(data), { national: 1, form: 9, move: 1 }] }))
      .toEqual(['personal_za row 1:9 has an alpha move and no forme: add it to tables/za-alpha-rows.json']);
  });

  test('an appearance with another alpha move than its forme fails', async () => {
    const alphaMoves = zaAlphaMoves(data).map(r => (r.national === 676 && r.form === 3 ? { ...r, move: 1 } : r));
    expect(await alphaErrors({ alphaMoves })).toEqual([expect.stringContaining('furfrou and its appearances have different alpha moves')]);
  });
});

describe('extra rows in learnsets', () => {
  const forme = (id: string, more: Partial<Forme> = {}): Forme => ({ id, species: id.split('-')[0]!, ...more }) as Forme;
  const row = (move: string, vg: string): RawLearnsetSupplement => ({
    id: 0, pokemon: { name: 'absol' }, move: { name: move }, movelearnmethod: { name: 'machine' },
    versiongroup: { name: vg, generation: { id: 9, }, versions: [] }, level: 0, order: null, enhancement_level: null,
  });
  const base: LearnsetsInput = {
    learnRows: [row('bite', 'legends-za')], machineRows: [], moveIds: new Set(['bite', 'fly']), itemIds: new Set(),
    formes: { absol: forme('absol'), 'absol-mega': forme('absol-mega', { species: 'absol', revertsTo: ['absol'] }) },
    crosswalk: buildCrosswalk({ entries: [] }),
  };
  const alpha = (rows: Record<string, string>): ExtraRows => ({
    method: 'alpha', versionGroups: ['legends-za'], exact: true, repeats: true,
    rows: new Map(Object.entries(rows).map(([id, move]) => [id, new Set([move])])),
  });
  const build = (rows: Record<string, string>) => buildLearnsets({ ...base, extraRows: [alpha(rows)] });
  const messages = (rows: Record<string, string>) => build(rows).findings.filter(f => f.severity === 'error').map(f => f.message);

  test('a row joins the forme and its borrowed copy', () => {
    const { learnsets, findings } = build({ absol: 'bite', 'absol-mega': 'bite' });
    expect(findings.filter(f => f.severity === 'error')).toEqual([]);
    expect(learnsets.absol!.versionGroups['legends-za']).toEqual({ machine: ['bite'], alpha: ['bite'] });
    expect(learnsets['absol-mega']!.versionGroups['legends-za']).toEqual({ machine: ['bite'], alpha: ['bite'] });
  });

  test('an alpha move outside the legends-za learnset fails', () => {
    expect(messages({ absol: 'fly' })).toContain('absol in legends-za: alpha move fly is not in the learnset by another method');
  });

  test('a borrowing forme whose own row differs from its copy fails', () => {
    expect(messages({ absol: 'bite', 'absol-mega': 'fly' })).toContain('absol-mega in legends-za: its alpha rows differ from its borrowed copy (+[fly] -[bite])');
  });
});
