import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { z } from 'zod';
import { evolutionAt, presenceIn, type PresenceRoster } from '../../src/evolutionStatus.ts';
import { applyOverlay, type History } from '../../src/overlay.ts';
import type { Evolution } from '../../src/records.ts';
import type { Finding } from '../pipeline/report';
import { HISTORY_OUTPUTS } from './history';

const FactSchema = z.strictObject({
  kind: z.string().min(1),
  id: z.string().min(1),
  vg: z.string(),
  path: z.string().min(1),
  expected: z.unknown().refine(v => v !== undefined, 'expected is required'),
  cite: z.string().trim().min(1, 'cite must name the source'),
});
export const FactsSchema = z.array(FactSchema);
export type HistoryFact = z.infer<typeof FactSchema>;

const CHECK = 'history:facts';
const error = (message: string): Finding => ({ severity: 'error', check: CHECK, message });
const OUTPUT_OF_KIND = new Map(Object.entries(HISTORY_OUTPUTS).map(([output, info]) => [info.kind, output]));

const walk = (value: unknown, path: string): unknown =>
  path.split('.').reduce<unknown>((at, key) => (at !== null && typeof at === 'object' && Object.hasOwn(at, key) ? (at as Record<string, unknown>)[key] : undefined), value);

const EVOLUTION_KIND = 'evolution';
const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object';
const valuesOf = (v: unknown): unknown[] => (Array.isArray(v) ? v : isRecord(v) ? Object.values(v) : []);

/**
 * What an `evolution` fact reads: the edge `<from>><to>` in one group. `status` and `methods` come from `evolutionAt`; `recorded` lists the events of the
 * methods PokeAPI recorded there. Returns the reason it cannot be read, as a string, when the edge or the group is missing.
 */
function evolutionView(data: ReadonlyMap<string, unknown>, fact: HistoryFact): { status: string; methods: { event: string; recorded: boolean; isDefault: boolean }[]; recorded: string[] } | string {
  if (fact.vg === '') return 'an evolution fact needs a version group';
  const [fromId, toId, ...extra] = fact.id.split('>');
  if (!fromId || !toId || extra.length > 0) return 'an evolution ID reads <from>><to>';
  const group = valuesOf(data.get('versionGroups')).find(g => isRecord(g) && g.id === fact.vg);
  if (!isRecord(group) || !isRecord(group.mechanics)) return `"${fact.vg}" is not a version group with mechanics`;
  const edge = valuesOf(data.get('evolutions'))
    .flatMap(chain => (isRecord(chain) ? valuesOf(chain.evolutions) : []))
    .find((e): e is Evolution => isRecord(e) && isRecord(e.from) && isRecord(e.to) && e.from.forme === fromId && e.to.forme === toId);
  if (edge === undefined) return 'the record is missing from the build';
  const presence = data.get('presence');
  const roster = isRecord(presence) && isRecord(presence[fact.vg]) ? (presence[fact.vg] as { formes?: PresenceRoster }).formes : undefined;
  const at = evolutionAt(edge, {
    mechanic: group.mechanics.evolution as 'present' | 'absent' | 'not-in-sources',
    from: presenceIn(roster, fromId),
    to: presenceIn(roster, toId),
    group: fact.vg,
  });
  return {
    status: at.status,
    methods: at.methods.map(m => ({ event: m.method.event, recorded: m.recorded, isDefault: m.method.isDefault })),
    recorded: at.methods.filter(m => m.recorded).map(m => m.method.event),
  };
}

/** Facts that hold today, resolved through `applyOverlay`. An empty `vg` reads the snapshot. An `evolution` fact reads the per-group edge view (`evolutionAt`). */
export function checkFacts(data: ReadonlyMap<string, unknown>, facts: readonly HistoryFact[]): Finding[] {
  const out: Finding[] = [];
  for (const fact of facts) {
    const label = `${fact.kind} "${fact.id}" in ${fact.vg || 'the snapshot'} at ${fact.path}`;
    if (fact.kind === EVOLUTION_KIND) {
      const view = evolutionView(data, fact);
      if (typeof view === 'string') {
        out.push(error(`${label}: ${view}`));
        continue;
      }
      const actual = walk(view, fact.path);
      if (!isDeepStrictEqual(actual, fact.expected)) out.push(error(`${label}: expected ${JSON.stringify(fact.expected)}, the build gives ${JSON.stringify(actual) ?? 'nothing'}`));
      continue;
    }
    const output = OUTPUT_OF_KIND.get(fact.kind);
    if (output === undefined) {
      out.push(error(`${label}: unknown kind "${fact.kind}"`));
      continue;
    }
    const groups = data.get('versionGroups');
    if (fact.vg !== '' && Array.isArray(groups) && !groups.some(g => (g as { id?: unknown } | null)?.id === fact.vg)) {
      out.push(error(`${label}: "${fact.vg}" is not a version group`));
      continue;
    }
    const rows = data.get(output);
    const row =
      Array.isArray(rows) ? rows.find(r => (r as { id?: unknown } | null)?.id === fact.id)
      : rows !== null && typeof rows === 'object' && Object.hasOwn(rows, fact.id) ? (rows as Record<string, unknown>)[fact.id]
      : undefined;
    if (row === undefined) {
      out.push(error(`${label}: the record is missing from the build`));
      continue;
    }
    const actual = walk(applyOverlay(row as { history?: History }, fact.vg), fact.path);
    if (!isDeepStrictEqual(actual, fact.expected)) out.push(error(`${label}: expected ${JSON.stringify(fact.expected)}, the build gives ${JSON.stringify(actual) ?? 'nothing'}`));
  }
  return out;
}

/** Reads `history-facts.json` from the golden directory and checks it. A directory without the file is skipped, as for the other golden files. */
export function checkHistoryFacts(data: ReadonlyMap<string, unknown>, goldenDir: string): Finding[] {
  const path = join(goldenDir, 'history-facts.json');
  if (!existsSync(path)) return [];
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    return [error(`history-facts.json is not valid JSON: ${(e as Error).message}`)];
  }
  const parsed = FactsSchema.safeParse(raw);
  if (!parsed.success) return parsed.error.issues.map(i => error(`history-facts.json ${i.path.join('.') || '(root)'}: ${i.message}`));
  return checkFacts(data, parsed.data);
}
