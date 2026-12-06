import type { Dex } from '@pkmn/dex';
import { toId } from '../ids/toId.ts';
import type { ExceptionSet } from '../pipeline/exceptions';
import type { Finding } from '../pipeline/report';
import type { LearnEntry, LearnsetFile } from '../schema/learnset.ts';
import type { Forme } from '../schema/species.ts';

/** The version group the @pkmn Gen 9 sources are compared with (spec 7.1). */
export const CROSS_CHECK_VERSION_GROUP = 'scarlet-violet';

/** @pkmn source letters of generation 9 and the PokeAPI method each one compares with. */
const SOURCE_METHODS = { L: 'level-up', M: 'machine', E: 'egg', R: 'reminder' } as const;
type Method = (typeof SOURCE_METHODS)[keyof typeof SOURCE_METHODS];
const COMPARED = new Set<string>(Object.values(SOURCE_METHODS));

export const DELTA_KINDS = ['only-showdown', 'only-pokeapi', 'methods', 'level'] as const;
export type DeltaKind = (typeof DELTA_KINDS)[number];

/** What one forme can learn in @pkmn generation 9, by move ID: the method, and the level for level-up. Levels sort ascending. */
export type Gen9Moves = Record<string, { methods: Method[]; levels: number[] }>;

export interface PkmnGen9Forme {
  /** True when @pkmn lists a learnset for the forme itself. Mega, Gigantamax and type formes list none and use the base forme's. */
  own: boolean;
  /** The forme ID @pkmn marks `changesFrom`, when it exists as a pkdex forme. */
  changesFrom?: string;
  moves: Gen9Moves;
}

export interface CrossCheckInput {
  /** Owned and borrowed learnsets from `buildLearnsets`. The cross-check reads owned `scarlet-violet` rows only. */
  learnsets: Readonly<Record<string, LearnsetFile>>;
  formes: Readonly<Record<string, Forme>>;
  pkmn: Readonly<Record<string, PkmnGen9Forme>>;
  /** Allowlist, keys `<forme>:<move>:<kind>` or `<forme>:*:<kind>` (spec 12.4). */
  allowlist?: Pick<ExceptionSet, 'allows'>;
}

export interface Delta { forme: string; move: string; kind: DeltaKind; showdown: string; pokeapi: string }

export interface CrossCheckResult {
  findings: Finding[];
  /** The readable build artifact (spec 7.1). */
  report: string;
  deltas: Delta[];
  compared: number;
}

const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Reads the generation 9 learn sources of every forme from the @pkmn Dex. Moves that are not in `moveIds` are counted, never guessed. */
export async function loadPkmnGen9(dex: typeof Dex, formeIds: Iterable<string>, moveIds: ReadonlySet<string>): Promise<{ formes: Record<string, PkmnGen9Forme>; unknownMoves: Set<string> }> {
  const wanted = new Set(formeIds);
  const formes: Record<string, PkmnGen9Forme> = {};
  const unknownMoves = new Set<string>();
  for (const species of dex.species.all()) {
    if (species.num <= 0) continue;
    const id = toId(species.name);
    if (!wanted.has(id)) continue;
    const learnset = await dex.learnsets.get(species.name);
    const moves: Gen9Moves = {};
    for (const [moveKey, sources] of Object.entries(learnset.learnset ?? {})) {
      const move = toId(dex.moves.get(moveKey).name);
      for (const source of sources) {
        if (source[0] !== '9') continue;
        const method = SOURCE_METHODS[source[1] as keyof typeof SOURCE_METHODS];
        if (!method) continue;
        if (!moveIds.has(move)) { unknownMoves.add(move); continue; }
        const slot = (moves[move] ??= { methods: [], levels: [] });
        if (!slot.methods.includes(method)) slot.methods.push(method);
        if (method === 'level-up') {
          const level = Number.parseInt(source.slice(2), 10);
          if (Number.isFinite(level) && !slot.levels.includes(level)) slot.levels.push(level);
        }
      }
    }
    for (const slot of Object.values(moves)) { slot.methods.sort(cmp); slot.levels.sort((a, b) => a - b); }
    const changesFrom = species.changesFrom ? toId(species.changesFrom) : undefined;
    formes[id] = { own: learnset.learnset !== undefined, ...(changesFrom ? { changesFrom } : {}), moves };
  }
  return { formes, unknownMoves };
}

/** The PokeAPI `scarlet-violet` rows a forme owns, by move. Undefined when it owns none there. */
function ownedPokeapi(file: LearnsetFile | undefined): Gen9Moves | undefined {
  const group = file?.versionGroups[CROSS_CHECK_VERSION_GROUP];
  if (!group || file?.borrowedFrom?.[CROSS_CHECK_VERSION_GROUP]) return undefined;
  const moves: Gen9Moves = {};
  for (const [method, entries] of Object.entries(group) as [string, LearnEntry[]][]) {
    if (!COMPARED.has(method)) continue;
    for (const entry of entries) {
      const [move, level] = typeof entry === 'string' ? [entry, null] : entry;
      const slot = (moves[move] ??= { methods: [], levels: [] });
      if (!slot.methods.includes(method as Method)) slot.methods.push(method as Method);
      if (method === 'level-up' && level !== null && !slot.levels.includes(level)) slot.levels.push(level);
    }
  }
  for (const slot of Object.values(moves)) { slot.methods.sort(cmp); slot.levels.sort((a, b) => a - b); }
  return moves;
}

const describe = (slot: Gen9Moves[string] | undefined) =>
  slot ? slot.methods.map(m => (m === 'level-up' && slot.levels.length ? `level-up ${slot.levels.join('/')}` : m)).join(', ') : '-';

/**
 * @pkmn writes a Gen 9 move the Move Reminder teaches as `9L1`. PokeAPI files the same move as `reminder` and keeps
 * `level-up` for moves learned by leveling. A `9L1` source counts as that `reminder` row when PokeAPI lists the move as
 * `reminder` and has no `level-up` 1 row of its own for it.
 */
function relearnable(s: Gen9Moves[string] | undefined, p: Gen9Moves[string] | undefined): Gen9Moves[string] | undefined {
  if (!s || !p || !s.levels.includes(1) || !p.methods.includes('reminder') || p.levels.includes(1)) return s;
  const levels = s.levels.filter(l => l !== 1);
  const methods = new Set(s.methods);
  methods.add('reminder');
  if (levels.length === 0) methods.delete('level-up');
  return { methods: [...methods].sort(cmp), levels };
}

/**
 * Compares @pkmn `9L`/`9M`/`9E`/`9R` with the PokeAPI `scarlet-violet` rows a forme owns (spec 7.1).
 * @pkmn's delta-only formes (a listed learnset plus a `changesFrom`) first take the union with the base forme's list.
 * Formes without own rows (borrowing formes) and formes @pkmn lists no learnset for are skipped.
 * Everything is a `report`: allowlisted deltas stay silent and PokeAPI lag never fails a build.
 */
export function crossCheckLearnsets(input: CrossCheckInput): CrossCheckResult {
  const effective = (id: string, seen = new Set<string>()): Gen9Moves => {
    const entry = input.pkmn[id];
    if (!entry || seen.has(id)) return {};
    seen.add(id);
    const base = entry.changesFrom ? effective(entry.changesFrom, seen) : {};
    const out: Gen9Moves = {};
    for (const [move, slot] of Object.entries(base)) out[move] = { methods: [...slot.methods], levels: [...slot.levels] };
    for (const [move, slot] of Object.entries(entry.moves)) {
      const merged = (out[move] ??= { methods: [], levels: [] });
      for (const m of slot.methods) if (!merged.methods.includes(m)) merged.methods.push(m);
      for (const l of slot.levels) if (!merged.levels.includes(l)) merged.levels.push(l);
      merged.methods.sort(cmp);
      merged.levels.sort((a, b) => a - b);
    }
    return out;
  };

  const deltas: Delta[] = [];
  const silenced: Delta[] = [];
  let compared = 0;
  let relearnableMatched = 0;
  const skipped = { noRows: 0, noPkmn: 0 };
  for (const id of Object.keys(input.formes).sort(cmp)) {
    const theirs = input.pkmn[id];
    if (!theirs?.own) { skipped.noPkmn++; continue; }
    const ours = ownedPokeapi(input.learnsets[id]);
    if (!ours) { skipped.noRows++; continue; }
    compared++;
    const showdown = effective(id);
    for (const move of [...new Set([...Object.keys(showdown), ...Object.keys(ours)])].sort(cmp)) {
      const p = ours[move];
      const s = relearnable(showdown[move], p);
      if (s !== showdown[move]) relearnableMatched++;
      let kind: DeltaKind | undefined;
      if (s && !p) kind = 'only-showdown';
      else if (p && !s) kind = 'only-pokeapi';
      else if (s && p) {
        if (s.methods.join() !== p.methods.join()) kind = 'methods';
        else if (s.levels.join() !== p.levels.join()) kind = 'level';
      }
      if (!kind) continue;
      const delta: Delta = { forme: id, move, kind, showdown: describe(s), pokeapi: describe(p) };
      const allowed = input.allowlist?.allows(`${id}:${move}:${kind}`) ?? false;
      const wildcard = input.allowlist?.allows(`${id}:*:${kind}`) ?? false;
      (allowed || wildcard ? silenced : deltas).push(delta);
    }
  }

  const findings: Finding[] = [];
  const byKind = (list: Delta[]) => Object.fromEntries(DELTA_KINDS.map(k => [k, list.filter(d => d.kind === k).length])) as Record<DeltaKind, number>;
  const counts = byKind(deltas);
  if (deltas.length > 0) {
    const formes = new Set(deltas.map(d => d.forme)).size;
    findings.push({ severity: 'report', check: 'learnset-cross-check', message: `${deltas.length} new delta(s) in ${formes} forme(s) between @pkmn Gen 9 and PokeAPI ${CROSS_CHECK_VERSION_GROUP}: ${DELTA_KINDS.map(k => `${counts[k]} ${k}`).join(', ')}. See .cache/reports/learnset-cross-check.md` });
  }

  const lines = [
    '# Learnset cross-check',
    '',
    `@pkmn Gen 9 (\`9L\`, \`9M\`, \`9E\`, \`9R\`) against PokeAPI \`${CROSS_CHECK_VERSION_GROUP}\` own rows (spec 7.1). Report-only.`,
    '',
    `- Formes compared: ${compared}`,
    `- Skipped: ${skipped.noRows} with no own ${CROSS_CHECK_VERSION_GROUP} rows (borrowing or none), ${skipped.noPkmn} that @pkmn lists no learnset for`,
    `- New deltas: ${deltas.length} (${DELTA_KINDS.map(k => `${counts[k]} ${k}`).join(', ')})`,
    `- Allowlisted deltas: ${silenced.length}`,
    `- @pkmn \`9L1\` matched to a PokeAPI \`reminder\` row: ${relearnableMatched}`,
    '',
  ];
  const group = new Map<string, Delta[]>();
  for (const d of deltas) (group.get(d.forme) ?? group.set(d.forme, []).get(d.forme)!).push(d);
  for (const [forme, list] of group) {
    lines.push(`## ${forme}`, '', '| move | kind | @pkmn | PokeAPI |', '| --- | --- | --- | --- |');
    for (const d of list) lines.push(`| ${d.move} | ${d.kind} | ${d.showdown} | ${d.pokeapi} |`);
    lines.push('');
  }
  if (deltas.length === 0) lines.push('No new deltas.', '');
  return { findings, report: lines.join('\n'), deltas, compared };
}

/** Allowlist entries that matched nothing are `report` findings (spec 12.4). */
export function staleAllowlist(check: string, set: Pick<ExceptionSet, 'stale'>): Finding[] {
  return set.stale().map(e => ({ severity: 'report', check, message: `stale allowlist entry ${e.key} (added ${e.added}): ${e.reason}` }));
}
