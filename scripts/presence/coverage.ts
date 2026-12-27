import { z } from 'zod';
import { PRESENCE_KINDS, type PresenceCoverage } from '../schema/world.ts';

export const PRESENCE_SOURCES = ['@pkmn/data', '@pkmn/mods', '@pkmn/sim', 'smogon/pokemon-showdown', 'pokeapi', 'pkhex', 'xd-code'] as const;

const cell = z.object({
  state: z.enum(['sourced', 'partial', 'not-in-sources']),
  source: z.enum(PRESENCE_SOURCES).optional(),
  /** What a `partial` kind covers. Entities outside it read `unknown`. */
  scope: z.string().min(1).optional(),
  reason: z.string().min(1),
  added: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
}).strict().superRefine((c, ctx) => {
  if (c.state !== 'not-in-sources' && !c.source) ctx.addIssue({ code: 'custom', message: 'a sourced or partial cell names its source' });
  if (c.state === 'not-in-sources' && c.source) ctx.addIssue({ code: 'custom', message: 'a not-in-sources cell names no source' });
  if (c.state === 'partial' && !c.scope) ctx.addIssue({ code: 'custom', message: 'a partial cell carries a scope note' });
  if (c.state !== 'partial' && c.scope) ctx.addIssue({ code: 'custom', message: 'only a partial cell carries a scope note' });
});

export const PresenceCoverageTableSchema = z.object({
  entries: z.array(z.object({
    key: z.string().min(1),
    coverage: z.object({ formes: cell, moves: cell, abilities: cell, items: cell }).strict(),
  }).strict()),
}).strict();

export type PresenceCoverageTable = z.infer<typeof PresenceCoverageTableSchema>;

/** Each version group's coverage states, without their citations (spec 10.2). */
export function coverageStates(table: PresenceCoverageTable): Record<string, PresenceCoverage> {
  return Object.fromEntries(table.entries.map(e => [e.key, Object.fromEntries(PRESENCE_KINDS.map(k => [k, e.coverage[k].state])) as PresenceCoverage]));
}

/** Failures of the coverage table against the version groups the build writes. One per problem. */
export function checkCoverageTable(table: PresenceCoverageTable, groups: readonly string[]): string[] {
  const out: string[] = [];
  const keys = table.entries.map(e => e.key);
  for (const g of groups) if (!keys.includes(g)) out.push(`tables/presence-coverage.json has no row for version group ${g}`);
  for (const k of keys) if (!groups.includes(k)) out.push(`tables/presence-coverage.json row ${k} is not a version group`);
  for (const k of keys.filter((k, i) => keys.indexOf(k) !== i)) out.push(`tables/presence-coverage.json lists ${k} twice`);
  return out;
}
