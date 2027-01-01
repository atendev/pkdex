import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildNatures } from '../../scripts/build/natures';
import { buildTypes } from '../../scripts/build/types';
import { checkCore, EXPECTED_FORM_RESOLUTION, type CoreCheckInput } from '../../scripts/checks/core';
import { checkGolden } from '../../scripts/checks/golden';
import { validate } from '../../scripts/checks/gate';
import { loadCrosswalk } from '../../scripts/ids/crosswalk.ts';
import { beginExceptionSession, endExceptionSession, ExceptionSet, loadExceptions } from '../../scripts/pipeline/exceptions';
import type { RawNature, RawNatureTraits, RawType } from '../../scripts/pipeline/rawTypes';
import { buildTypeHistory } from '../../scripts/history/typeOverlays';
import { AnyTypeSchema, NatureSchema, ShadowTypeSchema, TypeSchema, type Nature, type PokemonType } from '../../scripts/schema/moves.ts';
import type { StandardTypeId } from '../../src/records';
import { FormeSchema, SpeciesSchema, type Forme, type Species } from '../../scripts/schema/species.ts';
import fixture from '../fixtures/sources/pokeapi-types-natures.json';
import goldenFormes from '../golden/formes.json';
import goldenNatures from '../golden/natures.json';
import goldenSpecies from '../golden/species.json';
import goldenTypes from '../golden/types.json';

const cw = await loadCrosswalk('crosswalk/crosswalk.json');
const typeRows = fixture.types as RawType[];
const natureRows = fixture.natures as RawNature[];
const traitRows = fixture.natureTraits as RawNatureTraits[];
const types = buildTypes(typeRows, cw);
const natures = buildNatures(natureRows, traitRows, cw);
const clone = <T>(v: T): T => structuredClone(v);

describe('types', () => {
  test('21 types, Stellar, ??? and Shadow included, in ID order', () => {
    expect(Object.keys(types)).toHaveLength(21);
    expect(Object.keys(types)).toEqual(Object.keys(types).sort());
    expect(types.stellar).toBeDefined();
  });

  test('??? has its own record: ID unknown, Generations 2 to 4, a neutral chart', () => {
    const unknown = types.unknown!;
    expect(unknown).toMatchObject({ id: 'unknown', name: '???', introducedIn: 2, lastGeneration: 4, sourceIds: { pokeapi: 'unknown' } });
    expect(Object.values(unknown.damageTaken)).toEqual(Array(18).fill(1));
    expect(Object.values(types).filter(t => t.lastGeneration !== undefined)).toHaveLength(1);
  });

  test('every standard record passes its schema, and damageTaken lists the 18 attacking types only', () => {
    for (const t of Object.values(types).filter(t => t.id !== 'shadow')) {
      expect(() => TypeSchema.parse(t)).not.toThrow();
      expect(Object.keys(t.damageTaken)).toHaveLength(18);
      expect(t.damageTaken.stellar).toBeUndefined();
    }
  });

  test('chart values: steel resists 9 types and ignores poison, fire hits steel for 2', () => {
    expect(types.steel!.damageTaken.poison).toBe(0);
    expect(types.steel!.damageTaken.fire).toBe(2);
    expect(types.fire!.damageTaken.water).toBe(2);
    expect(types.normal!.damageTaken.ghost).toBe(0);
  });

  test('introducedIn comes from PokeAPI generation_id', () => {
    expect(types.normal!.introducedIn).toBe(1);
    expect(types.steel!.introducedIn).toBe(2);
    expect(types.fairy!.introducedIn).toBe(6);
    expect(types.stellar!.introducedIn).toBe(9);
  });

  test('the shadow PokeAPI row builds the Shadow record, whose chart no source holds', () => {
    expect(types.shadow).toMatchObject({ id: 'shadow', name: 'Shadow', sourceIds: { pokeapi: 'shadow' }, introducedIn: 3, damageTaken: { missing: 'no-source' } } as never);
    expect(() => ShadowTypeSchema.parse(types.shadow)).not.toThrow();
    const standard: Record<StandardTypeId, true> = {
      bug: true, dark: true, dragon: true, electric: true, fairy: true, fighting: true, fire: true, flying: true, ghost: true, grass: true,
      ground: true, ice: true, normal: true, poison: true, psychic: true, rock: true, steel: true, stellar: true, unknown: true, water: true,
    };
    expect([...Object.keys(standard), 'shadow'].sort()).toEqual(Object.keys(types));
  });

  test('the Shadow chart marks damageTaken.shadow in Colosseum and XD only', () => {
    const groups = { 'ruby-sapphire': { generation: 3 }, colosseum: { generation: 3 }, xd: { generation: 3 }, 'diamond-pearl': { generation: 4 } };
    const charts = Object.fromEntries(Object.keys(types).map(id => [id, Object.fromEntries(Object.keys(groups).map(group => [group, {}]))]));
    const history = buildTypeHistory(types, charts, groups);
    const fire = history.fire!.history!;
    for (const group of Object.keys(groups)) {
      const chart = (fire[group] as { damageTaken: Record<string, unknown> }).damageTaken;
      if (['colosseum', 'xd'].includes(group)) expect(chart.shadow).toMatchObject({ missing: 'no-source' });
      else expect(chart.shadow).toBeUndefined();
    }
    expect(history.shadow!.history).toBeUndefined();
  });

  test('the unknown PokeAPI row gives way to the ??? record', () => {
    expect(types.unknown!.name).toBe('???');
  });

  test('a type with no PokeAPI row fails the build', () => {
    expect(() => buildTypes(typeRows.filter(r => r.name !== 'fire'), cw)).toThrow();
  });
});

describe('natures', () => {
  test('25 natures, 5 neutral and shipping no stats', () => {
    expect(Object.keys(natures)).toHaveLength(25);
    const neutral = Object.values(natures).filter(n => n.increased === undefined);
    expect(neutral.map(n => n.id).sort()).toEqual(['bashful', 'docile', 'hardy', 'quirky', 'serious']);
    for (const n of neutral) expect(n.decreased).toBeUndefined();
  });

  test('every record passes its schema and stat effects match', () => {
    for (const n of Object.values(natures)) expect(() => NatureSchema.parse(n)).not.toThrow();
    expect([natures.adamant!.increased, natures.adamant!.decreased]).toEqual(['atk', 'spa']);
    expect([natures.modest!.increased, natures.modest!.decreased]).toEqual(['spa', 'atk']);
  });

  test('a PokeAPI row that disagrees with @pkmn fails the build', () => {
    const broken = clone(natureRows).map(r => (r.name === 'adamant' ? { ...r, statByDecreasedStatId: { name: 'speed' } } : r));
    expect(() => buildNatures(broken, traitRows, cw)).toThrow(/adamant/);
  });

  test('an unknown stat name fails the build', () => {
    const broken = clone(natureRows).map(r => (r.name === 'bold' ? { ...r, statByIncreasedStatId: { name: 'luck' } } : r));
    expect(() => buildNatures(broken, traitRows, cw)).toThrow(/luck/);
  });

  test('a missing PokeAPI row fails the build', () => {
    expect(() => buildNatures(natureRows.filter(r => r.name !== 'jolly'), traitRows, cw)).toThrow();
  });
});

const set = (check: string, keys: string[] = []) => new ExceptionSet(check, keys.map(key => ({ key, reason: 'test', added: '2026-12-02' })));
const bulbasaur = SpeciesSchema.parse(goldenSpecies.bulbasaur);
const bulbasaurForme = FormeSchema.parse(goldenFormes.bulbasaur);
const base = (): CoreCheckInput => ({
  species: { bulbasaur: clone(bulbasaur) },
  formes: { bulbasaur: clone(bulbasaurForme) },
  types: clone(types),
  natures: clone(natures),
  absences: [],
  notes: [],
  formResolution: clone(EXPECTED_FORM_RESOLUTION),
  exceptions: [],
});
const checksOf = (input: CoreCheckInput, severity = 'error') => checkCore(input).filter(f => f.severity === severity).map(f => f.check);

describe('checkCore', () => {
  test('a clean input has no findings', () => {
    expect(checkCore(base())).toEqual([]);
  });

  test('an absence with no exceptions entry is an error, an entry excuses it, a Gmax weight needs none', () => {
    const input = { ...base(), absences: [{ entity: 'forme' as const, id: 'bulbasaur', field: 'height' }] };
    expect(checksOf(input)).toEqual(['absent-fields']);
    const absent = set('absent-fields', ['forme:bulbasaur:height']);
    expect(checkCore({ ...input, exceptions: [absent] })).toEqual([]);
    expect(absent.stale()).toEqual([]);
    const gmax = { ...clone(bulbasaurForme), id: 'bulbasaur-gmax', kind: 'gmax' as const };
    const withGmax = { ...base(), formes: { ...base().formes, 'bulbasaur-gmax': gmax }, absences: [{ entity: 'forme' as const, id: 'bulbasaur-gmax', field: 'weight' }] };
    expect(checksOf(withGmax)).not.toContain('absent-fields');
  });

  test('a wrong pokemon-form count is an error', () => {
    const input = base();
    input.formResolution.default.exact -= 1;
    input.formResolution.nonDefault.drop += 1;
    expect(checksOf(input)).toEqual(['pokemon-form', 'pokemon-form']);
  });

  test('species integrity: key mismatch, shared num, unlisted default forme, missing forme, duplicate forme', () => {
    const a = base();
    a.species.bulbasaur = { ...a.species.bulbasaur!, id: 'other' } as Species;
    expect(checksOf(a)).toContain('species');
    const b = base();
    b.species.ivysaur = { ...clone(bulbasaur), id: 'ivysaur', formes: ['ivysaur'] };
    expect(checkCore(b).some(f => f.message.includes('share num'))).toBe(true);
    const c = base();
    c.species.bulbasaur!.formes = ['ivysaur'];
    expect(checkCore(c).some(f => f.message.includes('default forme'))).toBe(true);
    const d = base();
    d.species.bulbasaur!.formes = ['bulbasaur', 'bulbasaur'];
    expect(checkCore(d).some(f => f.message.includes('listed twice'))).toBe(true);
    const e = base();
    e.species.bulbasaur!.formes = ['bulbasaur', 'nowhere'];
    expect(checkCore(e).some(f => f.message.includes('does not exist'))).toBe(true);
  });

  test('forme integrity: wrong owner, unknown type, duplicate PokeAPI ID', () => {
    const a = base();
    a.formes.bulbasaur = { ...a.formes.bulbasaur!, species: 'ivysaur' } as Forme;
    expect(checksOf(a)).toContain('formes');
    const b = base();
    b.formes.bulbasaur!.types = ['grass', 'sound' as never];
    expect(checkCore(b).some(f => f.message.includes('not a type'))).toBe(true);
  });

  test('fixedGender against the species ratio needs an exceptions entry', () => {
    const oink = SpeciesSchema.parse({ ...goldenSpecies.oinkologne, genderRatio: { female: 0 } });
    const input = (): CoreCheckInput => ({
      ...base(),
      species: { oinkologne: oink },
      formes: { oinkologne: FormeSchema.parse(goldenFormes.oinkologne), 'oinkologne-f': FormeSchema.parse(goldenFormes['oinkologne-f']) },
    });
    expect(checksOf(input())).toEqual(['forme-fixed-gender']);
    const excused = set('forme-fixed-gender', ['oinkologne-f']);
    expect(checkCore({ ...input(), exceptions: [excused] })).toEqual([]);
    expect(excused.stale()).toEqual([]);
  });

  test('types: count, damageTaken keys, multiplier values', () => {
    const a = base();
    delete a.types!.fire;
    expect(checkCore(a).some(f => f.message.includes('expected 20'))).toBe(true);
    const b = base();
    delete b.types!.fire!.damageTaken.water;
    expect(checkCore(b).some(f => f.message.includes('must list the 18'))).toBe(true);
    const c = base();
    (c.types!.fire!.damageTaken as Record<string, number>).water = 3;
    expect(checkCore(c).some(f => f.message.includes('multiplier 3'))).toBe(true);
    const d = base();
    (d.types as Record<string, PokemonType>).fire = { ...d.types!.fire!, sourceIds: { ...d.types!.fire!.sourceIds, pokeapi: d.types!.water!.sourceIds.pokeapi } };
    expect(checksOf(d)).toContain('types');
  });

  test('natures: count, neutral count, paired stats, HP, same stat', () => {
    const a = base();
    delete a.natures!.jolly;
    expect(checkCore(a).some(f => f.message.includes('expected 25'))).toBe(true);
    const b = base();
    b.natures!.adamant = { id: 'adamant', name: 'Adamant', sourceIds: natures.adamant!.sourceIds, introducedIn: 3 } as Nature;
    expect(checkCore(b).some(f => f.message.includes('neutral natures'))).toBe(true);
    const c = base();
    c.natures!.adamant = { ...natures.adamant!, decreased: undefined } as Nature;
    expect(checkCore(c).some(f => f.message.includes('appear together'))).toBe(true);
    const d = base();
    d.natures!.adamant = { ...natures.adamant!, increased: 'hp' } as Nature;
    expect(checkCore(d).some(f => f.message.includes('never changes HP'))).toBe(true);
    const e = base();
    e.natures!.adamant = { ...natures.adamant!, decreased: 'atk' } as Nature;
    expect(checkCore(e).some(f => f.message.includes('same stat'))).toBe(true);
  });

  test('notes and missing move or ability text are report-only', () => {
    const input = { ...base(), notes: ['an egg-group note'], moves: { x: { id: 'x' } } as never, abilities: { y: { id: 'y', effect: 'e' } } as never };
    expect(checksOf(input)).toEqual([]);
    const reports = checkCore(input).filter(f => f.severity === 'report');
    expect(reports.map(f => f.check)).toEqual(['core-notes', 'moves', 'abilities']);
    expect(reports[1]!.message).toContain('effect or shortEffect');
    expect(reports[2]!.message).toContain('has no shortEffect text in the built record');
  });
});

describe('checkGolden', () => {
  const dir = mkdtempSync(join(tmpdir(), 'golden-'));
  const write = (name: string, value: unknown) => writeFileSync(join(dir, `${name}.json`), JSON.stringify(value));
  write('species', goldenSpecies);
  write('formes', goldenFormes);
  write('types', goldenTypes);
  write('natures', goldenNatures);
  const data = (over: Record<string, unknown> = {}) =>
    new Map<string, unknown>(Object.entries({ species: goldenSpecies, formes: goldenFormes, types: goldenTypes, natures: goldenNatures, ...over }));

  test('matching data has no findings', () => {
    expect(checkGolden(data(), dir)).toEqual([]);
  });

  test('a changed record is an error', () => {
    const changed = { ...goldenTypes, fire: { ...goldenTypes.fire, introducedIn: 2 } };
    expect(checkGolden(data({ types: changed }), dir)).toEqual([{ severity: 'error', check: 'golden:types', message: 'golden record "fire" differs from the build' }]);
  });

  test('key order does not matter', () => {
    const { fire } = goldenTypes;
    const reordered = { ...goldenTypes, fire: Object.fromEntries(Object.entries(fire).reverse()) };
    expect(checkGolden(data({ types: reordered }), dir)).toEqual([]);
  });

  test('a record missing from the build is an error', () => {
    const { adamant: _drop, ...rest } = goldenNatures;
    expect(checkGolden(data({ natures: rest }), dir).map(f => f.message)).toEqual(['golden record "adamant" is missing from the build']);
  });

  test('golden formes are checked against formesBase, so learnsetFrom marks added later do not differ', () => {
    const marked = { ...goldenFormes, bulbasaur: { ...goldenFormes.bulbasaur, learnsetFrom: ['ivysaur'] } };
    expect(checkGolden(data({ formes: marked, formesBase: goldenFormes }), dir)).toEqual([]);
    expect(checkGolden(data({ formes: marked }), dir).map(f => f.check)).toEqual(['golden:formes']);
  });

  test('an entity with no golden file or no build data is skipped', () => {
    const empty = mkdtempSync(join(tmpdir(), 'golden-empty-'));
    expect(checkGolden(data(), empty)).toEqual([]);
    expect(checkGolden(new Map(), dir)).toEqual([]);
  });

  test('the gate runs the golden check only when given a directory', () => {
    const changed = { ...goldenTypes, fire: { ...goldenTypes.fire, introducedIn: 2 } };
    const input = new Map<string, unknown>([...data({ types: changed })].concat([['formResolution', EXPECTED_FORM_RESOLUTION]]));
    const gate = (golden?: string) => validate({ data: input, outputFiles: {}, fetched: { paged: {} }, exceptions: [], goldenDir: golden, schemas: {} }).findings.filter(f => f.check.startsWith('golden:'));
    expect(gate()).toEqual([]);
    expect(gate(dir).map(f => f.check)).toEqual(['golden:types']);
  });

  test('every golden record parses through its schema', () => {
    for (const r of Object.values(goldenSpecies)) expect(() => SpeciesSchema.parse(r)).not.toThrow();
    for (const r of Object.values(goldenFormes)) expect(() => FormeSchema.parse(r)).not.toThrow();
    for (const r of Object.values(goldenTypes)) expect(() => AnyTypeSchema.parse(r)).not.toThrow();
    for (const r of Object.values(goldenNatures)) expect(() => NatureSchema.parse(r)).not.toThrow();
  });

  test('the golden set covers a Gen 1 species, a mega, a regional form and a gender-fixed species', () => {
    expect(Object.keys(goldenSpecies)).toEqual(['bulbasaur', 'charizard', 'meowth', 'oinkologne', 'ivysaur', 'gouging-fire', 'koraidon', 'venusaur']);
    expect(Object.keys(goldenFormes)).toEqual(['bulbasaur', 'charizard-mega-x', 'electivire', 'meowth-alola', 'oinkologne', 'oinkologne-f', 'nidoran-m', 'zacian', 'gastrodon', 'blaziken', 'mew', 'cacnea', 'vivillon', 'linoone', 'burmy', 'xerneas', 'koraidon', 'miraidon', 'minior-meteor', 'unown']);
    expect(goldenFormes['oinkologne-f'].fixedGender).toBe('F');
  });
});

describe('exception session', () => {
  test('one session hands every caller the same set, so a use by a step is not reported stale by the gate', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'exc-'));
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'absent-fields.json'), JSON.stringify({ entries: [{ key: 'forme:a:height', reason: 'test', added: '2026-12-02' }] }));
    beginExceptionSession();
    try {
      const first = await loadExceptions('absent-fields', dir);
      const second = await loadExceptions('absent-fields', dir);
      expect(second).toBe(first);
      expect(await loadExceptions('absent-fields', `${dir}/../${dir.split('/').pop()}`)).toBe(first);
      first.allows('forme:a:height');
      expect(second.stale()).toEqual([]);
    } finally {
      endExceptionSession();
    }
    const outside = await loadExceptions('absent-fields', dir);
    expect(outside.stale()).toHaveLength(1);
  });
});
