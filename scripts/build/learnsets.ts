import { resolveRow, type Crosswalk, type Resolution } from '../ids/crosswalk.ts';
import { CHAMPIONS_GROUP, readChampionsModRows, type ChampionsModInput } from './championsMod.ts';
import type { ExceptionSet } from '../pipeline/exceptions';
import type { RawLearnsetSupplement, RawMachine } from '../pipeline/rawTypes';
import type { Finding } from '../pipeline/report';
import { ENHANCEMENT_VERSION_GROUPS, encodeLearnEntry, LEARN_METHODS, type LearnRecord, type LearnsetFile } from '../schema/learnset.ts';
import type { Forme } from '../schema/species.ts';

type Method = (typeof LEARN_METHODS)[number];
const METHODS: ReadonlySet<string> = new Set(LEARN_METHODS);

export interface LearnsetsInput {
  /** PokeAPI `pokemonmove` rows (the `rawLearnsets` seed). */
  learnRows: readonly RawLearnsetSupplement[];
  /** PokeAPI `machine` rows (the `rawMachines` seed). */
  machineRows: readonly RawMachine[];
  formes: Readonly<Record<string, Forme>>;
  moveIds: ReadonlySet<string>;
  itemIds: ReadonlySet<string>;
  crosswalk: Crosswalk;
  /** Exceptions for the `learnset-battle-only-rows` check, key `<formeId>:<versionGroup>`: a listed battle-only forme keeps its own PokeAPI rows there (spec 12.3). */
  keptRowExceptions?: Pick<ExceptionSet, 'allows'>;
  /** The `@pkmn/mods` Champions mod (ticket 096). PokeAPI rows win; the mod fills the formes PokeAPI has none for. */
  championsMod?: ChampionsModInput;
  /** Formes that differ from their species' default forme in looks alone and have no rows of their own (`baseLearnset` in the forme kind table). */
  lookFormes?: ReadonlySet<string>;
  /** Rows of sources other than PokeAPI, added after the battle-only check (`extraLearnsets.ts`). */
  extraRows?: readonly ExtraRows[];
}

/** The rows one source gives for one learn method: the moves each forme arrives with. */
export interface ExtraRows {
  method: (typeof LEARN_METHODS)[number];
  versionGroups: readonly string[];
  rows: ReadonlyMap<string, ReadonlySet<string>>;
  /** A forme with no learnset in the group: its rows are left out when true, and fail the build otherwise. */
  skipsNoLearnset?: boolean;
  /** A borrowing forme's copy must hold exactly the forme's own moves of this method, not just include them. */
  exact?: boolean;
  /** Every row's move must be in the forme's learnset in the group by another method. */
  repeats?: boolean;
}

export interface LearnsetsResult {
  /** One file per forme that has a learnset, owned or borrowed. */
  learnsets: Record<string, LearnsetFile>;
  /** Version group → move → machine item. */
  machines: Record<string, Record<string, string>>;
  /** The input formes with `learnsetFrom` set where a forme borrows. */
  formes: Record<string, Forme>;
  findings: Finding[];
}

/** Owned rows of one forme: version group → record key → record. */
type Owned = Map<string, Map<string, LearnRecord>>;

const err = (check: string, message: string): Finding => ({ severity: 'error', check, message });
const note = (check: string, message: string): Finding => ({ severity: 'report', check, message });
const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const recordKey = (r: LearnRecord) => `${r.move}|${r.method}|${r.level ?? ''}`;

const sameRecords = (a: ReadonlyMap<string, LearnRecord>, b: ReadonlyMap<string, LearnRecord>) =>
  a.size === b.size && [...a].every(([k, r]) => {
    const o = b.get(k);
    return o !== undefined && o.order === r.order && o.enhancementLevel === r.enhancementLevel;
  });

/**
 * A query for a DLC group reads the learnsets of the group it expands (spec 11), so PokeAPI may hold no learnset rows for a DLC
 * group, and each DLC machine (number, item, move) must be in the expanded group's table.
 */
export function checkDlcGroups(
  learnRows: readonly RawLearnsetSupplement[],
  machineRows: readonly RawMachine[],
  expands: Readonly<Record<string, string>>,
): Finding[] {
  const rows = new Map<string, number>();
  for (const r of learnRows) if (expands[r.versiongroup.name]) rows.set(r.versiongroup.name, (rows.get(r.versiongroup.name) ?? 0) + 1);
  const key = (group: string, r: RawMachine) => `${group}|${r.machine_number}|${r.item.name}|${r.move.name}`;
  const known = new Set(machineRows.map(r => key(r.versiongroup.name, r)));
  const findings = [...rows].sort(([a], [b]) => cmp(a, b)).map(([group, n]) =>
    err('dlc-learnsets', `${group} has ${n} PokeAPI learnset row(s), which a query for it would never read: it reads ${expands[group]}`));
  for (const r of machineRows) {
    const group = r.versiongroup.name;
    const target = expands[group];
    if (target && !known.has(key(target, r))) findings.push(err('dlc-machines', `${group} machine ${r.machine_number} (${r.item.name}, ${r.move.name}) is not in the ${target} table`));
  }
  return findings;
}

/** Builds machines.json (spec 13.2). Two machines for one (version group, move) fail the build. */
function buildMachines(input: LearnsetsInput, findings: Finding[]): Record<string, Record<string, string>> {
  const machines: Record<string, Record<string, string>> = {};
  const cache = { move: new Map<string, Resolution>(), item: new Map<string, Resolution>() };
  const resolve = (res: 'move' | 'item', known: ReadonlySet<string>, name: string) => {
    let r = cache[res].get(name);
    if (!r) cache[res].set(name, (r = resolveRow(input.crosswalk, res, { name }, known)));
    return r;
  };
  for (const row of input.machineRows) {
    const move = resolve('move', input.moveIds, row.move.name);
    const item = resolve('item', input.itemIds, row.item.name);
    if (move.kind === 'drop' || item.kind === 'drop') continue;
    if (move.kind !== 'id' || item.kind !== 'id') {
      findings.push(err('learnset-machines', `machine row ${row.item.name} (${row.move.name}, ${row.versiongroup.name}) has no move or item match`));
      continue;
    }
    const group = (machines[row.versiongroup.name] ??= {});
    const prev = group[move.id];
    if (prev !== undefined && prev !== item.id) findings.push(err('learnset-machines', `${row.versiongroup.name}: ${move.id} maps to two machines, ${prev} and ${item.id}`));
    else group[move.id] = item.id;
  }
  return Object.fromEntries(Object.entries(machines).sort(([a], [b]) => cmp(a, b)).map(([vg, m]) => [vg, Object.fromEntries(Object.entries(m).sort(([a], [b]) => cmp(a, b)))]));
}

interface Rows {
  owned: Map<string, Owned>;
  /** Rows of merged non-primary PokeAPI rows, for the merge check. */
  secondary: Map<string, Owned>;
  generation: Map<string, number>;
}

/** Resolves every PokeAPI learn row to a (forme, move) pair and applies the record rules of spec 7.3. */
function readRows(input: LearnsetsInput, findings: Finding[]): Rows {
  const owned = new Map<string, Owned>();
  const secondary = new Map<string, Owned>();
  const generation = new Map<string, number>();
  const formeIds = new Set(Object.keys(input.formes));
  const pokemon = new Map<string, Resolution>();
  const moves = new Map<string, Resolution>();
  const reported = new Set<string>();
  const once = (check: string, key: string, message: string) => {
    if (!reported.has(`${check}:${key}`)) { reported.add(`${check}:${key}`); findings.push(err(check, message)); }
  };

  for (const row of input.learnRows) {
    let p = pokemon.get(row.pokemon.name);
    if (!p) pokemon.set(row.pokemon.name, (p = resolveRow(input.crosswalk, 'pokemon', { name: row.pokemon.name }, formeIds)));
    if (p.kind === 'drop') continue;
    if (p.kind !== 'id') { once('learnset-rows', `p:${row.pokemon.name}`, `learn rows of pokemon ${row.pokemon.name} have no forme (${p.kind})`); continue; }
    let m = moves.get(row.move.name);
    if (!m) moves.set(row.move.name, (m = resolveRow(input.crosswalk, 'move', { name: row.move.name }, input.moveIds)));
    if (m.kind === 'drop') continue;
    if (m.kind !== 'id') { once('learnset-rows', `m:${row.move.name}`, `learn rows of move ${row.move.name} have no move match (${m.kind})`); continue; }
    const method = row.movelearnmethod.name;
    if (!METHODS.has(method)) { once('learnset-methods', method, `unknown learn method "${method}" (spec 7.2): ${row.pokemon.name} / ${row.move.name}`); continue; }

    const vg = row.versiongroup.name;
    generation.set(vg, row.versiongroup.generation.id);
    // PokeAPI stores level 0 on non-level-up rows. `level` exists on level-up records only (spec 7.3).
    const record: LearnRecord = {
      move: m.id, method: method as Method, versionGroup: vg,
      ...(method === 'level-up' ? { level: row.level ?? 0 } : {}),
      ...(row.order !== null && row.order !== undefined ? { order: row.order } : {}),
      ...(row.enhancement_level !== null && row.enhancement_level !== undefined ? { enhancementLevel: row.enhancement_level } : {}),
    };
    if (record.enhancementLevel !== undefined) {
      if (!(ENHANCEMENT_VERSION_GROUPS as readonly string[]).includes(vg)) once('learnset-enhancement', `${vg}`, `enhancementLevel appears in ${vg}, outside ${ENHANCEMENT_VERSION_GROUPS.join(' and ')} (spec 6.4)`);
      else if (record.level !== undefined && record.enhancementLevel <= record.level) once('learnset-enhancement', `${p.id}:${record.move}:${vg}`, `${p.id} / ${record.move} in ${vg}: enhancementLevel ${record.enhancementLevel} is not above level ${record.level}`);
    }

    const target = p.primary ? owned : secondary;
    const byVg = target.get(p.id) ?? new Map();
    target.set(p.id, byVg);
    const records: Map<string, LearnRecord> = byVg.get(vg) ?? new Map();
    byVg.set(vg, records);
    const key = recordKey(record);
    const prev = records.get(key);
    if (prev && p.primary) {
      const same = prev.order === record.order && prev.enhancementLevel === record.enhancementLevel;
      once(same ? 'learnset-duplicates' : 'learnset-conflicts', `${p.id}:${vg}:${key}`, `${p.id} / ${key.replaceAll('|', ' ')} in ${vg}: ${same ? 'exact duplicate' : 'conflicting order or enhancementLevel'} (spec 7.3)`);
    } else if (!prev) records.set(key, record);
  }

  // Rows of merged non-primary PokeAPI rows must add nothing the primary lacks.
  for (const [forme, byVg] of secondary) {
    for (const [vg, records] of byVg) {
      const primary = owned.get(forme)?.get(vg);
      const extra = [...records.keys()].filter(k => !primary?.has(k));
      if (extra.length > 0) findings.push(err('learnset-merged-rows', `${forme} in ${vg}: merged PokeAPI rows add ${extra.length} record(s) the primary row lacks, e.g. ${extra[0]!.replaceAll('|', ' ')}`));
    }
  }
  return { owned, secondary, generation };
}

/** Formes a forme borrows from, before flattening: `revertsTo` for a battle-only forme, else `changesFrom` or, for a look forme, the species, when it has no rows at all (spec 7.4). */
function pointerOf(forme: Forme, ownsAnything: boolean, isLook: boolean): readonly string[] | undefined {
  if (forme.revertsTo) return forme.revertsTo;
  if (ownsAnything) return undefined;
  if (forme.changesFrom) return [forme.changesFrom];
  return isLook ? [forme.species] : undefined;
}

export function buildLearnsets(input: LearnsetsInput): LearnsetsResult {
  const findings: Finding[] = [];
  const machines = buildMachines(input, findings);
  const { owned, generation } = readRows(input, findings);
  const formes = input.formes;

  // The Champions mod fills the formes PokeAPI has no Champions rows for. PokeAPI rows win wherever a forme has them (ticket 096).
  const modFormes = new Set<string>();
  let modPokeapiWins = 0;
  if (input.championsMod) {
    const mod = readChampionsModRows(input.championsMod);
    findings.push(...mod.findings);
    for (const [id, records] of [...mod.rows].sort(([a], [b]) => cmp(a, b))) {
      if (!formes[id]) continue;
      const byVg = owned.get(id) ?? new Map<string, Map<string, LearnRecord>>();
      if (byVg.has(CHAMPIONS_GROUP)) { modPokeapiWins++; continue; }
      byVg.set(CHAMPIONS_GROUP, records);
      owned.set(id, byVg);
      modFormes.add(id);
    }
    if (!generation.has(CHAMPIONS_GROUP)) generation.set(CHAMPIONS_GROUP, 9);
  }

  // A battle-only forme drops its PokeAPI rows only after they match its revert target's learnset in that group (spec 7.4, 12.3).
  const kept = new Map<string, Owned>();
  const pointer = new Map<string, readonly string[]>();
  /** Formes that borrow their species' default forme in the Champions group only (ticket 096). Set once `kept` is known. */
  const fallback = new Map<string, string>();
  const targetsAt = (id: string, vg: string): readonly string[] | undefined => pointer.get(id) ?? (vg === CHAMPIONS_GROUP && fallback.has(id) ? [fallback.get(id)!] : undefined);

  const state = new Map<string, 'visiting' | 'done'>();
  /** The learnset a forme has in a version group: its kept rows, else the union of its pointer's targets. Undefined when it has none there. */
  const effective = (id: string, vg: string): Map<string, LearnRecord> | undefined => {
    const own = kept.get(id)?.get(vg);
    if (own) return own;
    const targets = targetsAt(id, vg);
    if (!targets) return undefined;
    const union = new Map<string, LearnRecord>();
    for (const t of targets) for (const [k, r] of effective(t, vg) ?? []) if (!union.has(k)) union.set(k, r);
    return union.size > 0 ? union : undefined;
  };

  // Pointers first (they need no rows for `revertsTo`), then the row check against the targets' effective learnsets.
  for (const [id, forme] of Object.entries(formes)) {
    const own = owned.get(id);
    // Mod rows alone do not make a forme own rows: a forme PokeAPI has no rows for keeps its `changesFrom` pointer.
    const ptr = pointerOf(forme, own !== undefined && !(modFormes.has(id) && own.size === 1), input.lookFormes?.has(id) === true);
    if (ptr) pointer.set(id, ptr);
  }
  for (const id of pointer.keys()) {
    const walk = (cur: string, path: string[]) => {
      if (state.get(cur) === 'done') return;
      if (path.includes(cur)) { findings.push(err('learnset-pointers', `learnset pointers form a cycle: ${[...path.slice(path.indexOf(cur)), cur].join(' → ')}`)); return; }
      for (const t of pointer.get(cur) ?? []) walk(t, [...path, cur]);
      state.set(cur, 'done');
    };
    walk(id, []);
  }
  if (findings.some(f => f.check === 'learnset-pointers')) return { learnsets: {}, machines, formes: { ...formes }, findings };

  // Formes with no pointer keep their rows. A battle-only forme keeps a group's rows only where they fail the check
  // against its targets, and targets that are battle-only themselves are checked first.
  for (const [id, byVg] of owned) kept.set(id, pointer.has(id) ? new Map() : byVg);
  // A forme the Champions mod lists but holds no rows for, and PokeAPI has none for either, takes its species' default forme's
  // Champions learnset. Showdown does the same for a forme with no learnset entry. Only formes the mod lists qualify, so the
  // Pikachu caps, Totem formes and regional formes of species Champions has but not in that form stay empty.
  if (input.championsMod) {
    for (const [id, forme] of Object.entries(formes)) {
      const base = forme.species;
      if (base === id || pointer.has(id) || kept.get(id)?.has(CHAMPIONS_GROUP) || !input.championsMod.inGame(id)) continue;
      if (formes[base] === undefined || pointer.has(base) || !kept.get(base)?.has(CHAMPIONS_GROUP)) continue;
      fallback.set(id, base);
    }
  }

  const order = [...owned.keys()].filter(id => pointer.has(id)).sort(cmp);
  const done = new Set<string>();
  const resolveRows = (id: string) => {
    const forme = formes[id]!;
    const targets = pointer.get(id) ?? [];
    for (const t of targets) if (owned.has(t) && pointer.has(t) && !done.has(t)) resolveRows(t);
    const byVg = owned.get(id)!;
    for (const [vg, rows] of [...byVg].sort(([a], [b]) => cmp(a, b))) {
      const target = new Map<string, LearnRecord>();
      for (const t of targets) for (const [k, r] of effective(t, vg) ?? []) if (!target.has(k)) target.set(k, r);
      if (sameRecords(rows, target)) continue;
      if (input.keptRowExceptions?.allows(`${id}:${vg}`)) { kept.get(id)!.set(vg, rows); continue; }
      const extra = [...rows.keys()].filter(k => !target.has(k)).sort();
      const missing = [...target.keys()].filter(k => !rows.has(k)).sort();
      findings.push(err('learnset-battle-only-rows', `${id} in ${vg}: PokeAPI rows differ from ${targets.join(' + ')} (+${extra.length} -${missing.length}; +[${extra.slice(0, 4).map(k => k.replaceAll('|', ' ')).join(', ')}] -[${missing.slice(0, 4).map(k => k.replaceAll('|', ' ')).join(', ')}]) and no exception lists the forme (spec 7.4)`));
      kept.get(id)!.set(vg, rows);
    }
    done.add(id);
  };
  for (const id of order) if (!done.has(id)) resolveRows(id);

  const extraRows = input.extraRows ?? [];
  for (const { method, versionGroups, rows } of extraRows) {
    for (const [id, moves] of rows) {
      for (const vg of versionGroups) {
        const records = kept.get(id)?.get(vg);
        if (!records) continue;
        for (const move of moves) {
          const record: LearnRecord = { move, method, versionGroup: vg };
          records.set(recordKey(record), record);
        }
      }
    }
  }
  // A borrowing forme takes these rows from its copy, so what its own source says must agree with that copy.
  for (const { method, versionGroups, rows, skipsNoLearnset, exact, repeats } of extraRows) {
    for (const [id, moves] of [...rows].sort(([a], [b]) => cmp(a, b))) {
      for (const vg of versionGroups) {
        const records = [...(effective(id, vg)?.values() ?? [])];
        if (records.length === 0) {
          if (!skipsNoLearnset) findings.push(err('learnset-extra-rows', `${id} has ${method} rows and no learnset in ${vg}`));
          continue;
        }
        const held = records.filter(r => r.method === method).map(r => r.move);
        const missing = [...moves].filter(m => !held.includes(m));
        const extra = exact ? held.filter(m => !moves.has(m)) : [];
        if (missing.length + extra.length > 0) findings.push(err('learnset-extra-rows', `${id} in ${vg}: its ${method} rows differ from its borrowed copy (+[${missing.join(', ')}] -[${extra.join(', ')}])`));
        if (!repeats) continue;
        for (const move of moves) {
          if (!records.some(r => r.move === move && r.method !== method)) findings.push(err('learnset-extra-rows', `${id} in ${vg}: ${method} move ${move} is not in the learnset by another method`));
        }
      }
    }
  }

  // Version groups with any rows, and the groups each forme owns or borrows.
  const groups = new Set<string>();
  for (const byVg of owned.values()) for (const vg of byVg.keys()) groups.add(vg);
  const sortedGroups = [...groups].sort(cmp);

  const learnsets: Record<string, LearnsetFile> = {};
  const linked: Record<string, Forme> = {};
  const owners = (id: string, vg: string, seen = new Set<string>()): string[] => {
    if (seen.has(id)) return [];
    seen.add(id);
    if (kept.get(id)?.has(vg)) return [id];
    return (targetsAt(id, vg) ?? []).flatMap(t => owners(t, vg, seen));
  };

  let borrowedBytes = 0;
  let borrowedFormes = 0;
  const gaps: string[] = [];
  for (const id of Object.keys(formes).sort(cmp)) {
    const forme = formes[id]!;
    const versionGroups: LearnsetFile['versionGroups'] = {};
    const borrowedFrom: Record<string, string[]> = {};
    const borrowedGroups: string[] = [];
    for (const vg of sortedGroups) {
      let records = kept.get(id)?.get(vg);
      if (!records && targetsAt(id, vg)) {
        const from = [...new Set(owners(id, vg))].sort(cmp);
        if (from.length > 0) { records = effective(id, vg); borrowedFrom[vg] = from; borrowedGroups.push(vg); }
      }
      if (!records || records.size === 0) continue;
      const byMethod = new Map<string, LearnRecord[]>();
      for (const r of records.values()) (byMethod.get(r.method) ?? byMethod.set(r.method, []).get(r.method)!).push(r);
      const methods: Record<string, unknown[]> = {};
      for (const m of LEARN_METHODS) {
        const list = byMethod.get(m);
        if (!list) continue;
        list.sort((a, b) => (a.level ?? -1) - (b.level ?? -1) || (a.order ?? -1) - (b.order ?? -1) || cmp(a.move, b.move));
        methods[m] = list.map(encodeLearnEntry);
      }
      versionGroups[vg] = methods as LearnsetFile['versionGroups'][string];
    }
    if (Object.keys(versionGroups).length === 0) {
      if (pointer.has(id)) findings.push(note('learnset-borrowed', `${id} points to ${pointer.get(id)!.join(', ')}, which have no learnset in any version group, so ${id} has none`));
      linked[id] = forme;
      continue;
    }
    for (const vg of borrowedGroups) borrowedBytes += JSON.stringify(versionGroups[vg]).length;
    learnsets[id] = { versionGroups, ...(Object.keys(borrowedFrom).length ? { borrowedFrom } : {}) };
    if (borrowedGroups.length > 0) {
      borrowedFormes++;
      linked[id] = { ...forme, learnsetFrom: [...new Set(Object.values(borrowedFrom).flat())].sort(cmp) };
    } else linked[id] = forme;

    // Informational: rows in a later generation but none in an earlier group where the default forme has rows.
    const defaultGroups = formes[forme.species]?.id === id ? undefined : kept.get(forme.species);
    if (!pointer.has(id) && defaultGroups) {
      const own = Object.keys(versionGroups);
      const firstGen = Math.min(...own.map(g => generation.get(g) ?? 99));
      const missing = [...defaultGroups.keys()].filter(g => !own.includes(g) && (generation.get(g) ?? 0) < firstGen);
      if (missing.length > 0) gaps.push(`${id} (first rows gen ${firstGen}; ${forme.species} also has ${missing.sort(cmp).join(', ')})`);
    }
  }
  if (gaps.length > 0) findings.push(note('learnset-gaps', `${gaps.length} forme(s) have rows in a later group but none in an earlier group where their species has rows: ${gaps.join('; ')}`));
  if (input.championsMod) {
    const fromMod = (id: string) => learnsets[id]?.borrowedFrom?.[CHAMPIONS_GROUP]?.every(s => modFormes.has(s)) === true;
    const fallbackFormes = [...fallback.keys()].filter(id => learnsets[id]?.borrowedFrom?.[CHAMPIONS_GROUP] !== undefined).sort(cmp);
    const pointerFormes = Object.keys(learnsets).filter(id => !fallback.has(id) && !modFormes.has(id) && fromMod(id)).sort(cmp);
    findings.push(note('learnset-champions-mod', `Champions mod: ${modFormes.size} formes take their own mod rows; ${fallbackFormes.length} take their species' rows (${fallbackFormes.join(', ')}); ${pointerFormes.length} borrow mod rows through a pointer (${pointerFormes.join(', ')}); ${modPokeapiWins} formes the mod also lists keep their PokeAPI rows`));
  }
  findings.push(note('learnset-borrowed', `${borrowedFormes} formes borrow learnsets; the marked copies add ${borrowedBytes} bytes of minified entries (spec 13.3)`));

  // The marked copies must equal the union of their sources, and a group is owned or borrowed, never both.
  for (const [id, file] of Object.entries(learnsets)) {
    for (const [vg, from] of Object.entries(file.borrowedFrom ?? {})) {
      if (kept.get(id)?.has(vg)) findings.push(err('learnset-borrowed', `${id} owns and borrows in ${vg}`));
      const union = new Map<string, LearnRecord>();
      for (const s of from) for (const [k, r] of kept.get(s)?.get(vg) ?? []) if (!union.has(k)) union.set(k, r);
      const copy = file.versionGroups[vg]!;
      const count = Object.values(copy).reduce((n, l) => n + l.length, 0);
      if (count !== union.size) findings.push(err('learnset-borrowed', `${id} in ${vg}: the copy has ${count} entries, the union of ${from.join(' + ')} has ${union.size}`));
    }
  }
  return { learnsets, machines, formes: linked, findings };
}

/** Machine join (spec 12.3): every `machine` learn entry needs a machine for its (move, version group). */
export function checkMachineJoin(learnsets: Readonly<Record<string, LearnsetFile>>, machines: Readonly<Record<string, Readonly<Record<string, string>>>>): Finding[] {
  const missing = new Map<string, number>();
  for (const file of Object.values(learnsets)) {
    for (const [vg, methods] of Object.entries(file.versionGroups)) {
      for (const entry of methods.machine ?? []) {
        const move = typeof entry === 'string' ? entry : entry[0];
        if (!machines[vg]?.[move]) missing.set(`${vg}/${move}`, (missing.get(`${vg}/${move}`) ?? 0) + 1);
      }
    }
  }
  return [...missing].sort(([a], [b]) => cmp(a, b)).map(([key, n]) => err('learnset-machine-join', `machine learn entries for ${key} (${n} forme(s)) have no machine in machines.json`));
}
