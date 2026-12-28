import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FlavorTextGaps } from './flavorTextGaps.ts';

const HERE = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

interface Note { note: string; cite: string }
type CoverageStatus = 'present' | 'partial' | 'species-and-levels' | 'species-and-levels-shared' | 'none';
interface CoverageVersion { version: string; status: CoverageStatus; wildLevels?: 'own' | 'shared'; wildPlaces?: true; notes?: Note[] }
interface CoverageTable { datasetNotes: Note[]; versions: CoverageVersion[] }
interface ExceptionEntry { key: string; reason: string }
interface PokedexEntry { key: string; status: string; reason: string; citation: string }

export interface RegionFile { path: string; regions: string[] }

export const REGION_FILES: readonly RegionFile[] = [
  { path: 'README.md', regions: ['coverage-summary'] },
  { path: 'docs/limitations.md', regions: ['encounter-coverage', 'sprite-gaps', 'absent-values', 'text-redactions', 'pokedex-coverage', 'side-game-fields', 'flavor-text-gaps'] },
];

const MAX_EXAMPLES = 5;

function readJson<T>(root: string, path: string): T {
  return JSON.parse(readFileSync(`${root}/${path}`, 'utf8')) as T;
}

function cell(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
}

function byKey<T extends { key: string }>(entries: readonly T[]): T[] {
  return [...entries].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

function issueLink(cite: string): string {
  const m = /^PokeAPI\/pokeapi#(\d+)$/.exec(cite);
  if (m) return `[${cite}](https://github.com/PokeAPI/pokeapi/issues/${m[1]})`;
  const pkhex = /^kwsch\/PKHeX@([0-9a-f]{40})$/.exec(cite);
  return pkhex ? `[kwsch/PKHeX@${pkhex[1]!.slice(0, 7)}](https://github.com/kwsch/PKHeX/tree/${pkhex[1]}/PKHeX.Core/Resources/legality/wild)` : cite;
}

function coverageSummary(root: string): string {
  const { versions } = readJson<CoverageTable>(root, 'tables/encounter-coverage.json');
  const rows = ['| Coverage | Games | Versions |', '|---|---|---|'];
  for (const status of ['present', 'partial', 'species-and-levels', 'species-and-levels-shared', 'none'] as const) {
    const list = versions.filter(v => v.status === status).map(v => `\`${v.version}\`${v.wildLevels ? ' (with wild levels)' : ''}${v.wildPlaces ? ' (with place rows)' : ''}`).sort();
    rows.push(`| \`${status}\` | ${list.length} | ${list.length > 0 ? list.join(', ') : '-'} |`);
  }
  return rows.join('\n');
}

function encounterCoverage(root: string): string {
  const { datasetNotes, versions } = readJson<CoverageTable>(root, 'tables/encounter-coverage.json');
  const out: string[] = [];
  if (datasetNotes.length > 0) {
    out.push('Gaps that affect every game:', '');
    for (const n of datasetNotes) out.push(`- ${n.note} (${issueLink(n.cite)})`);
    out.push('');
  }
  out.push('| Version | Coverage | Notes |', '|---|---|---|');
  for (const v of [...versions].sort((a, b) => (a.version < b.version ? -1 : 1))) {
    const notes = v.status === 'none'
      ? ['zero rows in PokeAPI', ...(v.notes ?? []).map(n => `${cell(n.note)} (${issueLink(n.cite)})`)]
      : (v.notes ?? []).map(n => `${cell(n.note)} (${issueLink(n.cite)})`);
    out.push(`| \`${v.version}\` | \`${v.status}\`${v.wildLevels ? ` with \`wildLevels\` \`${v.wildLevels}\`` : ''}${v.wildPlaces ? ' with `wildPlaces`' : ''} | ${notes.join('<br>') || '-'} |`);
  }
  return out.join('\n');
}

function spriteGaps(root: string): string {
  const { entries } = readJson<{ entries: ExceptionEntry[] }>(root, 'exceptions/sprite-gaps.json');
  const groups = new Map<string, ExceptionEntry[]>();
  for (const e of byKey(entries)) {
    const kind = e.key.split(':')[0]!;
    const list = groups.get(`${kind} | ${e.reason}`) ?? [];
    list.push(e);
    groups.set(`${kind} | ${e.reason}`, list);
  }
  if (groups.size === 0) return 'No sprite gaps.';
  const out = ['| Type | Count | Reason | Examples |', '|---|---|---|---|'];
  for (const [k, list] of [...groups].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const [kind, reason] = k.split(' | ') as [string, string];
    const rest = list.length - MAX_EXAMPLES;
    const ex = list.slice(0, MAX_EXAMPLES).map(e => `\`${e.key.slice(kind.length + 1)}\``).join(', ') + (rest > 0 ? `, and ${rest} more` : '');
    out.push(`| ${kind} | ${list.length} | ${cell(reason)} | ${ex} |`);
  }
  return out.join('\n');
}

function absentValues(root: string): string {
  const { entries } = readJson<{ entries: ExceptionEntry[] }>(root, 'exceptions/absent-fields.json');
  const groups = new Map<string, ExceptionEntry[]>();
  for (const e of byKey(entries)) {
    const [kind, , field] = e.key.split(':') as [string, string, string];
    const gk = `${kind}\u0000${field}\u0000${e.reason}`;
    const list = groups.get(gk) ?? [];
    list.push(e);
    groups.set(gk, list);
  }
  if (groups.size === 0) return 'No absent values.';
  const out = ['| Type | Field | Count | Reason | Examples |', '|---|---|---|---|---|'];
  for (const [k, list] of [...groups].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const [kind, field, reason] = k.split('\u0000') as [string, string, string];
    const rest = list.length - MAX_EXAMPLES;
    const ex = list.slice(0, MAX_EXAMPLES).map(e => `\`${e.key.split(':')[1]}\``).join(', ') + (rest > 0 ? `, and ${rest} more` : '');
    out.push(`| ${kind} | \`${field}\` | ${list.length} | ${cell(reason)} | ${ex} |`);
  }
  return out.join('\n');
}

function textRedactions(root: string): string {
  const { entries } = readJson<{ entries: ExceptionEntry[] }>(root, 'exceptions/text-redactions.json');
  if (entries.length === 0) return 'No text is redacted.';
  const out = ['| Record | Field | Reason |', '|---|---|---|'];
  for (const e of byKey(entries)) {
    const [kind, id, field] = e.key.split(':') as [string, string, string];
    out.push(`| ${kind} \`${id}\` | \`${field}\` | ${cell(e.reason)} |`);
  }
  return out.join('\n');
}

function pokedexCoverage(root: string): string {
  const { entries } = readJson<{ entries: PokedexEntry[] }>(root, 'tables/pokedex-coverage.json');
  const rows = byKey(entries).filter(e => e.status !== 'present');
  if (rows.length === 0) return 'Every version group has its Pokédexes in the sources.';
  const out = ['| Version group | `pokedexCoverage` | Reason | Citation |', '|---|---|---|---|'];
  for (const e of rows) out.push(`| \`${e.key}\` | \`${e.status}\` | ${cell(e.reason)} | ${cell(e.citation)} |`);
  return out.join('\n');
}

/** `tables/side-game-fields.json`, written by `scripts/docs/sideGameFields.ts` from a build. */
export interface SideGameFields {
  /** Every granularity key the schema documents, and every one a group has. */
  universe: string[];
  /** `own`: keys a source of the group supplies. `missing`: keys of the other fields that hold a missing marker in the group for at least one record, or whose presence kind no source covers. */
  games: { group: string; own: string[]; missing: string[] }[];
}

/** Fields of the universe the group's own source does not supply. Their values come from the generation, except in the records the group marks missing (see `missing`). */
export function inferredFields(table: SideGameFields, group: string): string[] {
  const own = new Set(table.games.find(g => g.group === group)?.own ?? []);
  return table.universe.filter(key => !own.has(key));
}

function sideGameFieldsTable(root: string): string {
  const table = readJson<SideGameFields>(root, 'tables/side-game-fields.json');
  const list = (fields: readonly string[]) => fields.length > 0 ? fields.map(f => `\`${f}\``).join(', ') : '-';
  const out = ['| Side game | Fields from its own source | Fields inferred from the generation | Of those, fields a record marks missing or no source covers |', '|---|---|---|---|'];
  for (const { group, own, missing } of table.games) out.push(`| \`${group}\` | ${list(own)} | ${list(inferredFields(table, group))} | ${list(missing)} |`);
  return out.join('\n');
}

function flavorTextGapsTable(root: string): string {
  const { games, none } = readJson<FlavorTextGaps>(root, 'tables/flavor-text-gaps.json');
  const list = (ids: readonly string[]) => ids.length > 0 ? ids.map(id => `\`${id}\``).join(', ') : 'none';
  const count = ({ missing, present }: { missing: number; present: number }) => present > 0 ? `${missing} of ${present}` : '-';
  const out = [
    'Records with no text for any game:',
    '',
    `- Moves (${none.moves.length}): ${list(none.moves)}`,
    `- Abilities (${none.abilities.length}): ${list(none.abilities)}`,
    `- Items: ${none.dynamaxCrystals} Dynamax Crystals, ${none.machines} machines and ${none.items.length} others: ${list(none.items)}`,
    '',
    'Present records with no text, per version group:',
    '',
    '| Version group | Moves | Abilities | Items |',
    '|---|---|---|---|',
  ];
  for (const g of games) out.push(`| \`${g.group}\` | ${count(g.moves)} | ${count(g.abilities)} | ${count(g.items)} |`);
  return out.join('\n');
}

const RENDERERS: Record<string, (root: string) => string> = {
  'coverage-summary': coverageSummary,
  'encounter-coverage': encounterCoverage,
  'sprite-gaps': spriteGaps,
  'absent-values': absentValues,
  'text-redactions': textRedactions,
  'pokedex-coverage': pokedexCoverage,
  'side-game-fields': sideGameFieldsTable,
  'flavor-text-gaps': flavorTextGapsTable,
};

const MARKER = /<!-- generated:(begin|end) ([a-z-]+) -->/g;

/** Marker problems in one Markdown text: unknown, unpaired, nested or duplicated regions. */
export function markerProblems(text: string, expected: readonly string[]): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  let open: string | undefined;
  for (const m of text.matchAll(MARKER)) {
    const [, kind, name] = m as unknown as [string, 'begin' | 'end', string];
    if (!expected.includes(name)) problems.push(`unknown region ${name}`);
    if (kind === 'begin') {
      if (open) problems.push(`region ${name} begins inside ${open}`);
      if (seen.has(name)) problems.push(`region ${name} appears twice`);
      seen.add(name);
      open = name;
    } else if (open !== name) {
      problems.push(`end of ${name} has no matching begin`);
    } else {
      open = undefined;
    }
  }
  if (open) problems.push(`region ${open} is never closed`);
  for (const name of expected) if (!seen.has(name)) problems.push(`region ${name} is missing`);
  return problems;
}

export function fillRegions(text: string, names: readonly string[], root: string): string {
  let out = text;
  for (const name of names) {
    const re = new RegExp(`(<!-- generated:begin ${name} -->)[\\s\\S]*?(<!-- generated:end ${name} -->)`);
    out = out.replace(re, (_m, begin: string, end: string) => `${begin}\n${RENDERERS[name]!(root)}\n${end}`);
  }
  return out;
}

export function checkMarkers(root: string = HERE): string[] {
  const problems: string[] = [];
  for (const f of REGION_FILES) {
    const full = `${root}/${f.path}`;
    if (!existsSync(full)) { problems.push(`${f.path}: file is missing`); continue; }
    for (const p of markerProblems(readFileSync(full, 'utf8'), f.regions)) problems.push(`${f.path}: ${p}`);
  }
  return problems;
}

export function writeRegions(root: string = HERE): string[] {
  const changed: string[] = [];
  for (const f of REGION_FILES) {
    const full = `${root}/${f.path}`;
    const before = readFileSync(full, 'utf8');
    const after = fillRegions(before, f.regions, root);
    if (after !== before) { writeFileSync(full, after); changed.push(f.path); }
  }
  return changed;
}

/** Doc gate 6 (spec 15.8): regenerates the data-derived regions, then fails if a second run changes anything. Returns the files the first run changed. */
export function regenerateRegions(root: string = HERE): string[] {
  const assertMarkers = () => {
    const problems = checkMarkers(root);
    if (problems.length > 0) throw new Error(`generated regions:\n${problems.map(p => `  ${p}`).join('\n')}`);
  };
  assertMarkers();
  const changed = writeRegions(root);
  const again = writeRegions(root);
  if (again.length > 0) throw new Error(`generated regions: a second run changed ${again.join(', ')}`);
  assertMarkers();
  return changed;
}

if (import.meta.main) {
  if (process.argv.includes('--check')) {
    const problems = checkMarkers();
    if (problems.length > 0) { console.error(`generated regions:\n${problems.map(p => `  ${p}`).join('\n')}`); process.exit(1); }
    console.log('generated-region markers well formed');
  } else {
    let changed: string[];
    try { changed = regenerateRegions(); } catch (error) { console.error(error instanceof Error ? error.message : error); process.exit(1); }
    console.log(changed.length > 0 ? `updated ${changed.join(', ')}` : 'regions unchanged');
  }
}
