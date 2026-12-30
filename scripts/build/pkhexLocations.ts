import { z } from 'zod';

/** `tables/pkhex-locations.json`: the pkdex location of a PKHeX location number, which each group of games numbers for itself. */
export const PkhexLocationsSchema = z.object({
  entries: z.array(z.object({ games: z.array(z.string().min(1)).min(1), locations: z.record(z.string().regex(/^\d+$/), z.string().min(1)) }).strict()),
}).strict();

export type PkhexLocations = Readonly<Record<string, Readonly<Record<number, string>>>>;

/** The table by game. The build fails on a location pkdex does not have. */
export function pkhexLocationsByGame(table: unknown, locations: ReadonlySet<string>): PkhexLocations {
  const byGame: Record<string, Record<number, string>> = {};
  for (const { games, locations: numbers } of PkhexLocationsSchema.parse(table).entries) {
    const unknown = Object.values(numbers).find(id => !locations.has(id));
    if (unknown !== undefined) throw new Error(`tables/pkhex-locations.json: ${unknown} is no location`);
    for (const game of games) {
      if (byGame[game]) throw new Error(`tables/pkhex-locations.json lists ${game} twice`);
      byGame[game] = numbers;
    }
  }
  return byGame;
}
