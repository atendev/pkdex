import { isMissing, type Missing } from '../../src/missing.ts';
import { REFERENCE_GROUPS } from '../history/groups';
import type { Comparison } from '../history/conflicts';
import type { ExceptionSet } from '../pipeline/exceptions';
import type { Finding } from '../pipeline/report';
import { PRESENCE_KINDS } from '../schema/world.ts';
import { buildRosters, exceptionKey, parsePresenceKey, type PresenceEntity, type PresenceKind, type PresenceOverride, type PresenceState, type Roster } from './rosters';
import { checkPresence, checkShadowPage, learnsetRowTest, PRESENCE_CHECKS, type CheckRecord, type LearnRow } from '../checks/presence';
import { createScope, createVerdict, noAbilityInPlay } from './sources';
import { arceusBagItems, type ArceusBagMap } from './arceusBag';
import { createLaterDebut, formeDebuts, type FormDebutRow } from './debut';
import type { Resolution } from '../ids/crosswalk.ts';
import type { ShadowExtract } from '../history/bulbapediaShadow';
import type { ShadowLists } from '../history/xdCode';
import type { ZaMod } from '../history/zaMod';
import type { PresenceCoverage } from '../schema/world.ts';

/** A DLC group takes its roster from its base game (spec 10.2). */
export const DLC_BASE: Readonly<Record<string, string>> = {
  'the-isle-of-armor': 'sword-shield',
  'the-crown-tundra': 'sword-shield',
  'the-teal-mask': 'scarlet-violet',
  'the-indigo-disk': 'scarlet-violet',
  'mega-dimension': 'legends-za',
};

interface Record_ {
  id: string;
  /** A `no-source` marker is a value no source supplies: the entity is never `future` (spec 3.1). */
  introducedIn?: number | Missing;
  sourceIds: { showdown?: string; pokeapi?: string };
  type?: string;
  availability?: string;
  kind?: string;
  shadowPokemon?: CheckRecord['shadowPokemon'];
  learnsetFrom?: readonly string[];
}

export interface PresenceInput {
  versionGroups: Readonly<Record<string, { id: string; generation: number }>>;
  coverage: Readonly<Record<string, PresenceCoverage>>;
  /** Each group's `abilities` mechanic row (`tables/mechanics.json`). */
  abilitiesMechanic: Readonly<Record<string, { state: string; source?: string }>>;
  formes: Readonly<Record<string, Record_>>;
  moves: Readonly<Record<string, Record_>>;
  abilities: Readonly<Record<string, Record_>>;
  items: Readonly<Record<string, Record_>>;
  /** PokeAPI items by name, with their `itemgameindices` generations. */
  rawItems: readonly { name: string; itemgameindices: readonly { generation_id: number }[] }[];
  za: ZaMod;
  /** The Shadow moves of each game, read from its own move list. */
  shadowMoves: ShadowLists;
  /** Bulbapedia's Shadow move page, which must agree with the lists. */
  shadowPage?: ShadowExtract;
  /** PokeAPI `pokemon-form` rows and the forme build's resolution of each, for the debut-group rule. */
  formRows: readonly FormDebutRow[];
  formResolutions: Readonly<Record<string, Resolution>>;
  exceptions: ExceptionSet;
  /** PokeAPI learnset rows, for the learnset-row and Z-A listing checks. */
  learnRows: readonly LearnRow[];
  /** Row ids of `crosswalk/item-pkmn-only.json`. */
  itemPkmnOnly: readonly string[];
  /** The `history-conflicts` set, which can excuse a Z-A listing disagreement. */
  conflicts: ExceptionSet;
  /** The item numbers of PKHeX's Legends: Arceus bag lists. */
  arceusBag: readonly number[];
  arceusBagMap: ArceusBagMap;
}

export interface PresenceBuild {
  presence: Record<string, Roster>;
  counts: Record<string, number>;
  comparisons: Comparison[];
  findings: Finding[];
  /** Groups with a cell the debut-group rule made absent. */
  debutGroups: string[];
}

const error = (check: string, message: string): Finding => ({ severity: 'error', check, message });

const CITATION_TOKENS: readonly RegExp[] = [
  /PokeAPI `?[\w./{}-]*(?:\.(?:csv|json)\b|\w\/[\w{])/,
  /@pkmn(?:\/[a-z]+)? `?[\w./-]*(?:\.(?:ts|js|json)\b|\w\/\w)/,
  /pret\/[a-z0-9-]+ [0-9a-f]{7,40}\b/,
  /PKHeX [0-9a-f]{7,40}\b/,
];

/** Whether a reason holds `PokeAPI <file or endpoint>`, `@pkmn <path>`, `pret/<repo> <sha>` or `PKHeX <sha>`. Review checks what it cites. */
export const hasCitation = (reason: string): boolean => CITATION_TOKENS.some(token => token.test(reason));

const entityOf = (r: Record_, extra: Partial<PresenceEntity> = {}): PresenceEntity => ({
  id: r.id,
  ...(r.sourceIds.showdown !== undefined ? { showdown: r.sourceIds.showdown } : {}),
  ...(r.introducedIn !== undefined && !isMissing(r.introducedIn) ? { introducedIn: r.introducedIn } : {}),
  ...extra,
});

const sortedValues = (records: Readonly<Record<string, Record_>>): Record_[] => Object.keys(records).sort().map(k => records[k]!);

/** Builds every group's roster, the `presence.<vg>.<kind>` counts, and the PokeAPI item comparisons. */
export function buildPresence(input: PresenceInput): PresenceBuild {
  const findings: Finding[] = [];
  const groups = Object.values(input.versionGroups).map(g => ({ id: g.id, generation: g.generation })).sort((a, b) => (a.id < b.id ? -1 : 1));
  const groupIds = new Set(groups.map(g => g.id));

  const gameGenerations = new Map(input.rawItems.map(r => [r.name, [...new Set(r.itemgameindices.map(i => i.generation_id))].sort((a, b) => a - b)]));
  const entities: Record<PresenceKind, PresenceEntity[]> = {
    formes: sortedValues(input.formes).map(r => entityOf(r)),
    moves: sortedValues(input.moves).map(r => entityOf(r, r.type !== undefined ? { type: r.type } : {})),
    abilities: sortedValues(input.abilities).map(r => entityOf(r)),
    items: sortedValues(input.items).map(r => {
      const generations = r.sourceIds.pokeapi !== undefined ? gameGenerations.get(r.sourceIds.pokeapi) : undefined;
      return entityOf(r, generations?.length ? { gameGenerations: generations } : {});
    }),
  };

  const exceptions = new Map<string, PresenceState>();
  const accepted: (PresenceOverride & { key: string })[] = [];
  const cells = new Set<string>();
  // A roster entry covers the DLC groups that copy it, so their rows contradict it too.
  const namedInRows = (override: PresenceOverride): boolean => {
    const name = input[override.kind][override.id]?.sourceIds.pokeapi;
    const field = override.kind === 'formes' ? 'pokemon' : override.kind === 'moves' ? 'move' : undefined;
    return name !== undefined && field !== undefined
      && input.learnRows.some(r => r[field].name === name && (DLC_BASE[r.versiongroup.name] ?? r.versiongroup.name) === override.group);
  };
  const known = Object.fromEntries(PRESENCE_KINDS.map(k => [k, new Set(entities[k].map(e => e.id))])) as Record<PresenceKind, Set<string>>;
  for (const entry of input.exceptions.entries()) {
    const parsed = parsePresenceKey(entry.key, groupIds);
    if (typeof parsed === 'string') { findings.push(error('presence:exception', `exceptions/presence-unknown.json "${entry.key}": ${parsed}`)); continue; }
    if (!known[parsed.kind].has(parsed.id)) { findings.push(error('presence:exception', `exceptions/presence-unknown.json "${entry.key}": no ${parsed.kind} record "${parsed.id}"`)); continue; }
    if (DLC_BASE[parsed.group]) { findings.push(error('presence:exception', `exceptions/presence-unknown.json "${entry.key}": ${parsed.group} copies ${DLC_BASE[parsed.group]}, so name the base game`)); continue; }
    if (input.coverage[parsed.group]?.[parsed.kind] === 'not-in-sources') { findings.push(error('presence:exception', `exceptions/presence-unknown.json "${entry.key}": ${parsed.kind} is not-in-sources in ${parsed.group}, which has no roster key`)); continue; }
    if (cells.has(`${parsed.kind}:${parsed.id}:${parsed.group}`)) { findings.push(error('presence:exception', `exceptions/presence-unknown.json "${entry.key}": the cell already has an entry`)); continue; }
    cells.add(`${parsed.kind}:${parsed.id}:${parsed.group}`);
    if (parsed.state !== 'unknown' && !hasCitation(entry.reason)) findings.push(error('presence:exception', `exceptions/presence-unknown.json "${entry.key}": the reason has no citation (PokeAPI <file or endpoint>, @pkmn <path>, pret/<repo> <sha> or PKHeX <sha>)`));
    if (parsed.state === 'absent' && namedInRows(parsed)) findings.push(error('presence:exception', `exceptions/presence-unknown.json "${entry.key}": a PokeAPI learnset row in ${parsed.group} names it, so it is not absent`));
    exceptions.set(exceptionKey(parsed.kind, parsed.id, parsed.group, parsed.state), parsed.state);
    accepted.push({ key: entry.key, ...parsed });
  }
  for (const message of input.exceptions.errors) findings.push(error('presence:exception', message));

  const bag = arceusBagItems(input.arceusBag, input.arceusBagMap, known.items);
  for (const message of bag.errors) findings.push(error('presence:arceus-bag', `tables/pkhex-arceus-items.json: ${message}`));

  const sourceVerdict = createVerdict({ za: input.za, shadowMoves: input.shadowMoves });
  const laterDebut = createLaterDebut({ debuts: formeDebuts(input.formRows, input.formResolutions), versionGroups: input.versionGroups, dlcBase: DLC_BASE, za: input.za });
  const debutAbsent = (group: (typeof groups)[number], kind: PresenceKind, entity: PresenceEntity): boolean => {
    if (kind !== 'formes' || !laterDebut(group, entity.id)) return false;
    const source = sourceVerdict(group, kind, entity);
    return source === 'present' || source === 'unobtainable';
  };
  // A group whose `abilities` mechanic is `absent` has no ability at all, whatever its generation's table lists.
  const verdict: typeof sourceVerdict = (group, kind, entity) => {
    if (kind === 'items' && group.id === 'legends-arceus' && bag.items.has(entity.id)) return 'present';
    const mechanic = input.abilitiesMechanic[group.id];
    if (kind === 'abilities' && (mechanic?.state === 'absent' || noAbilityInPlay(mechanic))) return 'absent';
    return debutAbsent(group, kind, entity) ? 'absent' : sourceVerdict(group, kind, entity);
  };
  const inScope = createScope({ formes: entities.formes, arceusBag: bag.items });
  const presence = buildRosters({
    groups,
    coverage: input.coverage,
    entities,
    dlcBase: DLC_BASE,
    verdict,
    inScope,
    exceptions,
  });

  // An entry is used when its cell would read differently without it, or when a `present` one excuses check 22.
  // One the sources now agree with is reported stale.
  const entityOf_ = new Map(PRESENCE_KINDS.flatMap(kind => entities[kind].map(e => [`${kind}:${e.id}`, e] as const)));
  const rowTest = learnsetRowTest({ coverage: input.coverage, dlcBase: DLC_BASE, learnRows: input.learnRows, formes: Object.values(input.formes) });
  for (const entry of accepted) {
    const entity = entityOf_.get(`${entry.kind}:${entry.id}`)!;
    const group = groups.find(g => g.id === entry.group)!;
    const outOfScope = input.coverage[entry.group]?.[entry.kind] === 'partial' && !inScope(group, entry.kind, entity, presence[group.id]!);
    const baseline = outOfScope ? 'unknown' : verdict(group, entry.kind, entity);
    const reads: PresenceState = baseline === 'unobtainable' ? 'present' : baseline === 'unlisted' ? 'absent' : baseline;
    const excusesCheck22 = entry.state === 'present' && entry.kind === 'formes' && rowTest(group)?.(entry.id) === false;
    if (reads !== entry.state || excusesCheck22) input.exceptions.allows(entry.key);
  }

  const debutGroups: string[] = [];
  for (const group of groups) {
    if (input.coverage[group.id]?.formes === 'not-in-sources') continue;
    const absent: string[] = [];
    for (const entity of entities.formes) {
      if (!debutAbsent(group, 'formes', entity) || exceptions.has(exceptionKey('formes', entity.id, group.id, 'present'))) continue;
      if (namedInRows({ kind: 'formes', id: entity.id, group: group.id, state: 'absent' })) {
        findings.push(error(PRESENCE_CHECKS.debutLearnsetRow, `${group.id}: ${entity.id} debuts later by PokeAPI's form group, but a PokeAPI learnset row there names it; a cited present entry settles it`));
      }
      if (!cells.has(`formes:${entity.id}:${group.id}`)) absent.push(entity.id);
    }
    if (!absent.length) continue;
    debutGroups.push(group.id);
    findings.push({ severity: 'report', check: 'presence:debut-group-absent', message: `${group.id}: ${absent.length} formes absent by the debut-group rule: ${absent.join(', ')}` });
  }

  const counts: Record<string, number> = {};
  for (const group of groups) for (const kind of PRESENCE_KINDS) {
    const roster = presence[group.id]?.[kind];
    if (roster) counts[`presence.${group.id}.${kind}`] = roster.present.length;
  }

  const records = Object.fromEntries(PRESENCE_KINDS.map(kind => [kind, Object.entries(input[kind]).sort(([a], [b]) => (a < b ? -1 : 1)).map(([key, r]): CheckRecord => ({
    key, id: r.id, sourceIds: r.sourceIds,
    ...(r.introducedIn !== undefined ? { introducedIn: r.introducedIn } : {}),
    ...(r.availability !== undefined ? { availability: r.availability } : {}),
    ...(r.kind !== undefined ? { kind: r.kind } : {}),
    ...(r.type !== undefined ? { type: r.type } : {}),
    ...(r.shadowPokemon !== undefined ? { shadowPokemon: r.shadowPokemon } : {}),
    ...(r.learnsetFrom !== undefined ? { learnsetFrom: r.learnsetFrom } : {}),
  }))])) as Record<PresenceKind, CheckRecord[]>;
  findings.push(...checkPresence({
    groups, coverage: input.coverage, abilitiesMechanic: input.abilitiesMechanic, rosters: presence, records, exceptions, dlcBase: DLC_BASE,
    inScope: (group, kind, r, roster) => inScope(group, kind, { id: r.id, ...(r.sourceIds.showdown !== undefined ? { showdown: r.sourceIds.showdown } : {}), ...(r.type !== undefined ? { type: r.type } : {}) }, roster),
    learnRows: input.learnRows, itemPkmnOnly: input.itemPkmnOnly, conflicts: input.conflicts, shadowMoves: input.shadowMoves,
  }));

  findings.push(...checkShadowPage(input.shadowMoves, entities.moves.filter(m => m.type === 'shadow').map(m => m.id), input.shadowPage));

  // Where `@pkmn` and PokeAPI both have an item and disagree on presence at a reference group, the conflict goes through the
  // history gate (spec 6, check 27). A PokeAPI game index is game data, which includes items that are cut or out of battle,
  // while `@pkmn` is battle legality. So an item PokeAPI indexes and `@pkmn` lacks is counted, not a conflict. An item `@pkmn`
  // lists and PokeAPI indexes only for other generations (no index for this group's generation) is the conflict, since one source
  // is then missing a real item. An item PokeAPI never indexes gives PokeAPI no opinion, so the comparison skips it (an item with no `@pkmn` id reads `unlisted`).
  const comparisons: Comparison[] = [];
  const indexedOnly: Record<string, number> = {};
  for (const group of groups) {
    if (REFERENCE_GROUPS[group.generation] !== group.id || input.coverage[group.id]?.items !== 'sourced') continue;
    const roster = presence[group.id]?.items;
    if (!roster) continue;
    const present = new Set(roster.present);
    const unknown = new Set(roster.unknown ?? []);
    for (const item of entities.items) {
      if (item.showdown === undefined || !item.gameGenerations?.length || unknown.has(item.id)) continue;
      const indexed = item.gameGenerations.includes(group.generation);
      if (!present.has(item.id) && indexed) { indexedOnly[group.id] = (indexedOnly[group.id] ?? 0) + 1; continue; }
      comparisons.push({
        kind: 'item', id: item.id, fieldPath: 'presence', versionGroup: group.id,
        a: { source: 'showdown', value: present.has(item.id) },
        b: { source: 'pokeapi', value: indexed },
      });
    }
  }
  for (const [group, n] of Object.entries(indexedOnly).sort()) {
    findings.push({ severity: 'report', check: 'presence:item-indexed-only', message: `${group}: ${n} items have a PokeAPI game index and are absent in @pkmn (game data, not battle legality)` });
  }
  return { presence, counts, comparisons, findings, debutGroups };
}
