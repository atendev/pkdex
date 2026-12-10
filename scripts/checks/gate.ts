import type { Absence, FormResolutionCounts } from '../build/species';
import { checkIntegrity, type Dataset } from '../ids/integrity.ts';
import type { BuildManifest } from '../pipeline/manifest';
import type { ExceptionSet } from '../pipeline/exceptions';
import type { Finding } from '../pipeline/report';
import type { FetchedSources } from '../pipeline/sources';
import { decodeLearnsetFile, type LearnsetFile } from '../schema/learnset.ts';
import { checkCore } from './core';
import { checkEvolutionAbsence, checkEvolutions } from './evolutions';
import { checkGolden } from './golden';
import { checkHistory } from './history';
import { checkHistoryFacts } from './historyFacts';
import { checkPokedexEntries } from './pokedex';
import { checkSchemas, OUTPUT_SCHEMAS, type SchemaBinding } from './schema';
import { checkStaleExceptions } from './stale';
import { checkTags } from './tags';

/** The entity name for the shrink check's exceptions file `exceptions/shrink-acceptance.json`. */
export const SHRINK_CHECK = 'shrink-acceptance';

export const entityCount = (value: unknown): number =>
  Array.isArray(value) ? value.length : Object.keys(value as Record<string, unknown>).length;

export interface GateInput {
  data: ReadonlyMap<string, unknown>;
  outputFiles: Readonly<Record<string, string>>;
  /** Outputs that may be empty. */
  emptyAllowed?: ReadonlySet<string>;
  fetched: FetchedSources;
  exceptions: readonly ExceptionSet[];
  goldenDir?: string;
  schemas?: Readonly<Record<string, SchemaBinding>>;
  /** The record counts of this build, including the extras a step adds. */
  entities?: Readonly<Record<string, number>>;
  /** The last build manifest. `null` skips the shrink check. */
  previous?: BuildManifest | null;
  allowShrink?: boolean;
}

export interface GateResult {
  findings: Finding[];
  /** Schema-parsed outputs. The writer serializes these so keys come out in schema order (spec 12.2). */
  parsed: Map<string, unknown>;
}

const setOf = (exceptions: readonly ExceptionSet[], check: string) => exceptions.find(set => set.check === check);

/** Spec 12.3 check 6: an entity whose record count dropped fails unless `--allow-shrink` or an acceptance entry `<entity>:<delta>` covers it. */
export function checkShrink(
  previous: BuildManifest,
  entities: Readonly<Record<string, number>>,
  allowShrink: boolean,
  acceptance: ExceptionSet | undefined,
): Finding[] {
  const out: Finding[] = [];
  for (const entity of Object.keys(previous.entities).sort()) {
    const before = previous.entities[entity]!;
    const after = entities[entity] ?? 0;
    if (after >= before) continue;
    const delta = after - before;
    if (allowShrink || acceptance?.allows(`${entity}:${delta}`)) continue;
    out.push({ severity: 'error', check: 'shrink', message: `${entity} shrank from ${before} to ${after} (${delta}) and no shrink-acceptance entry "${entity}:${delta}" covers it` });
  }
  return out;
}

/** Spec 5.6 over the in-memory model. Skipped until every table it reads exists. */
function integrityOf(data: ReadonlyMap<string, unknown>): Finding[] {
  const table = (name: string) => data.get(name) as Record<string, never> | undefined;
  const names = ['species', 'formes', 'moves', 'abilities', 'items', 'types', 'natures', 'learnsets', 'evolutions', 'pokedexes', 'locations', 'locationAreas', 'games'];
  if (names.some(n => table(n) === undefined) || !Array.isArray(data.get('rawGames'))) return [];
  const rows = (name: string) => Object.values(table(name)!);
  const groups = new Set((data.get('rawGames') as { versiongroup: { name: string } }[]).map(g => g.versiongroup.name));
  const dataset = {
    species: rows('species'), formes: rows('formes'), moves: rows('moves'), abilities: rows('abilities'), items: rows('items'),
    types: rows('types'), natures: rows('natures'), chains: rows('evolutions'), pokedexes: rows('pokedexes'),
    locations: rows('locations'), locationAreas: rows('locationAreas'), games: rows('games'),
    learnsets: Object.entries(table('learnsets')!).map(([forme, file]) => decodeLearnsetFile(forme, file as LearnsetFile)),
    versionGroups: [...groups].sort().map(id => ({ id })),
    machines: data.get('machines') as Dataset['machines'],
  } as unknown as Dataset;
  return checkIntegrity(dataset).map(message => ({ severity: 'error' as const, check: 'integrity', message }));
}

/**
 * The validation gate (spec 12.3): schema, referential integrity, domain invariants, source completeness,
 * golden fixtures and shrink. Every check collects its failures and none stops the others.
 */
export function validate(input: GateInput): GateResult {
  const { data, outputFiles, fetched, exceptions } = input;
  const findings: Finding[] = [];
  for (const set of exceptions) {
    for (const message of set.errors) findings.push({ severity: 'error', check: `exceptions:${set.check}`, message });
  }
  for (const name of Object.keys(outputFiles).sort()) {
    const value = data.get(name);
    if (value === undefined) findings.push({ severity: 'error', check: 'outputs', message: `Output "${name}" was not produced` });
    else if (entityCount(value) === 0 && !input.emptyAllowed?.has(name)) findings.push({ severity: 'error', check: 'outputs', message: `Output "${name}" is empty` });
  }

  const schema = checkSchemas(data, input.schemas ?? OUTPUT_SCHEMAS);
  findings.push(...schema.findings);
  findings.push(...integrityOf(data));
  findings.push(...checkHistory(data, setOf(exceptions, 'history-conflicts'), undefined, setOf(exceptions, 'unreleased-hidden')));

  if (data.has('species') && data.has('formes')) {
    findings.push(...checkCore({
      species: data.get('species') as never,
      formes: data.get('formes') as never,
      types: data.get('types') as never,
      natures: data.get('natures') as never,
      moves: data.get('moves') as never,
      abilities: data.get('abilities') as never,
      absences: (data.get('coreAbsences') ?? []) as Absence[],
      notes: (data.get('coreNotes') ?? []) as string[],
      formResolution: data.get('formResolution') as FormResolutionCounts,
      exceptions,
    }));
    findings.push(...checkTags(data.get('species') as never, setOf(exceptions, 'tags')));
  }
  // A step reports its own checks through an output named `<something>Findings`.
  for (const [name, value] of [...data].sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (name.endsWith('Findings') && Array.isArray(value)) findings.push(...(value as Finding[]));
  }
  if (data.has('evolutions') && data.has('formes') && data.has('species')) {
    for (const message of checkEvolutions({
      chains: data.get('evolutions') as never,
      species: data.get('species') as never,
      formes: data.get('formes') as never,
      currentMethodExceptions: setOf(exceptions, 'evolution-current-method'),
      prevoExceptions: setOf(exceptions, 'evolution-prevo'),
    })) findings.push({ severity: 'error', check: 'evolutions', message });
    findings.push(...checkEvolutionAbsence({
      chains: data.get('evolutions') as never,
      ...(data.has('presence') ? { presence: data.get('presence') as never } : {}),
      conflicts: setOf(exceptions, 'history-conflicts'),
    }));
  }

  if (data.has('versionGroups') && data.has('pokedexes') && data.has('species')) {
    findings.push(...checkPokedexEntries({
      versionGroups: data.get('versionGroups') as never,
      pokedexes: data.get('pokedexes') as never,
      species: data.get('species') as never,
      ...(data.has('presence') ? { presence: data.get('presence') as never } : {}),
    }));
  }

  for (const [id, result] of Object.entries(fetched.paged)) {
    if (result.rows.length === 0) findings.push({ severity: 'error', check: 'sources', message: `Source "${id}" returned no rows` });
    else if (result.rows.length !== result.count) findings.push({ severity: 'error', check: 'sources', message: `Source "${id}" returned ${result.rows.length} rows, but its aggregate count is ${result.count}` });
  }

  if (input.goldenDir !== undefined && data.has('species') && data.has('formes')) findings.push(...checkGolden(data, input.goldenDir));
  if (input.goldenDir !== undefined && data.has('species') && data.has('formes')) findings.push(...checkHistoryFacts(data, input.goldenDir));
  if (input.previous && input.entities) findings.push(...checkShrink(input.previous, input.entities, input.allowShrink ?? false, setOf(exceptions, SHRINK_CHECK)));

  findings.push(...checkStaleExceptions(exceptions, data));

  return { findings, parsed: schema.parsed };
}
