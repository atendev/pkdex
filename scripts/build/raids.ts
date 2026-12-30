import type { EventOutbreak, Raid } from '../../src/records';
import type { PkhexOutbreakRow, PkhexRaidRow } from '../history/pkhexRaids';
import type { Finding } from '../pipeline/report';
import type { PkhexLocations } from './pkhexLocations';

export interface RaidInput {
  raids: readonly PkhexRaidRow[];
  outbreaks: readonly PkhexOutbreakRow[];
  /** The forme, with the appearance where the form is one, of a PKHeX national number and form. */
  formeOf(species: number, form: number): { forme: string; appearance?: string } | undefined;
  moves: Readonly<Record<string, { num?: number }>>;
  places: PkhexLocations;
  /** Game ids in `games.json` order. */
  games: readonly string[];
}

export interface RaidBuild {
  raids: Record<string, Raid[]>;
  outbreaks: Record<string, EventOutbreak[]>;
  counts: { raids: Record<string, number>; outbreaks: Record<string, number> };
  findings: Finding[];
}

const CREAMS = ['ruby-cream', 'matcha-cream', 'mint-cream', 'lemon-cream', 'salted-cream', 'ruby-swirl', 'caramel-swirl', 'rainbow-swirl'];
/** The PKHeX (national number, form) pairs of the raid files that are an appearance of a forme. */
export const RAID_APPEARANCES: ReadonlyMap<string, { forme: string; appearance: string }> = new Map([
  ['422:1', { forme: 'shellos', appearance: 'east' }],
  ...CREAMS.map((appearance, i): [string, { forme: string; appearance: string }] => [`869:${i + 1}`, { forme: 'alcremie', appearance }]),
]);

const OUTBREAK_GAMES = ['scarlet', 'violet'];

/** Rows equal in all but their places become one row with every place, sorted into one list per forme. */
function byForme<T extends { game: string; forme: string; minLevel: number; locations?: string[] }>(rows: readonly T[], games: readonly string[]): Record<string, T[]> {
  const merged = new Map<string, T>();
  for (const row of rows) {
    const { locations, ...rest } = row;
    const key = JSON.stringify(rest);
    const before = merged.get(key);
    const places = [...new Set([...(before?.locations ?? []), ...(locations ?? [])])].sort();
    merged.set(key, (places.length > 0 ? { ...row, locations: places } : row));
  }
  const order = ([a, x]: [string, T], [b, y]: [string, T]) => games.indexOf(x.game) - games.indexOf(y.game) || x.minLevel - y.minLevel || (a < b ? -1 : 1);
  const out: Record<string, T[]> = {};
  for (const [, row] of [...merged].sort(order)) (out[row.forme] ??= []).push(row);
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1)));
}

const countByGame = (rows: Record<string, { game: string }[]>): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const { game } of Object.values(rows).flat()) out[game] = (out[game] ?? 0) + 1;
  return out;
};

export function buildRaids(input: RaidInput): RaidBuild {
  const errors = new Set<string>();
  const unjoined = new Map<string, Set<number>>();
  const moveByNum = new Map(Object.entries(input.moves).flatMap(([id, m]) => (m.num === undefined ? [] : [[m.num, id] as const])));

  const locationsOf = (game: string, numbers: readonly number[] | undefined): string[] | undefined => {
    const ids = (numbers ?? []).flatMap(number => {
      const id = input.places[game]?.[number];
      if (id === undefined) unjoined.set(game, (unjoined.get(game) ?? new Set()).add(number));
      return id ?? [];
    });
    return ids.length > 0 ? ids : undefined;
  };
  const formeOf = (species: number, form: number) => {
    const found = input.formeOf(species, form);
    if (!found) errors.add(`no forme for species ${species} form ${form}`);
    return found;
  };

  const raids: Raid[] = [];
  for (const { game, kind, species, form, map, locations, moves, ...rest } of input.raids) {
    const forme = formeOf(species, form);
    if (!forme) continue;
    const ids = moves?.map(num => moveByNum.get(num) ?? (errors.add(`unknown move ${num}`), String(num)));
    const places = locationsOf(game, locations);
    raids.push({ game, ...forme, kind, ...(map ? { map } : {}), ...(places ? { locations: places } : {}), ...rest, ...(ids ? { moves: ids } : {}) });
  }

  const outbreaks: EventOutbreak[] = [];
  for (const { species, form, locations, ...rest } of input.outbreaks) {
    const forme = formeOf(species, form);
    if (!forme) continue;
    for (const game of OUTBREAK_GAMES) {
      const places = locationsOf(game, locations);
      outbreaks.push({ game, ...forme, ...(places ? { locations: places } : {}), ...rest });
    }
  }

  if (errors.size > 0) throw new Error(`Raids build failed with ${errors.size} problem(s):\n  ${[...errors].slice(0, 40).join('\n  ')}`);

  const built = { raids: byForme(raids, input.games), outbreaks: byForme(outbreaks, input.games) };
  const findings: Finding[] = [...unjoined].map(([game, numbers]) => ({
    severity: 'report', check: 'raid-location', message: `${game}: location numbers that join to no location: ${[...numbers].sort((a, b) => a - b).join(', ')}`,
  }));
  return { ...built, counts: { raids: countByGame(built.raids), outbreaks: countByGame(built.outbreaks) }, findings };
}
