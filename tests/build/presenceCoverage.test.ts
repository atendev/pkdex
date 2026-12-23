import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkCoverageTable, coverageStates, PresenceCoverageTableSchema } from '../../scripts/presence/coverage';

const root = join(import.meta.dirname, '../..');
const read = (file: string): unknown => JSON.parse(readFileSync(join(root, file), 'utf-8'));
const table = PresenceCoverageTableSchema.parse(read('tables/presence-coverage.json'));
const mechanicGroups = (read('tables/mechanics.json') as { entries: { key: string }[] }).entries.map(e => e.key);
const states = coverageStates(table);

describe('tables/presence-coverage.json', () => {
  test('has one row for each of the 32 version groups', () => {
    expect(checkCoverageTable(table, mechanicGroups)).toEqual([]);
    expect(table.entries).toHaveLength(32);
  });

  test('states the cells spec section 6 and check 26 name', () => {
    for (const g of ['colosseum', 'xd']) {
      expect(states[g]).toEqual({ formes: 'not-in-sources', moves: 'partial', abilities: 'sourced', items: 'not-in-sources' });
      expect(table.entries.find(e => e.key === g)!.coverage.moves.scope).toBe('Shadow moves');
    }
    for (const g of ['mega-dimension', 'lets-go-pikachu-lets-go-eevee', 'legends-za']) expect(states[g]!.items).toBe('not-in-sources');
    expect(states['legends-arceus']!.items).toBe('partial');
    expect(table.entries.find(e => e.key === 'legends-arceus')!.coverage.items.source).toBe('pkhex');
    expect(states['brilliant-diamond-shining-pearl']).toEqual({ formes: 'sourced', moves: 'sourced', abilities: 'partial', items: 'partial' });
    expect(table.entries.find(e => e.key === 'brilliant-diamond-shining-pearl')!.coverage.abilities.source).toBe('@pkmn/sim');
    expect(states.champions).toEqual({ formes: 'sourced', moves: 'sourced', abilities: 'partial', items: 'sourced' });
    expect(table.entries.find(e => e.key === 'champions')!.coverage.abilities.source).toBe('@pkmn/mods');
    expect(states['sword-shield']!.abilities).toBe('sourced');
    expect(states['scarlet-violet']).toEqual({ formes: 'sourced', moves: 'sourced', abilities: 'sourced', items: 'sourced' });
  });

  test('every other cell is sourced', () => {
    const notSourced = Object.entries(states).flatMap(([g, row]) => Object.entries(row).filter(([, s]) => s !== 'sourced').map(([k]) => `${g}.${k}`));
    expect(notSourced.sort()).toEqual([
      'brilliant-diamond-shining-pearl.abilities', 'brilliant-diamond-shining-pearl.items', 'champions.abilities', 'colosseum.formes', 'colosseum.items', 'colosseum.moves',
      'legends-arceus.abilities', 'legends-arceus.items', 'legends-za.abilities', 'legends-za.items', 'lets-go-pikachu-lets-go-eevee.items',
      'mega-dimension.abilities', 'mega-dimension.items', 'xd.formes', 'xd.items', 'xd.moves',
    ]);
  });

  test('every Arceus drop material has a cited present entry there', () => {
    const ids = (read('tables/drop-materials.json') as { entries: { id: string }[] }).entries.map(e => e.id);
    const present = (read('exceptions/presence-unknown.json') as { entries: { key: string }[] }).entries.map(e => e.key)
      .filter(key => key.startsWith('item:') && key.endsWith(':legends-arceus:present'));
    expect(present).toEqual(ids.map(id => `item:${id}:legends-arceus:present`));
  });

  test('the abilities cell follows the abilities mechanic where a mod or no source decides it', () => {
    const mechanics = (read('tables/mechanics.json') as { entries: { key: string; mechanics: { abilities: { state: string; source?: string; check?: string } } }[] }).entries;
    for (const { key, mechanics: { abilities } } of mechanics) {
      if (abilities.state === 'not-in-sources') expect(states[key]!.abilities).toBe('not-in-sources');
      if (abilities.state === 'absent' && abilities.source === '@pkmn/mods') {
        const cell = table.entries.find(e => e.key === key)!.coverage.abilities;
        expect([key, cell.state, cell.source]).toEqual([key, 'sourced', '@pkmn/mods']);
        expect(cell.reason).toContain(abilities.check!);
      }
    }
    expect(states['lets-go-pikachu-lets-go-eevee']!.abilities).toBe('sourced');
  });

  test('rejects a partial cell without a scope, a sourced cell without a source and a missing group', () => {
    const bad = (cell: object) => PresenceCoverageTableSchema.safeParse({ entries: [{ key: 'x', coverage: { ...table.entries[0]!.coverage, moves: cell } }] }).success;
    expect(bad({ state: 'partial', source: 'pokeapi', reason: 'r', added: '2026-12-05' })).toBe(false);
    expect(bad({ state: 'sourced', reason: 'r', added: '2026-12-05' })).toBe(false);
    expect(bad({ state: 'not-in-sources', source: 'pokeapi', reason: 'r', added: '2026-12-05' })).toBe(false);
    expect(checkCoverageTable({ entries: table.entries.slice(1) }, mechanicGroups)).toEqual(['tables/presence-coverage.json has no row for version group red-green-japan']);
  });
});
