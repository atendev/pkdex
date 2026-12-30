import { isMissing } from '../../src/missing.ts';
import { PKMN_MODS } from '../history/mods';
import { REFERENCE_GROUPS, RELEASE_ORDER } from '../history/groups';
import type { ShadowExtract } from '../history/bulbapediaShadow';
import type { ShadowLists } from '../history/xdCode';
import type { ExceptionSet } from '../pipeline/exceptions';
import type { Finding } from '../pipeline/report';
import { PRESENCE_KINDS, type PresenceCoverage } from '../schema/world.ts';
import { exceptionKey, PRESENCE_STATES, type PresenceExceptions,type PresenceGroup, type PresenceKind, type Roster } from '../presence/rosters';
import { noAbilityInPlay, SHADOW_GROUPS } from '../presence/sources';

/** Spec Appendix A section B checks 20 to 23 and 28 to 31, and the listing checks for groups whose moves or formes a mod decides. */
export const PRESENCE_CHECKS = {
  beforeIntroduced: 'presence:20-before-introduced',
  availability: 'presence:21-availability',
  noLearnsetRow: 'presence:22-no-learnset-row',
  knownFormes: 'presence:23-known-formes',
  releaseOrder: 'presence:105-release-order',
  debutLearnsetRow: 'presence:106-debut-learnset-row',
  ids: 'presence:28-ids',
  dlcRoster: 'presence:29-dlc-roster',
  rosterShape: 'presence:30-roster-shape',
  shadow: 'presence:31-shadow',
  shadowPage: 'presence:31-shadow-page',
  shadowPokemon: 'presence:107-shadow-pokemon',
  absentMechanic: 'presence:43-absent-mechanic',
  unsourcedMechanic: 'presence:43-unsourced-mechanic',
  zaListing: 'presence:za-listing',
  letsGoListing: 'presence:lets-go-listing',
  championsLearnsets: 'presence:champions-learnsets',
} as const;

/** Check 23: formes that debuted in Platinum, so Diamond-Pearl takes a generation value that lists them without a learnset row. */
export const PLATINUM_DEBUT_FORMES: readonly string[] = ['giratina-origin', 'shaymin-sky', 'rotom-heat', 'rotom-wash', 'rotom-frost', 'rotom-fan', 'rotom-mow'];
export const PLATINUM_DEBUT_GROUP = 'diamond-pearl';
/** The formes check 23 expects absent in Diamond-Pearl: the Platinum debuts and the HeartGold-SoulSilver Pichu. */
export const DIAMOND_PEARL_LATER_FORMES: readonly string[] = [...PLATINUM_DEBUT_FORMES, 'pichu-spiky-eared'];

export interface CheckRecord {
  shadowPokemon?: readonly { game: string; moves: readonly string[]; purificationMoves: readonly string[] }[];
  /** The key the record sits under in its output table. */
  key: string;
  id: string;
  /** A marker object is left out of check 20: an entity whose `introducedIn` is a marker is never `future`. */
  introducedIn?: unknown;
  availability?: string;
  /** A forme's kind. */
  kind?: string;
  /** A move's type. */
  type?: string;
  learnsetFrom?: readonly string[];
  sourceIds: { showdown?: string; pokeapi?: string };
}

export interface LearnRow {
  pokemon: { name: string };
  move: { name: string };
  versiongroup: { name: string };
}

export interface PresenceCheckInput {
  /** The Shadow moves each game's own move list holds. */
  shadowMoves: ShadowLists;
  groups: readonly PresenceGroup[];
  coverage: Readonly<Record<string, PresenceCoverage>>;
  /** Each group's `abilities` mechanic state, which checks 43 read against the abilities roster. */
  abilitiesMechanic: Readonly<Record<string, { state: string; source?: string }>>;
  rosters: Readonly<Record<string, Roster>>;
  records: Readonly<Record<PresenceKind, readonly CheckRecord[]>>;
  /** Keys of `exceptions/presence-unknown.json` the build accepted, by `exceptionKey`. */
  exceptions: PresenceExceptions;
  dlcBase: Readonly<Record<string, string>>;
  /** In a partial kind, whether the source's scope covers the entity. */
  inScope: (group: PresenceGroup, kind: PresenceKind, record: CheckRecord, roster: Roster) => boolean;
  /** PokeAPI learnset rows. Check 22 reads them per group, and the Z-A check reads `legends-za`. */
  learnRows: readonly LearnRow[];
  /** `crosswalk/item-pkmn-only.json` row ids. */
  itemPkmnOnly: readonly string[];
  /** The history-conflict set. A `forme|move:<id>:presence:legends-za` entry excuses a Z-A listing disagreement. */
  conflicts: ExceptionSet;
}

const error = (check: string, message: string): Finding => ({ severity: 'error', check, message });

const LIST_LIMIT = 8;
const listed = (ids: readonly string[]): string => `${ids.slice(0, LIST_LIMIT).join(', ')}${ids.length > LIST_LIMIT ? `, and ${ids.length - LIST_LIMIT} more` : ''}`;

/** One finding for a set of ids, so a bad table reports once with a sample instead of thousands of lines. */
function report(out: Finding[], check: string, where: string, problem: string, ids: readonly string[]): void {
  if (ids.length) out.push(error(check, `${where}: ${ids.length} ${problem}: ${listed(ids)}`));
}

const byCodePoint = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const isSorted = (ids: readonly string[]): boolean => ids.every((id, i) => i === 0 || byCodePoint(ids[i - 1]!, id) < 0);

/** A group whose presence is the generation's `@pkmn/data` value: not a reference group, not a sub-mod group, not a Z-A, DLC or unsourced group. */
export function takesGenerationPresence(group: PresenceGroup, dlcBase: Readonly<Record<string, string>>): boolean {
  return REFERENCE_GROUPS[group.generation] !== group.id && !(group.id in PKMN_MODS) && !(group.id in dlcBase) && !['legends-arceus', 'legends-za'].includes(group.id);
}

const GENERATION_IN_ID = /(^|-)(gen\d+|generation)(-|$)/;

/** A multi-word version-group ID inside an entity ID, such as `pikachu-sword-shield`. Single-word groups collide with real names (`yellow`, `crystal`). */
function carriesGame(id: string, groupIds: readonly string[]): boolean {
  return groupIds.some(g => g.includes('-') && `-${id}-`.includes(`-${g}-`));
}

/** Ticket 096: every forme the `champions` roster holds as present or unobtainable has a `champions` learnset, owned or borrowed. */
export function checkChampionsLearnsets(
  roster: Readonly<{ present?: readonly string[]; unobtainable?: readonly string[] }> | undefined,
  learnsets: Readonly<Record<string, { versionGroups: Readonly<Record<string, unknown>> }>>,
): Finding[] {
  if (!roster) return [];
  const missing = [...(roster.present ?? []), ...(roster.unobtainable ?? [])].filter(id => learnsets[id]?.versionGroups.champions === undefined);
  const out: Finding[] = [];
  report(out, PRESENCE_CHECKS.championsLearnsets, 'champions formes', 'present formes with no champions learnset (ticket 096)', missing);
  return out;
}

/** Check 105: the release-order constant names every version group exactly once. */
export function checkReleaseOrder(groups: readonly string[], order: readonly string[] = RELEASE_ORDER): Finding[] {
  const out: Finding[] = [];
  const known = new Set(groups);
  report(out, PRESENCE_CHECKS.releaseOrder, 'RELEASE_ORDER', 'version groups it does not name', groups.filter(g => !order.includes(g)));
  report(out, PRESENCE_CHECKS.releaseOrder, 'RELEASE_ORDER', 'names listed twice', order.filter((g, i) => order.indexOf(g) !== i));
  report(out, PRESENCE_CHECKS.releaseOrder, 'RELEASE_ORDER', 'names that are no version group', order.filter(g => !known.has(g)));
  return out;
}

function checkBeforeIntroduced(input: PresenceCheckInput, out: Finding[]): void {
  for (const group of input.groups) {
    const roster = input.rosters[group.id];
    if (!roster) continue;
    for (const kind of PRESENCE_KINDS) {
      const present = new Set(roster[kind]?.present ?? []);
      const early = input.records[kind].filter(r => !isMissing(r.introducedIn) && typeof r.introducedIn === 'number' && r.introducedIn > group.generation && present.has(r.id)).map(r => `${r.id} (${r.introducedIn as number})`);
      report(out, PRESENCE_CHECKS.beforeIntroduced, `${group.id} ${kind}`, `entities present before their introducedIn (generation ${group.generation})`, early);
    }
  }
}

function checkAvailability(input: PresenceCheckInput, out: Finding[]): void {
  const roster = input.rosters['scarlet-violet'];
  if (!roster) { out.push(error(PRESENCE_CHECKS.availability, 'scarlet-violet has no roster')); return; }
  for (const kind of PRESENCE_KINDS) {
    const kindRoster = roster[kind];
    if (!kindRoster) { out.push(error(PRESENCE_CHECKS.availability, `scarlet-violet roster has no ${kind} key`)); continue; }
    const present = new Set(kindRoster.present);
    const unobtainable = new Set(kindRoster.unobtainable ?? []);
    const wrongPresence: string[] = [];
    const wrongMark: string[] = [];
    const gmax: string[] = [];
    for (const record of input.records[kind]) {
      if (record.availability === undefined) continue;
      const here = record.availability === 'standard' || record.availability === 'unobtainable';
      if (present.has(record.id) !== here) wrongPresence.push(`${record.id} (${record.availability}, ${present.has(record.id) ? 'present' : 'absent'})`);
      else if (here && unobtainable.has(record.id) !== (record.availability === 'unobtainable')) wrongMark.push(record.id);
      if (kind === 'formes' && record.kind === 'gmax' && record.availability !== 'past') gmax.push(record.id);
    }
    report(out, PRESENCE_CHECKS.availability, `scarlet-violet ${kind}`, 'entities whose availability and presence disagree', wrongPresence);
    report(out, PRESENCE_CHECKS.availability, `scarlet-violet ${kind}`, 'entities whose unobtainable mark and availability disagree', wrongMark);
    report(out, PRESENCE_CHECKS.availability, 'scarlet-violet formes', 'Gigantamax formes whose availability is not past', gmax);
  }
}

/**
 * For a group check 22 runs on, whether a forme has a PokeAPI learnset row there, its own or through `learnsetFrom`.
 * Any other group gives undefined.
 */
export function learnsetRowTest(
  input: Pick<PresenceCheckInput, 'coverage' | 'dlcBase' | 'learnRows'> & { formes: readonly Pick<CheckRecord, 'id' | 'sourceIds' | 'learnsetFrom'>[] },
): (group: PresenceGroup) => ((id: string) => boolean) | undefined {
  const rowsByGroup = new Map<string, Set<string>>();
  for (const row of input.learnRows) {
    const group = row.versiongroup.name;
    let names = rowsByGroup.get(group);
    if (!names) rowsByGroup.set(group, (names = new Set()));
    names.add(row.pokemon.name);
  }
  const byId = new Map(input.formes.map(r => [r.id, r]));
  return group => {
    if (!takesGenerationPresence(group, input.dlcBase) || input.coverage[group.id]?.formes !== 'sourced') return undefined;
    const names = rowsByGroup.get(group.id);
    if (!names?.size) return undefined;
    const hasRow = (id: string, seen = new Set<string>()): boolean => {
      const record = byId.get(id);
      if (!record || seen.has(id)) return false;
      seen.add(id);
      if (record.sourceIds.pokeapi !== undefined && names.has(record.sourceIds.pokeapi)) return true;
      return (record.learnsetFrom ?? []).some(from => hasRow(from, seen));
    };
    return id => hasRow(id);
  };
}

/** Whether an override already says what the cell reads, so no check needs to ask about it. */
const overridden = (input: PresenceCheckInput, kind: PresenceKind, id: string, group: string): boolean =>
  PRESENCE_STATES.some(state => input.exceptions.has(exceptionKey(kind, id, group, state)));

function checkLearnsetRows(input: PresenceCheckInput, out: Finding[]): void {
  const rowTest = learnsetRowTest({ coverage: input.coverage, dlcBase: input.dlcBase, learnRows: input.learnRows, formes: input.records.formes });
  const records = new Set(input.records.formes.map(r => r.id));
  const known = new Set(DIAMOND_PEARL_LATER_FORMES);
  for (const group of input.groups) {
    const hasRow = rowTest(group);
    if (!hasRow) continue;
    const present = input.rosters[group.id]?.formes?.present ?? [];
    const missing: string[] = [];
    for (const id of present) {
      if (!records.has(id) || overridden(input, 'formes', id, group.id)) continue;
      if (group.id === PLATINUM_DEBUT_GROUP && known.has(id)) continue;
      if (!hasRow(id)) missing.push(id);
    }
    report(out, PRESENCE_CHECKS.noLearnsetRow, group.id, 'formes present by generation value with no PokeAPI learnset row and no presence-unknown entry', missing);
  }
}

function checkKnownFormes(input: PresenceCheckInput, out: Finding[]): void {
  const roster = input.rosters[PLATINUM_DEBUT_GROUP];
  if (!roster?.formes) return;
  const present = new Set(roster.formes.present);
  const ids = new Set(input.records.formes.map(r => r.id));
  const missing = DIAMOND_PEARL_LATER_FORMES.filter(id => ids.has(id) && present.has(id) && !overridden(input, 'formes', id, PLATINUM_DEBUT_GROUP));
  report(out, PRESENCE_CHECKS.knownFormes, PLATINUM_DEBUT_GROUP, 'later-debut formes read present, though the debut-group rule should make them absent', missing);
}

function checkIds(input: PresenceCheckInput, out: Finding[]): void {
  const groupIds = input.groups.map(g => g.id);
  for (const kind of PRESENCE_KINDS) {
    const records = input.records[kind];
    report(out, PRESENCE_CHECKS.ids, kind, 'records sit under a key that is not their id', records.filter(r => r.key !== r.id).map(r => `${r.key} -> ${r.id}`));
    const seen = new Set<string>();
    report(out, PRESENCE_CHECKS.ids, kind, 'ids used by two records', records.filter(r => { const dup = seen.has(r.id); seen.add(r.id); return dup; }).map(r => r.id));
    report(out, PRESENCE_CHECKS.ids, kind, 'ids that carry a generation or game', records.filter(r => GENERATION_IN_ID.test(r.id) || carriesGame(r.id, groupIds)).map(r => r.id));
  }
  const items = new Map(input.records.items.map(r => [r.id, r]));
  const rows = new Set(input.itemPkmnOnly);
  report(out, PRESENCE_CHECKS.ids, 'crosswalk/item-pkmn-only.json', 'rows with no item record, or an item that has a PokeAPI id', input.itemPkmnOnly.filter(id => { const r = items.get(id); return !r || r.sourceIds.pokeapi !== undefined; }));
  report(out, PRESENCE_CHECKS.ids, 'items', 'items with no PokeAPI id and no crosswalk/item-pkmn-only.json row', input.records.items.filter(r => r.sourceIds.pokeapi === undefined && r.sourceIds.showdown !== undefined && !rows.has(r.id)).map(r => r.id));
}

function checkDlcRosters(input: PresenceCheckInput, out: Finding[]): void {
  const groupIds = new Set(input.groups.map(g => g.id));
  for (const [dlc, base] of Object.entries(input.dlcBase)) {
    if (!groupIds.has(dlc)) continue;
    const a = input.rosters[dlc];
    const b = input.rosters[base];
    if (!a || !b) { out.push(error(PRESENCE_CHECKS.dlcRoster, `${dlc} or its base ${base} has no roster`)); continue; }
    if (JSON.stringify(a) !== JSON.stringify(b)) out.push(error(PRESENCE_CHECKS.dlcRoster, `${dlc}: the roster is not byte-equal to ${base}'s`));
  }
}

function checkRosterShape(input: PresenceCheckInput, out: Finding[]): void {
  const groupIds = new Set(input.groups.map(g => g.id));
  for (const id of Object.keys(input.rosters)) if (!groupIds.has(id)) out.push(error(PRESENCE_CHECKS.rosterShape, `roster ${id} is not a version group`));
  for (const group of input.groups) {
    const roster = input.rosters[group.id];
    if (!roster) { out.push(error(PRESENCE_CHECKS.rosterShape, `${group.id} has no roster`)); continue; }
    const coverage = input.coverage[group.id];
    for (const kind of PRESENCE_KINDS) {
      const where = `${group.id} ${kind}`;
      const state = coverage?.[kind];
      const kindRoster = roster[kind];
      if (state === 'not-in-sources') { if (kindRoster) out.push(error(PRESENCE_CHECKS.rosterShape, `${where}: has a key though coverage is not-in-sources`)); continue; }
      if (!kindRoster) { out.push(error(PRESENCE_CHECKS.rosterShape, `${where}: has no key though coverage is ${state ?? 'missing'}`)); continue; }
      const records = input.records[kind];
      const ids = new Set(records.map(r => r.id));
      const lists = { present: kindRoster.present, unobtainable: kindRoster.unobtainable ?? [], unknown: kindRoster.unknown ?? [] };
      for (const [name, list] of Object.entries(lists)) {
        if (!isSorted(list)) out.push(error(PRESENCE_CHECKS.rosterShape, `${where}: ${name} is not sorted by code point without repeats`));
        report(out, PRESENCE_CHECKS.rosterShape, where, `${name} ids that are no ${kind} record`, list.filter(id => !ids.has(id)));
      }
      const present = new Set(lists.present);
      report(out, PRESENCE_CHECKS.rosterShape, where, 'unobtainable ids missing from present', lists.unobtainable.filter(id => !present.has(id)));
      report(out, PRESENCE_CHECKS.rosterShape, where, 'ids both present and unknown', lists.unknown.filter(id => present.has(id)));
      const unknown = new Set(lists.unknown);
      const wrongUnknown: string[] = [];
      const missingUnknown: string[] = [];
      const exceptionGroup = input.dlcBase[group.id] ?? group.id;
      for (const record of records) {
        const excused = input.exceptions.has(exceptionKey(kind, record.id, exceptionGroup, 'unknown'));
        const outOfScope = state === 'partial' && !input.inScope(group, kind, record, roster);
        const expected = excused || (outOfScope && !overridden(input, kind, record.id, exceptionGroup));
        if (unknown.has(record.id) && !expected) wrongUnknown.push(record.id);
        if (!unknown.has(record.id) && expected) missingUnknown.push(record.id);
      }
      report(out, PRESENCE_CHECKS.rosterShape, where, 'unknown ids that are neither a presence-unknown entry nor outside the partial scope', wrongUnknown);
      report(out, PRESENCE_CHECKS.rosterShape, where, 'presence-unknown or out-of-scope entities missing from unknown', missingUnknown);
    }
  }
}

function checkShadow(input: PresenceCheckInput, out: Finding[]): void {
  const shadow = input.records.moves.filter(r => r.type === 'shadow').map(r => r.id);
  // Types have no roster: the Shadow type is derived from the groups holding Shadow moves, so only the move side can disagree.
  for (const group of input.groups) {
    const present = new Set(input.rosters[group.id]?.moves?.present ?? []);
    const here = shadow.filter(id => present.has(id));
    if (!SHADOW_GROUPS.includes(group.id)) {
      report(out, PRESENCE_CHECKS.shadow, group.id, 'Shadow moves present outside Colosseum and XD', here);
      continue;
    }
    const listed = input.shadowMoves[group.id];
    if (!listed?.size) { out.push(error(PRESENCE_CHECKS.shadow, `${group.id}: its move list gives no Shadow move`)); continue; }
    report(out, PRESENCE_CHECKS.shadow, group.id, 'Shadow moves of its move list not present', shadow.filter(id => listed.has(id) && !present.has(id)));
    report(out, PRESENCE_CHECKS.shadow, group.id, 'Shadow moves present that its move list leaves out', here.filter(id => !listed.has(id)));
  }
}

function checkShadowPokemon(input: PresenceCheckInput, out: Finding[]): void {
  const present = new Map(SHADOW_GROUPS.map(group => [group, new Set(input.rosters[group]?.moves?.present ?? [])]));
  const shadow = new Set(input.records.moves.filter(r => r.type === 'shadow').map(r => r.id));
  const wrong = input.records.formes.flatMap(forme => (forme.shadowPokemon ?? []).flatMap(row =>
    [...row.moves, ...row.purificationMoves].filter(move => shadow.has(move) && !present.get(row.game)!.has(move)).map(move => `${forme.id} ${row.game} ${move}`)));
  report(out, PRESENCE_CHECKS.shadowPokemon, 'shadowPokemon', 'Shadow moves held in a game where they are not present', wrong);
}

/** Bulbapedia's Shadow move page must give each game the Shadow moves its own move list leaves it. Without the page the lists decide alone. */
export function checkShadowPage(lists: ShadowLists, candidates: readonly string[], page: ShadowExtract | undefined): Finding[] {
  if (!page) return [{ severity: 'warn', check: PRESENCE_CHECKS.shadowPage, message: "Bulbapedia's Shadow move page is missing, so the games' move lists decide their Shadow moves alone" }];
  const out: Finding[] = [];
  const rows = Object.entries(page);
  for (const group of SHADOW_GROUPS) {
    const listed = lists[group] ?? new Set<string>();
    const paged = new Set(rows.filter(([, row]) => row.game === group).map(([key]) => key.slice(group.length + 1)));
    report(out, PRESENCE_CHECKS.shadowPage, group, 'Shadow moves in its move list and not on the Bulbapedia page', candidates.filter(id => listed.has(id) && !paged.has(id)));
    report(out, PRESENCE_CHECKS.shadowPage, group, 'Shadow moves on the Bulbapedia page and not in its move list', [...paged].filter(id => !listed.has(id)));
  }
  return out;
}

/**
 * Check 43, built for abilities: a group whose `abilities` mechanic is `absent` has no present ability, an exception included.
 * A second check: a group whose mechanic is `not-in-sources` has no abilities roster key, so it states nothing the sources lack.
 */
function checkAbilitiesMechanic(input: PresenceCheckInput, out: Finding[]): void {
  for (const group of input.groups) {
    const mechanic = input.abilitiesMechanic[group.id];
    const state = mechanic?.state;
    const abilities = input.rosters[group.id]?.abilities;
    if ((state === 'absent' || noAbilityInPlay(mechanic)) && abilities) report(out, PRESENCE_CHECKS.absentMechanic, group.id, 'abilities present though the abilities mechanic is absent', abilities.present);
    if (state === 'not-in-sources' && abilities) out.push(error(PRESENCE_CHECKS.unsourcedMechanic, `${group.id}: the roster has an abilities key though the abilities mechanic is not-in-sources`));
  }
}

const LISTINGS = [
  { group: 'legends-za', kinds: ['formes', 'moves'], check: PRESENCE_CHECKS.zaListing, mod: 'gen9legends' },
  // Let's Go formes come from the mod's FormatsData, which PokeAPI's battle-only rows do not match.
  { group: 'lets-go-pikachu-lets-go-eevee', kinds: ['moves'], check: PRESENCE_CHECKS.letsGoListing, mod: 'gen7letsgo' },
] as const;

/** PokeAPI rows of a mod-decided group name a forme or move its roster lacks. A cited `present` entry or a history-conflicts `presence` entry excuses one. */
function checkListing(input: PresenceCheckInput, out: Finding[], { group, kinds, check, mod }: (typeof LISTINGS)[number]): void {
  const roster = input.rosters[group];
  if (!roster) return;
  const lookups = {
    formes: new Map(input.records.formes.flatMap(r => (r.sourceIds.pokeapi !== undefined ? [[r.sourceIds.pokeapi, r.id] as const] : []))),
    moves: new Map(input.records.moves.flatMap(r => (r.sourceIds.pokeapi !== undefined ? [[r.sourceIds.pokeapi, r.id] as const] : []))),
  };
  const listing = { formes: new Set<string>(), moves: new Set<string>() };
  for (const row of input.learnRows) {
    if (row.versiongroup.name !== group) continue;
    const forme = lookups.formes.get(row.pokemon.name);
    const move = lookups.moves.get(row.move.name);
    if (forme !== undefined) listing.formes.add(forme);
    if (move !== undefined) listing.moves.add(move);
  }
  const conflictKind = { formes: 'forme', moves: 'move' } as const;
  for (const kind of kinds) {
    const kindRoster = roster[kind];
    if (!kindRoster) continue;
    const present = new Set(kindRoster.present);
    const unexcused: string[] = [];
    for (const id of [...listing[kind]].sort(byCodePoint)) {
      if (present.has(id)) continue;
      if (input.conflicts.allows(`${conflictKind[kind]}:${id}:presence:${group}`)) continue;
      unexcused.push(id);
    }
    report(out, check, `${group} ${kind}`, `PokeAPI ${group} ${kind} the ${mod} mod leaves out, with no exception`, unexcused);
  }
}

/** Every roster check. Each finding carries its own check id from `PRESENCE_CHECKS`. */
export function checkPresence(input: PresenceCheckInput): Finding[] {
  const out: Finding[] = [];
  checkBeforeIntroduced(input, out);
  checkAvailability(input, out);
  checkLearnsetRows(input, out);
  checkKnownFormes(input, out);
  checkIds(input, out);
  checkDlcRosters(input, out);
  checkRosterShape(input, out);
  checkShadow(input, out);
  checkShadowPokemon(input, out);
  checkAbilitiesMechanic(input, out);
  for (const listing of LISTINGS) checkListing(input, out, listing);
  return out;
}
