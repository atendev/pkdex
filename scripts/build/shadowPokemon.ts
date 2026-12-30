import { isDeepStrictEqual } from 'node:util';
import type { ShadowPokemon } from '../../src/records.ts';
import type { AlmarsData, AlmarsShadowPokemon } from '../history/almarsSource.ts';
import { squash } from '../history/almarsSource.ts';
import type { ShadowPokemonRow } from '../history/bulbapediaShadowPokemon.ts';
import type { PkhexShadow } from '../history/pkhexSource.ts';
import type { Finding } from '../pipeline/report';

export interface ShadowPokemonInput {
  /** Bulbapedia's List of Shadow Pokémon, which fills the records. */
  rows: readonly ShadowPokemonRow[];
  /** PKHeX's encounter entries, which every record must agree with. */
  pkhex: readonly PkhexShadow[];
  almars: AlmarsData;
  moves: Readonly<Record<string, { num?: number; type: string }>>;
  /** A move's join key, under any spelling the lists use, to its pkdex id. */
  moveId(key: string): string | undefined;
  /** `tables/pkhex-locations.json`, by game. */
  places?: Readonly<Record<string, Readonly<Record<number, string>>>>;
  /** `<game>/<species join key>/<location>` for every rematch PokeAPI lists. */
  rematches?: ReadonlySet<string>;
}

/** The Shadow Pokémon of one species, with the join key of its name so the species build can check the national number names the same Pokémon. */
export interface ShadowSpecies {
  species: string;
  records: ShadowPokemon[];
}

/**
 * Builds the Shadow Pokémon records by national number, one for each set of level, heart gauge and moves PKHeX lists (ticket 012). The build fails when Bulbapedia and PKHeX disagree on which Pokémon a game has, on a level, on a heart
 * gauge or on the four moves of the purified Pokémon. PKHeX has neither the Shadow moves nor the catch rate, so those are checked only against Almar's Guides,
 * which is the same community tier: each difference is reported and Bulbapedia's value ships.
 */
export function buildShadowPokemon({ rows, pkhex, almars, moves, moveId, places = {}, rematches = new Set() }: ShadowPokemonInput): { bySpecies: Map<number, ShadowSpecies>; findings: Finding[] } {
  const errors: string[] = [];
  const findings: Finding[] = [];
  const report = (check: string, message: string) => findings.push({ severity: 'report', check, message });
  const bySpecies = new Map<number, ShadowSpecies>();
  const seen = new Set<string>();

  for (const row of rows) {
    const at = `${row.game} ${row.species}`;
    if (seen.has(at)) errors.push(`${at} is listed twice`);
    seen.add(at);
    const id = (key: string): string => {
      const found = moveId(key);
      if (found !== undefined && moves[found]) return found;
      errors.push(`${at}: "${key}" is no pkdex move`);
      return key;
    };
    const snagged = row.moves.map(m => id(m.move));
    const shadow = row.moves.filter(m => m.shadow).length;
    if (row.moves.some((m, i) => m.shadow !== i < shadow)) errors.push(`${at}: the Shadow moves are not the first ones`);
    if (snagged.some((move, i) => moves[move] && (moves[move]!.type === 'shadow') !== row.moves[i]!.shadow)) errors.push(`${at}: a move's Shadow mark disagrees with its type`);
    if (row.purified.length < shadow) errors.push(`${at}: ${row.purified.length} purification moves for ${shadow} Shadow moves`);
    const purificationMoves = row.purified.slice(0, shadow).map(id);

    const entries = pkhex.filter(e => e.game === row.game && e.species === row.dex);
    if (entries.length === 0) {
      errors.push(`${at}: PKHeX lists no such Shadow Pokémon`);
      continue;
    }
    const numbers = (ids: readonly string[]) => ids.map(move => moves[move]?.num);
    const purified = numbers(snagged.map((move, i) => purificationMoves[i] ?? move));
    // One entry must agree on all of it. PKHeX has a second Murkrow entry with another heart gauge, so not every entry has to.
    const agrees = (e: PkhexShadow) => e.level === row.level && (e.eReader || e.heartGauge === row.heartGauge) && isDeepStrictEqual(e.moves, purified);
    const match = entries.find(agrees);
    if (!match) {
      errors.push(`${at}: level ${row.level}, heart gauge ${row.heartGauge}, purified moves ${purified.join(', ')}; PKHeX has ${entries.map(e => `level ${e.level}, gauge ${e.heartGauge}, moves ${e.moves.join(', ')}`).join(' or ')}`);
    }
    // A `pure` value past the Shadow moves is no purification move. It is accepted only as the move another of PKHeX's entries has in its place (Suicune's Hydro Pump in Deep Colosseum).
    for (const move of row.purified.slice(shadow).map(id)) {
      const num = moves[move]?.num;
      if (!entries.some(e => num !== undefined && e.moves.includes(num) && !isDeepStrictEqual(e.moves, purified))) errors.push(`${at}: ${move} is one purification move too many`);
    }

    const species = bySpecies.get(row.dex) ?? { species: row.species, records: [] };
    bySpecies.set(row.dex, species);
    if (!match) continue;
    // PKHeX writes 0 for an e-Reader gauge, so those entries share the row's.
    const setOf = (e: PkhexShadow) => JSON.stringify([e.level, e.eReader ? row.heartGauge : e.heartGauge, e.moves]);
    const sets = new Map([[setOf(match), [match]]]);
    for (const e of entries) {
      if (e === match) continue;
      sets.set(setOf(e), [...(sets.get(setOf(e)) ?? []), e]);
    }
    const nameOf = (num: number): string => {
      const found = Object.keys(moves).find(move => moves[move]!.num === num);
      if (found === undefined) errors.push(`${at}: PKHeX move ${num} is no pkdex move`);
      return found ?? String(num);
    };
    for (const [first, ...others] of sets.values()) {
      const lead = first!;
      const changed = snagged.map((move, i) => (lead.moves[i] === purified[i] ? move : nameOf(lead.moves[i]!)));
      if (snagged.some((move, i) => i < shadow && changed[i] !== move)) errors.push(`${at}: PKHeX entries differ in a move that purification replaces`);
      const numbered = [...new Set([lead, ...others].flatMap(e => e.location ?? []))];
      for (const number of numbered) if (places[row.game]?.[number] === undefined) report('shadow-pokemon-place', `${at}: location ${number} joins to no place`);
      const found = [...new Set(numbered.flatMap(number => places[row.game]?.[number] ?? []))]
        .map(location => ({ location, ...(rematches.has(`${row.game}/${row.species}/${location}`) ? { rematch: true as const } : {}) }));
      species.records.push({
        game: row.game, level: lead.level, heartGauge: lead.eReader ? row.heartGauge : lead.heartGauge, catchRate: row.catchRate, moves: changed, purificationMoves,
        ...(lead.eReader ? { eReader: true as const } : {}),
        ...(found.length > 0 ? { places: found } : {}),
      });
    }
  }

  for (const { records } of bySpecies.values()) records.sort((a, b) => a.game.localeCompare(b.game));
  for (const e of pkhex) if (!rows.some(r => r.game === e.game && r.dex === e.species)) errors.push(`${e.game} #${e.species}: PKHeX lists a Shadow Pokémon Bulbapedia does not`);
  if (errors.length > 0) throw new Error(`Shadow Pokémon build failed with ${errors.length} problem(s):\n  ${errors.slice(0, 20).join('\n  ')}`);

  for (const game of ['colosseum', 'xd'] as const) {
    for (const other of almars[game].shadowPokemon) {
      const species = [...bySpecies.values()].find(s => s.species === other.species);
      const record = species?.records.find(r => r.game === game);
      if (!record) {
        report('shadow-pokemon-almars', `${game} ${other.species}: only Almar's lists it`);
        continue;
      }
      for (const message of almarsDifferences(record, other, moveId)) report('shadow-pokemon-almars', `${game} ${other.species}: ${message}`);
    }
  }
  return { bySpecies, findings };
}

/** Where Almar's Guides differs from a record. Its Colosseum list gives the purified moves and no catch rate or heart gauge, and its XD list the snagged ones. */
function almarsDifferences(record: ShadowPokemon, other: AlmarsShadowPokemon, moveId: ShadowPokemonInput['moveId']): string[] {
  const keys = (ids: readonly string[]) => ids.map(squash);
  const listed = (names: readonly string[]) => keys(names.map(name => moveId(name) ?? name));
  const purifiedSet = record.moves.map((move, i) => record.purificationMoves[i] ?? move);
  const xd = record.game === 'xd';
  const pairs: [string, unknown, unknown][] = [
    ['level', record.level, other.level],
    ['moves', keys(xd ? record.moves : purifiedSet), listed(other.moves)],
    ...(xd ? [
      ['purification moves', keys(record.purificationMoves), listed(other.purified)],
      ['catch rate', record.catchRate, other.catchRate],
      ['heart gauge', record.heartGauge, other.heartGauge],
    ] as [string, unknown, unknown][] : []),
  ];
  return pairs.filter(([, a, b]) => !isDeepStrictEqual(a, b)).map(([what, a, b]) => `${what} ${JSON.stringify(a)}, Almar's has ${JSON.stringify(b)}`);
}
