import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { MechanicsTableSchema } from '../../scripts/checks/mechanics.ts';
import { buildHeldItemCoverage, checkDroppedPokemonRows, checkHeldItemRows, HeldItemCoverageTableSchema, sortHeldItems, type HeldItemCoverageTable } from '../../scripts/build/heldItems.ts';
import { buildSpecies } from '../../scripts/build/species.ts';
import { AbilityMapSchema, FormeMapSchema, ItemMapSchema, Pret } from '../../scripts/history/pret.ts';
import type { PretData } from '../../scripts/history/pretSource.ts';
import { Serebii, SerebiiNamesSchema } from '../../scripts/history/serebii.ts';
import type { SerebiiData } from '../../scripts/history/serebiiSource.ts';
import { loadCrosswalk } from '../../scripts/ids/crosswalk.ts';
import type { Finding } from '../../scripts/pipeline/report.ts';
import type { RawGameVersion, RawPokemonForm, RawPokemonSupplement, RawSpeciesTraits } from '../../scripts/pipeline/rawTypes.ts';

const fixture = <T>(name: string): T => JSON.parse(gunzipSync(readFileSync(`tests/fixtures/pipeline/${name}.json.gz`)).toString('utf-8')) as T;
const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'));

const rawGames = fixture<RawGameVersion[]>('games');
const pokemonRows = fixture<RawPokemonSupplement[]>('species');
const table = HeldItemCoverageTableSchema.parse(json('tables/held-item-coverage.json'));
const mechanics = MechanicsTableSchema.parse(json('tables/mechanics.json'));
const pret = new Pret(
  fixture<PretData>('pret'),
  FormeMapSchema.parse(json('tables/pret-formes.json')),
  ItemMapSchema.parse(json('tables/pret-items.json')),
  AbilityMapSchema.parse(json('tables/pret-abilities.json')),
);

const built = await buildSpecies({
  pokemonRows,
  formRows: fixture<RawPokemonForm[]>('pokemonForms'),
  traitRows: fixture<RawSpeciesTraits[]>('speciesTraits'),
  itemNames: fixture<{ name: string }[]>('items').map(i => i.name),
  rawGames,
  pret,
  serebii: new Serebii(fixture<SerebiiData>('serebii'), SerebiiNamesSchema.parse(json('tables/serebii-names.json')), []),
  crosswalk: await loadCrosswalk('crosswalk/crosswalk.json'),
  kinds: json('tables/forme-kinds.json'),
  triggers: json('tables/forme-triggers.json'),
  fixedGenderExceptions: { allows: key => key === 'oinkologne-f' },
});
const rowsPerGame: Record<string, number> = {};
for (const f of Object.values(built.formes)) for (const h of f.heldItems ?? []) rowsPerGame[h.game] = (rowsPerGame[h.game] ?? 0) + 1;
const coverage = (over: { table?: HeldItemCoverageTable; rowsPerGame?: Record<string, number>; mechanics?: typeof mechanics } = {}) =>
  buildHeldItemCoverage({ table: over.table ?? table, rawGames, rowsPerGame: over.rowsPerGame ?? rowsPerGame, mechanics: over.mechanics ?? mechanics });
const errors = (r: { findings: Finding[] }) => r.findings.filter(f => f.severity === 'error');
const withGame = (game: string, change: Partial<HeldItemCoverageTable['games'][number]>): HeldItemCoverageTable =>
  ({ games: table.games.map(g => (g.game === game ? { ...g, ...change } : g)) }) as HeldItemCoverageTable;

describe('held item rows', () => {
  test('the source facts hold', () => {
    const formes = Object.values(built.formes).filter(f => f.heldItems);
    expect(pokemonRows.reduce((n, r) => n + r.pokemonitems.length, 0)).toBe(5448);
    expect(new Set(formes.flatMap(f => f.heldItems!.map(h => h.item))).size).toBeGreaterThan(100);
    expect(pokemonRows.filter(r => r.pokemonitems.length > 0).length).toBe(452);
    expect(new Set(pokemonRows.flatMap(r => r.pokemonitems.map(h => h.item.name))).size).toBe(119);
    expect(rowsPerGame.colosseum).toBe(14);
    expect(rowsPerGame.xd).toBe(21);
  });

  test('no check fails on the real data', () => {
    expect(built.heldItemFindings.filter(f => f.severity === 'error')).toEqual([]);
  });

  test('Diamond and Pearl differ by Electirizer 50 and 5 on electivire', () => {
    const rows = built.formes.electivire!.heldItems!;
    const of = (game: string) => rows.filter(h => h.game === game && h.item === 'electirizer').map(h => h.rarity);
    expect(of('diamond')).toEqual([50]);
    expect(of('pearl')).toEqual([5]);
    const key = (game: string) => new Set(Object.entries(built.formes).flatMap(([id, f]) => (f.heldItems ?? []).filter(h => h.game === game).map(h => `${id}:${h.item}:${h.rarity}`)));
    const [d, p] = [key('diamond'), key('pearl')];
    expect([...d].filter(x => !p.has(x)).sort()).toEqual(['electabuzz:electirizer:50', 'electivire:electirizer:50', 'elekid:electirizer:50', 'magby:magmarizer:5', 'magmar:magmarizer:5', 'magmortar:magmarizer:5']);
    expect([...p].filter(x => !d.has(x)).sort()).toEqual(['electabuzz:electirizer:5', 'electivire:electirizer:5', 'elekid:electirizer:5', 'magby:magmarizer:50', 'magmar:magmarizer:50', 'magmortar:magmarizer:50']);
  });

  test('rows are sorted by game order, then item ID', () => {
    const order = new Map([...rawGames].sort((a, b) => a.versiongroup.order - b.versiongroup.order || a.id - b.id).map((g, i) => [g.name, i]));
    for (const f of Object.values(built.formes)) {
      const rows = f.heldItems ?? [];
      expect(rows).toEqual(sortHeldItems(rows, order));
    }
  });

  test('the six Minior colours are counted as carried, 24 rows', () => {
    const note = built.heldItemFindings.find(f => f.check === 'held-item-dropped-pokemon' && f.severity === 'report');
    expect(note?.message.startsWith('24 held item rows on 6 dropped PokeAPI Pokémon')).toBe(true);
  });

  test('mapped items are counted in the report', () => {
    expect(built.heldItemFindings.some(f => f.check === 'held-item-mapped' && f.message.includes('pretty-wing to pretty-feather'))).toBe(true);
  });

  describe('check 71', () => {
    const games = new Set(['sun', 'moon']);
    test('a duplicate, a rarity outside 1 to 100 and a sum above 100', () => {
      expect(checkHeldItemRows('x', [{ item: 'a', game: 'sun', rarity: 50 }, { item: 'a', game: 'sun', rarity: 5 }], games).some(f => f.message.includes('twice'))).toBe(true);
      expect(checkHeldItemRows('x', [{ item: 'a', game: 'sun', rarity: 0 }], games)).toHaveLength(1);
      expect(checkHeldItemRows('x', [{ item: 'a', game: 'sun', rarity: 101 }], games).length).toBeGreaterThan(0);
      expect(checkHeldItemRows('x', [{ item: 'a', game: 'sun', rarity: 60 }, { item: 'b', game: 'sun', rarity: 50 }], games).some(f => f.message.includes('sum to 110'))).toBe(true);
      expect(checkHeldItemRows('x', [{ item: 'a', game: 'sun', rarity: 50 }, { item: 'b', game: 'moon', rarity: 100 }], games)).toEqual([]);
    });
    test('an unknown game', () => {
      expect(checkHeldItemRows('x', [{ item: 'a', game: 'nope', rarity: 5 }], games)).toHaveLength(1);
    });
  });

  describe('check 72', () => {
    test('an item that resolves to nothing fails the build', async () => {
      const bad = pokemonRows.map(r => (r.name === 'pikachu' ? { ...r, pokemonitems: [{ rarity: 5, item: { name: 'not-an-item' }, version: { name: 'sun' } }] } : r));
      const result = await buildSpecies({ ...(await inputWith(bad)) });
      expect(result.heldItemFindings.some(f => f.severity === 'error' && f.check === 'held-item-resolution' && f.message.includes('not-an-item'))).toBe(true);
    });
  });

  describe('check 73', () => {
    const kept = new Map([['minior', [{ item: 'star-piece', game: 'sun', rarity: 5 }]]]);
    const resolve = (name: string) => name;
    test('a dropped row matched by a kept forme passes and is counted', () => {
      const r = checkDroppedPokemonRows([{ name: 'minior-blue-meteor', species: 'minior', rows: [{ item: 'star-piece', game: 'sun', rarity: 5 }] }], kept, resolve);
      expect(r.findings).toEqual([]);
      expect(r.carried).toBe(1);
    });
    test('a different rarity, game or species fails', () => {
      for (const row of [{ item: 'star-piece', game: 'sun', rarity: 50 }, { item: 'star-piece', game: 'moon', rarity: 5 }, { item: 'nugget', game: 'sun', rarity: 5 }]) {
        expect(checkDroppedPokemonRows([{ name: 'minior-blue-meteor', species: 'minior', rows: [row] }], kept, resolve).findings).toHaveLength(1);
      }
      expect(checkDroppedPokemonRows([{ name: 'x', species: undefined, rows: [{ item: 'star-piece', game: 'sun', rarity: 5 }] }], kept, resolve).findings).toHaveLength(1);
    });
    test('an item that does not resolve fails', () => {
      expect(checkDroppedPokemonRows([{ name: 'minior-blue-meteor', species: 'minior', rows: [{ item: 'star-piece', game: 'sun', rarity: 5 }] }], kept, () => undefined).findings).toHaveLength(1);
    });
  });
});

async function inputWith(rows: RawPokemonSupplement[]) {
  return {
    pokemonRows: rows,
    formRows: fixture<RawPokemonForm[]>('pokemonForms'),
    traitRows: fixture<RawSpeciesTraits[]>('speciesTraits'),
    itemNames: fixture<{ name: string }[]>('items').map(i => i.name),
    rawGames,
    crosswalk: await loadCrosswalk('crosswalk/crosswalk.json'),
    kinds: json('tables/forme-kinds.json'),
    triggers: json('tables/forme-triggers.json'),
    fixedGenderExceptions: { allows: (key: string) => key === 'oinkologne-f' },
  };
}

describe('held item coverage', () => {
  const result = coverage();

  test('counts 33 present, 9 absent, 11 not-in-sources over 53 games', () => {
    expect(errors(result)).toEqual([]);
    const statuses = Object.values(result.coverage).map(c => c.status);
    expect(statuses).toHaveLength(53);
    expect(['present', 'absent', 'not-in-sources'].map(s => statuses.filter(x => x === s).length)).toEqual([33, 9, 11]);
    expect(Object.entries(result.coverage).filter(([, c]) => c.status === 'absent').map(([g]) => g).sort()).toEqual(['blue', 'blue-japan', 'green-japan', 'legends-arceus', 'lets-go-eevee', 'lets-go-pikachu', 'red', 'red-japan', 'yellow']);
  });

  test('Sword and Shield hold Serebii rows, and the two DLC packs stay without (ticket 115)', () => {
    expect(rowsPerGame.sword).toBe(226);
    expect(rowsPerGame.shield).toBe(226);
    expect(result.coverage.sword!.status).toBe('present');
    expect(result.coverage.sword!.notes![0]!.cite).toBe('https://www.serebii.net/swordshield/holditems.shtml');
    for (const game of ['the-isle-of-armor-sword', 'the-isle-of-armor-shield', 'the-crown-tundra-sword', 'the-crown-tundra-shield']) {
      expect(result.coverage[game]!.status).toBe('not-in-sources');
      expect(rowsPerGame[game] ?? 0).toBe(0);
    }
    expect(table.games.find(g => g.game === 'sword')).toMatchObject({ status: 'present', source: 'serebii:wild-held-items' });
  });

  test('Colosseum and XD notes cite only PokeAPI', () => {
    for (const game of ['colosseum', 'xd']) {
      const notes = result.coverage[game]!.notes!;
      expect(notes).toHaveLength(1);
      expect(notes[0]!.cite).toBe('PokeAPI pokemonitem');
      expect(notes[0]!.note).toContain('rarity 100');
    }
    expect(result.coverage.emerald!.notes).toBeUndefined();
  });

  test('check 68: a missing, duplicate or unknown row', () => {
    expect(errors(coverage({ table: { games: table.games.slice(1) } })).some(f => f.message.includes('no row for red-japan'))).toBe(true);
    expect(errors(coverage({ table: { games: [...table.games, table.games[0]!] } })).some(f => f.message.includes('twice'))).toBe(true);
    expect(errors(coverage({ table: { games: [...table.games, { ...table.games[0]!, game: 'not-a-game' }] } })).some(f => f.message.includes('not a PokeAPI version'))).toBe(true);
  });

  test('check 69: rows only in present games, and every present game has one', () => {
    expect(errors(coverage({ table: withGame('emerald', { status: 'not-in-sources', source: 'sources-checked', reason: 'x' } as never) })).some(f => f.check === 'held-item-coverage-present')).toBe(true);
    expect(errors(coverage({ rowsPerGame: { ...rowsPerGame, 'the-isle-of-armor-sword': 1 } })).some(f => f.check === 'held-item-coverage-present' && f.message.includes('the-isle-of-armor-sword'))).toBe(true);
    expect(errors(coverage({ rowsPerGame: { ...rowsPerGame, emerald: 0 } })).some(f => f.check === 'held-item-coverage-present' && f.message.includes('emerald'))).toBe(true);
  });

  test('check 70: absent exactly when the group mechanics say so, naming both files', () => {
    const flipped = errors(coverage({ table: withGame('gold', { status: 'absent', source: 'mechanics', reason: 'x' } as never) }));
    const message = flipped.find(f => f.check === 'held-item-coverage-mechanics')!.message;
    expect(message).toContain('tables/held-item-coverage.json');
    expect(message).toContain('tables/mechanics.json');
    const mech = structuredClone(mechanics);
    mech.entries.find(e => e.key === 'yellow')!.mechanics.heldItems.state = 'present';
    expect(errors(coverage({ mechanics: mech })).some(f => f.check === 'held-item-coverage-mechanics' && f.message.includes('yellow'))).toBe(true);
  });

  test('one status per version group', () => {
    const split = errors(coverage({ table: withGame('red', { status: 'not-in-sources', source: 'sources-checked', reason: 'x' } as never) }));
    expect(split.some(f => f.check === 'held-item-coverage-group' && f.message.includes('red-blue'))).toBe(true);
    const sun = errors(coverage({ table: withGame('moon', { status: 'not-in-sources', source: 'sources-checked', reason: 'x' } as never), rowsPerGame: { ...rowsPerGame, moon: 0 } }));
    expect(sun.some(f => f.check === 'held-item-coverage-group' && f.message.includes('sun-moon'))).toBe(true);
  });

  test('the table schema requires a reason unless present', () => {
    expect(HeldItemCoverageTableSchema.safeParse({ games: [{ game: 'gold', status: 'not-in-sources', source: 'sources-checked', added: '2026-12-05' }] }).success).toBe(false);
    expect(HeldItemCoverageTableSchema.safeParse({ games: [{ game: 'ruby', status: 'present', source: 'pokeapi:pokemonitem', added: '2026-12-05' }] }).success).toBe(true);
  });
});
