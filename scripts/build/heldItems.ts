import { z } from 'zod';
import type { MechanicsTable } from '../checks/mechanics.ts';
import type { Finding } from '../pipeline/report';
import type { RawGameVersion } from '../pipeline/rawTypes';
import type { Game } from '../schema/index.ts';

const Note = z.object({ note: z.string().min(1), cite: z.string().min(1) }).strict();
const Added = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const row = <S extends string, Src extends string>(status: S, source: Src) => ({ game: z.string().min(1), status: z.literal(status), source: z.literal(source), notes: z.array(Note).optional(), added: Added });

/** The curated held item coverage record (`tables/held-item-coverage.json`, spec 8). */
export const HeldItemCoverageTableSchema = z.object({
  games: z.array(z.discriminatedUnion('status', [
    z.object({ ...row('present', 'pokeapi:pokemonitem'), source: z.enum(['pokeapi:pokemonitem', 'pret:base-stats', 'serebii:wild-held-items']), reason: z.string().min(1).optional() }).strict(),
    z.object({ ...row('absent', 'mechanics'), reason: z.string().min(1) }).strict(),
    z.object({ ...row('not-in-sources', 'sources-checked'), reason: z.string().min(1) }).strict(),
  ])),
}).strict();
export type HeldItemCoverageTable = z.infer<typeof HeldItemCoverageTableSchema>;

export type HeldItemCoverage = Game['heldItemCoverage'];

export interface HeldItemCoverageInput {
  table: HeldItemCoverageTable;
  rawGames: readonly RawGameVersion[];
  /** Held item rows each game carries across every forme. */
  rowsPerGame: Readonly<Record<string, number>>;
  mechanics: MechanicsTable;
}

export interface HeldItemCoverageResult {
  /** Game ID → its `heldItemCoverage`. */
  coverage: Record<string, HeldItemCoverage>;
  findings: Finding[];
}

const byString = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Game ID → its place in game order: version group order, then PokeAPI version id. */
export function gameOrder(rawGames: readonly RawGameVersion[]): Map<string, number> {
  const sorted = [...rawGames].sort((a, b) => a.versiongroup.order - b.versiongroup.order || a.id - b.id);
  return new Map(sorted.map((g, i) => [g.name, i]));
}

/** Builds each game's `heldItemCoverage` and runs the table checks (spec 8, Appendix A rows 68 to 70, spec 12.3 check 1). */
export function buildHeldItemCoverage(input: HeldItemCoverageInput): HeldItemCoverageResult {
  const findings: Finding[] = [];
  const error = (check: string, message: string) => findings.push({ severity: 'error', check, message });
  const games = new Map(input.rawGames.map(g => [g.name, g]));
  const table = new Map<string, HeldItemCoverageTable['games'][number]>();
  for (const entry of input.table.games) {
    if (table.has(entry.game)) error('held-item-coverage-rows', `tables/held-item-coverage.json lists ${entry.game} twice`);
    table.set(entry.game, entry);
    if (!games.has(entry.game)) error('held-item-coverage-rows', `tables/held-item-coverage.json lists ${entry.game}, which is not a PokeAPI version`);
  }
  const mechanics = new Map(input.mechanics.entries.map(e => [e.key, e.mechanics.heldItems.state]));

  const coverage: Record<string, HeldItemCoverage> = {};
  const groupStatus = new Map<string, Map<string, string[]>>();
  const gamesInOrder = [...input.rawGames].sort((a, b) => a.versiongroup.order - b.versiongroup.order || a.id - b.id);
  for (const g of gamesInOrder) {
    const entry = table.get(g.name);
    if (!entry) { error('held-item-coverage-rows', `tables/held-item-coverage.json has no row for ${g.name}`); continue; }
    const count = input.rowsPerGame[g.name] ?? 0;
    if (entry.status === 'present' && count === 0) error('held-item-coverage-present', `${g.name} is present in tables/held-item-coverage.json but has no held item rows`);
    if (entry.status !== 'present' && count > 0) error('held-item-coverage-present', `${g.name} is ${entry.status} in tables/held-item-coverage.json but has ${count} held item rows`);
    const group = g.versiongroup.name;
    const state = mechanics.get(group);
    if (state === undefined) error('held-item-coverage-mechanics', `tables/mechanics.json has no row for version group ${group}, which holds ${g.name} in tables/held-item-coverage.json`);
    else if ((entry.status === 'absent') !== (state === 'absent')) {
      error('held-item-coverage-mechanics', `${g.name} is ${entry.status} in tables/held-item-coverage.json but its group ${group} has heldItems ${state} in tables/mechanics.json. Neither file overrides the other`);
    }
    const byStatus = groupStatus.get(group) ?? new Map<string, string[]>();
    byStatus.set(entry.status, [...(byStatus.get(entry.status) ?? []), g.name]);
    groupStatus.set(group, byStatus);
    coverage[g.name] = { status: entry.status, ...(entry.notes && entry.notes.length > 0 ? { notes: entry.notes } : {}) };
  }
  for (const [group, byStatus] of groupStatus) {
    if (byStatus.size > 1) error('held-item-coverage-group', `games of version group ${group} have different held item coverage: ${[...byStatus].map(([s, names]) => `${s} (${names.join(', ')})`).join('; ')}`);
  }
  return { coverage, findings };
}

export interface HeldItemRow {
  item: string;
  game: string;
  rarity: number;
}

/** Orders rows by game order, then item ID. A game outside the order sorts last. */
export function sortHeldItems(rows: readonly HeldItemRow[], order: ReadonlyMap<string, number>): HeldItemRow[] {
  const at = (game: string) => order.get(game) ?? Number.MAX_SAFE_INTEGER;
  return [...rows].sort((a, b) => at(a.game) - at(b.game) || byString(a.game, b.game) || byString(a.item, b.item));
}

/** Check 71: after resolution (forme, item, game) is unique, rarity is an integer from 1 to 100 and a forme's rarities in one game sum to at most 100. */
export function checkHeldItemRows(formeId: string, rows: readonly HeldItemRow[], games: ReadonlySet<string>): Finding[] {
  const findings: Finding[] = [];
  const error = (message: string) => findings.push({ severity: 'error', check: 'held-item-rows', message });
  const seen = new Set<string>();
  const sums = new Map<string, number>();
  for (const r of rows) {
    const key = `${r.item}/${r.game}`;
    if (seen.has(key)) error(`forme ${formeId}: held item ${r.item} appears twice in ${r.game}`);
    seen.add(key);
    if (!games.has(r.game)) error(`forme ${formeId}: held item ${r.item} names ${r.game}, which is not a PokeAPI version`);
    if (!Number.isInteger(r.rarity) || r.rarity < 1 || r.rarity > 100) error(`forme ${formeId}: held item ${r.item} in ${r.game} has rarity ${r.rarity}, outside 1 to 100`);
    sums.set(r.game, (sums.get(r.game) ?? 0) + r.rarity);
  }
  for (const [game, sum] of sums) if (sum > 100) error(`forme ${formeId}: held item rarities in ${game} sum to ${sum}, above 100`);
  return findings;
}

export interface DroppedPokemonRows {
  /** Rows kept on a PokeAPI Pokémon the crosswalk drops, matched by a kept forme of the same species. */
  carried: number;
  pokemon: string[];
  findings: Finding[];
}

/**
 * Check 73: rows on a PokeAPI Pokémon the crosswalk does not keep pass only when the same item, game and rarity sit on a kept forme of its species.
 * `resolve` gives the item ID for a PokeAPI item name, or undefined when it is dropped or unresolved.
 */
export function checkDroppedPokemonRows(
  dropped: readonly { name: string; species: string | undefined; rows: readonly { item: string; game: string; rarity: number }[] }[],
  keptBySpecies: ReadonlyMap<string, readonly HeldItemRow[]>,
  resolve: (name: string) => string | undefined,
): DroppedPokemonRows {
  const findings: Finding[] = [];
  const pokemon: string[] = [];
  let carried = 0;
  for (const d of dropped) {
    if (d.rows.length === 0) continue;
    pokemon.push(d.name);
    const kept = d.species === undefined ? [] : keptBySpecies.get(d.species) ?? [];
    for (const r of d.rows) {
      const id = resolve(r.item);
      if (id !== undefined && kept.some(k => k.item === id && k.game === r.game && k.rarity === r.rarity)) carried++;
      else findings.push({ severity: 'error', check: 'held-item-dropped-pokemon', message: `PokeAPI Pokémon ${d.name} is not kept and its held item ${r.item} in ${r.game} (rarity ${r.rarity}) sits on no kept forme of its species` });
    }
  }
  return { carried, pokemon, findings };
}
