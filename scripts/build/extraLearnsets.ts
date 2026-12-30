import type { Dex } from '@pkmn/dex';
import { z } from 'zod';
import type { PkhexWalkerSlot } from '../history/pkhexSource';
import type { Finding } from '../pipeline/report';
import type { ExtraRows } from './learnsets';

/**
 * `tables/za-alpha-rows.json`: the rows of `personal_za` that the za-textport forme map does not point at. `appearances` belong to a forme, as a
 * Vivillon pattern does. `ownRows` are the row a forme really has where the map points it at another. `unmapped` have no forme, and say why.
 */
export const AlphaRowsSchema = z.object({
  appearances: z.array(z.object({ forme: z.string().min(1), national: z.number().int().positive(), forms: z.array(z.number().int().min(0)).min(1) }).strict()),
  ownRows: z.array(z.object({ forme: z.string().min(1), national: z.number().int().positive(), form: z.number().int().min(0), reason: z.string().min(1) }).strict()),
  unmapped: z.array(z.object({ national: z.number().int().positive(), forms: z.array(z.number().int().min(0)).min(1), reason: z.string().min(1) }).strict()),
}).strict();
export type AlphaRows = z.infer<typeof AlphaRowsSchema>;

const err = (check: string, message: string): Finding => ({ severity: 'error', check, message });
const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const add = (rows: Map<string, Set<string>>, forme: string, move: string) => (rows.get(forme) ?? rows.set(forme, new Set()).get(forme)!).add(move);

export interface ExtraLearnsetsInput {
  dex: typeof Dex;
  /** `@pkmn` species and move IDs to pkdex IDs. */
  formeByShowdown: ReadonlyMap<string, string>;
  moveByShowdown: ReadonlyMap<string, string>;
  /** The games' move numbers to move IDs. */
  moveByNumber: ReadonlyMap<number, string>;
  /** National number to the species' default forme. */
  formeByNational: ReadonlyMap<number, string>;
  walker: readonly PkhexWalkerSlot[];
  alphaMoves: readonly { national: number; form: number; move: number }[];
  zaMap: readonly { forme: string; national: number; form: number }[];
  alphaRows: AlphaRows;
}

/** The games' move numbers to move IDs. Shadow moves are left out: Colosseum and XD number them in the range that later main series moves use. */
export function movesByNumber(moves: Readonly<Record<string, { num?: unknown; type: string }>>): Map<number, string> {
  return new Map(Object.entries(moves).flatMap(([id, m]) => (m.type !== 'shadow' && typeof m.num === 'number' ? [[m.num, id] as const] : [])));
}

/** `@pkmn` marks a Dream World move with the code `5D`. It names the generation only, so the rows go on both Generation 5 groups. */
async function dreamWorld({ dex, formeByShowdown, moveByShowdown }: ExtraLearnsetsInput, findings: Finding[]): Promise<ExtraRows> {
  const rows = new Map<string, Set<string>>();
  for (const species of dex.species.all()) {
    const { learnset } = await dex.learnsets.get(species.id);
    for (const [key, sources] of Object.entries(learnset ?? {})) {
      if (!sources.includes('5D')) continue;
      const [forme, move] = [formeByShowdown.get(species.id), moveByShowdown.get(key)];
      if (forme && move) add(rows, forme, move);
      else findings.push(err('learnset-dream-world', `Dream World move ${key} of ${species.id} has no forme or move match`));
    }
  }
  return { method: 'dream-world', versionGroups: ['black-white', 'black-2-white-2'], rows, skipsNoLearnset: true };
}

function pokewalker({ walker, formeByNational, moveByNumber }: ExtraLearnsetsInput, findings: Finding[]): ExtraRows {
  const rows = new Map<string, Set<string>>();
  for (const { species, moves } of walker) {
    const forme = formeByNational.get(species);
    for (const number of moves) {
      const move = moveByNumber.get(number);
      if (forme && move) add(rows, forme, move);
      else findings.push(err('learnset-pokewalker', `Pokéwalker slot of species ${species} with move ${number} has no forme or move match`));
    }
  }
  return { method: 'pokewalker', versionGroups: ['heartgold-soulsilver'], rows };
}

function alpha({ alphaMoves, zaMap, alphaRows, moveByNumber }: ExtraLearnsetsInput, findings: Finding[]): ExtraRows {
  const fail = (message: string) => findings.push(err('learnset-alpha', message));
  const byRow = new Map(alphaMoves.map(r => [`${r.national}:${r.form}`, r.move]));
  const own = new Map(alphaRows.ownRows.map(r => [r.forme, r]));
  const claimed = [
    ...zaMap.map(e => own.get(e.forme) ?? e),
    ...alphaRows.appearances.flatMap(a => a.forms.map(form => ({ forme: a.forme, national: a.national, form }))),
  ];
  const rows = new Map<string, Set<string>>();
  const used = new Set<string>();
  for (const { forme, national, form } of claimed) {
    const key = `${national}:${form}`;
    used.add(key);
    const number = byRow.get(key);
    if (number === undefined) continue;
    const move = moveByNumber.get(number);
    if (move) add(rows, forme, move);
    else fail(`${forme}: alpha move ${number} has no move match`);
  }
  for (const [forme, moves] of rows) if (moves.size > 1) fail(`${forme} and its appearances have different alpha moves: ${[...moves].sort(cmp).join(', ')}`);
  for (const { forme } of [...alphaRows.appearances, ...alphaRows.ownRows]) if (!zaMap.some(e => e.forme === forme)) fail(`${forme} is in the alpha table and not in the Legends: Z-A forme map`);
  const unmapped = new Set(alphaRows.unmapped.flatMap(u => u.forms.map(form => `${u.national}:${form}`)));
  for (const key of [...byRow.keys()].sort(cmp)) if (!used.has(key) && !unmapped.has(key)) fail(`personal_za row ${key} has an alpha move and no forme: add it to tables/za-alpha-rows.json`);
  for (const key of [...unmapped].sort(cmp)) if (used.has(key) || !byRow.has(key)) fail(`tables/za-alpha-rows.json lists ${key} as unmapped, and it is mapped or has no alpha move`);
  return { method: 'alpha', versionGroups: ['legends-za'], rows, exact: true, repeats: true };
}

/** The learn rows that PokeAPI does not have (restore-omitted-data ticket 011). */
export async function buildExtraLearnsets(input: ExtraLearnsetsInput): Promise<{ extraRows: ExtraRows[]; findings: Finding[] }> {
  const findings: Finding[] = [];
  return { extraRows: [await dreamWorld(input, findings), pokewalker(input, findings), alpha(input, findings)], findings };
}
