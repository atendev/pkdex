/** Turns the blocks read from Bulbapedia into trainer battles, and joins the two kinds of table where both hold a battle. */

import type { BulbapediaForms } from '../history/spawnRows';
import type { TrainerBlock, TrainerMonRow, TrainerPage, TrainerRow, Value } from '../history/bulbapediaTrainers';
import { readCaption, readGames, readNote, type NoteReading, type NoteTable } from '../history/trainerConditions';
import type { Trainer, TrainerBattle, TrainerCondition, TrainerPokemon, TrainerTeam, TrainerTeamCondition } from '../../src/records';
import { idOf, numberBattles, trainerFiles, type TrainerIds, type UnnumberedBattle } from './trainers';

/** The joins from a page's words to pkdex ids. Each gives nothing for a name it does not know. */
export interface TrainerContext {
  notes: NoteTable;
  forme(dex: string, form: string | undefined): string | undefined;
  item(name: string): string | undefined;
  move(name: string): string | undefined;
  ability(name: string): string | undefined;
  type(name: string): string | undefined;
  location(name: string): string | undefined;
  /** The region of a location, else the one a place's name says, as in `Victory Road (Kanto)`. */
  region(location: string | undefined, name: string): string | undefined;
  facility(page: string): string | undefined;
  /** The games of a page whose own marks are wider than the place exists in. */
  games(page: string): string[] | undefined;
  /** The location of a page that is named for a facility and not for the place it stands in. */
  place(page: string): string | undefined;
}

/** `dropped` is the conditions that cost a value of a battle that still ships. */
export type BlockResult = { battle: UnnumberedBattle; dropped: string[] } | { reason: string };

/** A block that cannot ship, by the reason it is listed under. */
class Leftover extends Error {}

const need = <T>(value: T | undefined, what: string): T => {
  if (value === undefined) throw new Leftover(`unknown ${what}`);
  return value;
};

const holds = (when: TrainerTeamCondition) => JSON.stringify(Object.entries(when).sort(([a], [b]) => (a < b ? -1 : 1)));

/** Whether every key of `part` holds in `when`. */
const within = (part: TrainerTeamCondition, when: TrainerTeamCondition) => Object.entries(part).every(([name, value]) => when[name as keyof TrainerTeamCondition] === value);

/** Each condition of one list with each of the other. */
const both = (a: readonly TrainerTeamCondition[], b: readonly TrainerTeamCondition[]): TrainerTeamCondition[] =>
  a.length === 0 ? [...b] : a.flatMap(x => b.map(y => ({ ...x, ...y })));

function read(note: string, context: TrainerContext): NoteReading {
  const reading = readNote(note, context.notes);
  if (!reading) throw new Error(`Trainers: a note that tables/trainer-conditions.json does not list: ${note}`);
  return reading;
}

interface Scope {
  context: TrainerContext;
  games: readonly string[];
  dropped: string[];
}

/** The value of a cell under one condition: the one noted for it, else the one that holds without a condition. A value noted for another condition is never used. */
function pick(values: readonly Value[] | undefined, when: TrainerTeamCondition | undefined, { context, games, dropped }: Scope): string | undefined {
  let base: string | undefined;
  let partly: string | undefined;
  for (const { v, note } of values ?? []) {
    const reading: NoteReading = note ? read(note, context) : { kind: 'base' };
    if (reading.kind === 'when') {
      if (when && reading.when.some(w => holds(w) === holds(when))) return v;
      if (when && reading.when.some(w => within(w, when))) partly ??= v;
    } else if (reading.kind === 'values') {
      const stated = when?.difficulty && reading.values[when.difficulty];
      if (stated !== undefined) return String(stated);
      base ??= v;
    } else if (reading.kind === 'unstated') dropped.push(note!);
    else if (reading.kind === 'games' && !games.every(id => reading.games.includes(id))) dropped.push(note!);
    else base ??= v;
  }
  return partly ?? base;
}

const number = (text: string | undefined) => (text !== undefined && /^[\d,]+$/.test(text) ? Number(text.replaceAll(',', '')) : undefined);

/** The ways a table writes a sex. Anything else, such as `both`, states none. */
const GENDERS: Readonly<Record<string, 'M' | 'F'>> = { M: 'M', male: 'M', '♂': 'M', F: 'F', female: 'F', '♀': 'F' };

function member(row: TrainerMonRow, when: TrainerTeamCondition | undefined, scope: Scope): TrainerPokemon {
  const { context } = scope;
  const level = number(pick(row.level, when, scope));
  const gender = GENDERS[pick(row.gender, when, scope) ?? ''];
  const item = pick(row.item, when, scope);
  // A cell may say that there is no item, or that the ability is not known.
  const held = item && !/^(no|none)$/i.test(item) ? item : undefined;
  const ability = row.ability && row.ability !== 'Unknown' ? row.ability : undefined;
  return {
    forme: need(context.forme(row.dex, row.form), `Pokémon ${row.dex}${row.form ? ` ${row.form}` : ''}`) as TrainerPokemon['forme'],
    ...(level !== undefined && { level }),
    ...(gender && { gender }),
    ...(ability && { ability: need(context.ability(ability), `ability ${ability}`) as TrainerPokemon['ability'] }),
    ...(held && { heldItem: need(context.item(held), `item ${held}`) as TrainerPokemon['heldItem'] }),
    ...(row.moves && { moves: row.moves.map(m => need(context.move(m), `move ${m}`)) as TrainerPokemon['moves'] }),
    ...(row.tera && { teraType: need(context.type(row.tera), `Tera Type ${row.tera}`) as TrainerPokemon['teraType'] }),
    ...(row.shadow && { shadow: true as const }),
    ...(row.shiny && { shiny: true as const }),
  };
}

/** Every condition some value of the row is noted for. */
function conditions(row: TrainerRow, context: TrainerContext): TrainerTeamCondition[] {
  const cells = [row.prize, ...row.mons.flatMap(m => [m.level ?? [], m.item ?? [], m.gender ?? []])];
  const found = new Map<string, TrainerTeamCondition>();
  for (const { note } of cells.flat()) {
    if (!note) continue;
    const reading = read(note, context);
    const whens = reading.kind === 'when' ? reading.when : reading.kind === 'values' ? (['easy', 'normal', 'challenge'] as const).flatMap(d => (reading.values[d] === undefined ? [] : [{ difficulty: d }])) : [];
    for (const when of whens) found.set(holds(when), when);
  }
  return [...found.values()];
}

function trainer(row: TrainerRow, scope: Scope, battle: { condition?: TrainerCondition; unused?: true }, captioned: TrainerTeamCondition | undefined): Trainer {
  const { context } = scope;
  let named: TrainerTeamCondition[] = captioned ? [captioned] : [];
  let battleType: TrainerTeam['battleType'];
  for (const note of row.notes ?? []) {
    const reading = read(note, context);
    if (reading.kind === 'unstated') throw new Leftover(`condition that cannot be expressed: ${note}`);
    if (reading.kind === 'when') named = both(named, reading.when);
    if (reading.kind === 'condition') battle.condition = { ...battle.condition, ...reading.condition };
    if (reading.kind === 'battleType') battleType = reading.battleType;
    if (reading.kind === 'unused') battle.unused = true;
  }
  const valued = conditions(row, context);
  // A condition of the caption or name holds for the whole row. Each noted value makes a team under it, and the values without a note make the last one.
  const all: (TrainerTeamCondition | undefined)[] = named.length > 0 ? named.flatMap(n => [...valued.map(v => ({ ...n, ...v })), n]) : [...valued, undefined];
  const distinct = [...new Map(all.map(when => [when && holds(when), when])).values()];
  // Where every level is noted for some condition, there is no team without one. The same holds for the prize of the team that adds no noted condition; a team
  // under a noted condition ships without a prize where none is noted for it.
  const plain = (when: TrainerTeamCondition | undefined) => !when || named.some(n => holds(n) === holds(when));
  const stated = distinct.filter(when => [...(plain(when) ? [row.prize] : []), ...row.mons.map(m => m.level)].every(cell => !cell?.some(v => v.note && read(v.note, context).kind === 'when') || pick(cell, when, scope) !== undefined));
  const whens = stated.length > 0 ? stated : distinct;
  const teams = whens.map((when): TrainerTeam => {
    const prize = pick(row.prize, when, scope);
    const amount = prize === 'None' ? 0 : number(prize);
    return {
      ...(when && { when }),
      ...(battleType && { battleType }),
      ...(amount !== undefined && { prize: amount === 0 ? { amount } : { amount, currency: 'pokedollar' as const } }),
      members: row.mons.map(m => member(m, when, scope)),
    };
  });
  return { ...(row.class && { class: idOf(row.class) }), ...(row.name && { name: row.name }), teams };
}

export function blockToBattle(block: TrainerBlock, page: string, context: TrainerContext): BlockResult {
  const caption = block.caption === undefined ? {} : readCaption(block.caption);
  if (!caption) return { reason: `caption that cannot be expressed: ${block.caption}` };
  const location = context.place(page) ?? context.location(block.location ?? page);
  const games = context.games(page) ?? caption.games ?? readGames(block, context.region(location, block.location ?? page));
  if (!games) return { reason: 'no game stated' };
  if (games.length === 0) return { reason: 'game that pkdex does not hold' };
  const scope: Scope = { context, games, dropped: [] };
  const facts: { condition?: TrainerCondition; unused?: true } = {};
  try {
    const trainers = block.trainers.map(row => trainer(row, scope, facts, caption.when));
    const facility = context.facility(block.location ?? page) ?? context.facility(page);
    return {
      battle: {
        games: games as TrainerBattle['games'],
        ...(location && { location: location as TrainerBattle['location'] }),
        ...(facility && { facility }),
        // Two opponents may also face the player alone, so only a table that says Multi Battle makes one.
        ...(trainers.length > 1 && [...block.headings, ...block.trainers.flatMap(t => t.notes ?? [])].some(text => /Multi Battle/.test(text)) && { multi: true as const }),
        ...facts,
        trainers,
      },
      dropped: [...new Set(scope.dropped)],
    };
  } catch (error) {
    if (error instanceof Leftover) return { reason: error.message };
    throw error;
  }
}

export interface FoundBattle {
  kind: TrainerBlock['kind'];
  /** The title of the page that has the table. */
  page: string;
  battle: UnnumberedBattle;
  /** For a captioned block: the headings it stands under. Blocks of one group, place and people are one battle with a team each. */
  group?: string;
}

const people = ({ games, location, facility, trainers }: UnnumberedBattle) => [games, location ?? facility, trainers.map(t => [t.class, t.name])];

/** Joins the captioned blocks of one battle, each of which holds one team. */
function gather(found: readonly FoundBattle[]): FoundBattle[] {
  const groups = new Map<string, FoundBattle>();
  return found.flatMap(one => {
    if (one.group === undefined) return [one];
    const same = JSON.stringify([one.kind, one.group, people(one.battle)]);
    const kept = groups.get(same);
    if (!kept) {
      const copy = { ...one, battle: structuredClone(one.battle) };
      groups.set(same, copy);
      return [copy];
    }
    kept.battle.trainers.forEach((t, i) => t.teams.push(...one.battle.trainers[i]!.teams));
    return [];
  });
}

type Found = Pick<FoundBattle, 'kind' | 'page' | 'battle'>;

/** Which table's values are kept: the page of the person fought, then any team block, then a location table. */
const rank = ({ kind, page, battle }: Found) => (kind === 'row' ? 2 : battle.trainers.some(t => t.name && page.startsWith(t.name)) ? 0 : 1);

/**
 * Two pages that each have a table of one person are one battle written twice. A grunt, or two tables of one page, may be two trainers who look alike.
 */
function writtenTwice(a: Found, b: Found): boolean {
  const lines = ({ battle }: Found) => JSON.stringify(battle.trainers.map(t => t.teams.map(lineUp).toSorted()));
  return a.page !== b.page && b.battle.trainers.every(t => t.name && !/grunt/i.test(t.name)) && lines(a) === lines(b);
}

/** Who fights where and in which games, without the names, which two tables may write at different lengths. */
const meeting = ({ games, location, facility, trainers }: UnnumberedBattle) => [games, location ?? facility, trainers.map(t => t.class)];

/** The order of a team says nothing, so two tables may list one team in two orders. */
const speciesOf = (team: TrainerTeam) => JSON.stringify([team.when && holds(team.when), team.members.map(m => m.forme).toSorted()]);

/** What two tables of one battle cannot differ in: also under which conditions, and with which Pokémon. */
const sameBattle = (battle: UnnumberedBattle) => JSON.stringify([meeting(battle), battle.trainers.map(t => t.teams.map(speciesOf).toSorted())]);

/** `team` with its Pokémon in the order `other` lists them. */
function inOrderOf(team: TrainerTeam, other: TrainerTeam): TrainerTeam {
  const left = [...team.members];
  const members = other.members.flatMap(wanted => {
    let at = left.findIndex(m => m.forme === wanted.forme && m.level === wanted.level);
    if (at < 0) at = left.findIndex(m => m.forme === wanted.forme);
    return at < 0 ? [] : left.splice(at, 1);
  });
  return { ...team, members: [...members, ...left] };
}

/** `battle`, which is the same as `other`, with its teams and their Pokémon in the order of `other`. */
function arranged(battle: UnnumberedBattle, other: UnnumberedBattle): UnnumberedBattle {
  return {
    ...battle,
    trainers: battle.trainers.map((t, i) => {
      const left = [...t.teams];
      return { ...t, teams: other.trainers[i]!.teams.map(wanted => inOrderOf(left.splice(left.findIndex(team => speciesOf(team) === speciesOf(wanted)), 1)[0]!, wanted)) };
    }),
  };
}

/** Whether every word of one name is in the other, as `Steven` is in `Steven Stone`. */
function alikeNames(a: string | undefined, b: string | undefined): boolean {
  if (a === undefined || b === undefined) return a === b;
  const [short, long] = [a.split(' '), b.split(' ')].sort((x, y) => x.length - y.length);
  return short!.every(word => long!.includes(word));
}

const sameNames = (a: UnnumberedBattle, b: UnnumberedBattle) => a.trainers.every((t, i) => alikeNames(t.name, b.trainers[i]!.name));

/** `battle` under the names of `other`. */
const renamed = (battle: UnnumberedBattle, other: UnnumberedBattle): UnnumberedBattle =>
  ({ ...battle, trainers: battle.trainers.map((t, i) => ({ ...t, ...(other.trainers[i]!.name && { name: other.trainers[i]!.name }) })) });

/** One team's Pokémon and levels, which a table with fewer conditions shares with the team it repeats. */
const lineUp = (team: TrainerTeam) => JSON.stringify(team.members.map(m => `${m.forme} ${m.level}`).toSorted());

/** The order of a moveset says nothing. */
const sameMoves = (a: unknown, b: unknown) => Array.isArray(a) && Array.isArray(b) && JSON.stringify(a.toSorted()) === JSON.stringify(b.toSorted());

/** Fills `into` with what `from` states. A value both state and do not agree on is named in `differ`, and `into` keeps its own. */
function fill(into: object, from: object, field: string, differ: Set<string>): void {
  const target = into as Record<string, unknown>;
  for (const [name, value] of Object.entries(from)) {
    const kept = target[name];
    if (kept === undefined) target[name] = value;
    else if (name === 'moves') {
      if (!sameMoves(kept, value)) differ.add(name);
    }
    else if (typeof value === 'object' && value !== null) fill(kept as object, value, /^\d+$/.test(name) ? field : name, differ);
    else if (kept !== value) differ.add(/^\d+$/.test(name) ? field : name === 'amount' || name === 'currency' ? field : name);
  }
}

/** `into` with the values of `from`, and the fields the two state differently. */
function filled(into: UnnumberedBattle, from: UnnumberedBattle): { into: UnnumberedBattle; differ: Set<string> } {
  const copy = structuredClone(into);
  const differ = new Set<string>();
  fill(copy, structuredClone(from), '', differ);
  return { into: copy, differ };
}

/**
 * A table may repeat teams that another table gives under more conditions, such as one that states the difficulty and not the starter. Gives that battle with the
 * repeating table's values in it.
 */
function repeatedTeams(into: UnnumberedBattle, part: UnnumberedBattle): { into: UnnumberedBattle; differ: Set<string> } | undefined {
  const copy = structuredClone(into);
  const differ = new Set<string>();
  const { trainers, ...facts } = part;
  fill(copy, structuredClone(facts), '', differ);
  // Whether the table states less than the other: fewer conditions, or fewer teams.
  let less = false;
  for (const [i, { teams }] of trainers.entries()) {
    less ||= copy.trainers[i]!.teams.length > teams.length;
    for (const team of teams) {
      const kept = copy.trainers[i]!.teams.find(other => lineUp(other) === lineUp(team) && within(team.when ?? {}, other.when ?? {}));
      if (!kept) return undefined;
      less ||= Object.keys(kept.when ?? {}).length > Object.keys(team.when ?? {}).length;
      fill(kept, inOrderOf(structuredClone(team), kept), '', differ);
    }
  }
  return less ? { into: copy, differ } : undefined;
}

/** What a battle without a place shares with the table of the same battle that has one. */
const unplaced = ({ games, trainers }: UnnumberedBattle) =>
  JSON.stringify([games, trainers.map(t => [t.class, t.teams.map(team => [speciesOf(team), lineUp(team)]).toSorted()])]);

/**
 * One record per battle. Where two tables state a different value the team block wins, and the conflict, `{place}|{names}|{field}`, has to be in `recorded`.
 */
export function mergeBattles(found: readonly FoundBattle[], recorded: (conflict: string) => boolean): UnnumberedBattle[] {
  const byShape = new Map<string, Found[]>();
  const unrecorded = new Set<string>();
  const keep = (into: UnnumberedBattle, differ: ReadonlySet<string>) => {
    for (const field of differ) {
      const conflict = `${into.location ?? into.facility ?? 'no-place'}|${into.trainers.map(t => t.name ?? t.class).join('+')}|${field}`;
      if (!recorded(conflict)) unrecorded.add(conflict);
    }
  };
  // Team blocks first, so their values are the ones kept.
  for (const { kind, page, battle } of gather(found).toSorted((a, b) => rank(a) - rank(b))) {
    const same = sameBattle(battle);
    const alike = byShape.get(same) ?? [];
    byShape.set(same, alike);
    const tried = alike
      .filter(other => sameNames(other.battle, battle))
      .map(other => ({ other, ...filled(other.battle, arranged(renamed(battle, other.battle), other.battle)) }));
    // Two tables of one kind that differ are two trainers who look alike, such as two grunts of a floor.
    // A name written at two lengths is one person.
    const match = tried.find(t => t.differ.size === 0)
      ?? tried.find(t => t.other.kind !== kind || t.other.battle.trainers.some((one, i) => one.name !== battle.trainers[i]!.name) || writtenTwice(t.other, { kind, page, battle }));
    if (!match) {
      alike.push({ kind, page, battle: structuredClone(battle) });
      continue;
    }
    match.other.battle = match.into;
    keep(match.into, match.differ);
  }
  const merged = [...byShape.values()].flat();
  const byMeeting = Map.groupBy(merged, one => JSON.stringify(meeting(one.battle)));
  const folded = new Set<Found>();
  for (const part of merged) {
    for (const other of byMeeting.get(JSON.stringify(meeting(part.battle)))!) {
      if (other === part || folded.has(other) || !sameNames(other.battle, part.battle)) continue;
      const repeat = repeatedTeams(other.battle, renamed(part.battle, other.battle));
      if (!repeat) continue;
      other.battle = repeat.into;
      keep(repeat.into, repeat.differ);
      folded.add(part);
      break;
    }
  }
  // A page about no one place may repeat a named person's battle. Where the same teams are fought in two places, it is not known which it repeats.
  const placed = Map.groupBy(merged.filter(one => !folded.has(one) && (one.battle.location ?? one.battle.facility)), one => unplaced(one.battle));
  for (const part of merged) {
    if (folded.has(part) || part.battle.location || part.battle.facility || !part.battle.trainers.every(t => t.name && !/grunt/i.test(t.name))) continue;
    const [other, ...more] = (placed.get(unplaced(part.battle)) ?? []).filter(one => sameNames(one.battle, part.battle));
    if (!other || more.length > 0) continue;
    // The better table keeps its values, and takes the place from the one that states it.
    const { location, facility } = other.battle;
    const [first, second] = rank(part) < rank(other) ? [{ ...part.battle, ...(location && { location }), ...(facility && { facility }) }, other.battle] : [other.battle, part.battle];
    const { into, differ } = filled(first, arranged(renamed(second, first), first));
    other.battle = into;
    keep(into, differ);
    folded.add(part);
  }
  if (unrecorded.size > 0) throw new Error(`Trainers: ${unrecorded.size} unrecorded trainer conflicts, such as ${[...unrecorded].slice(0, 10).join(', ')}`);
  return merged.filter(one => !folded.has(one)).map(one => one.battle);
}

export interface TrainersInput {
  pages: readonly (TrainerPage & { title: string })[];
  context: TrainerContext;
  ids: TrainerIds;
  recorded(conflict: string): boolean;
  /** The version group of each game. */
  versionGroup(game: string): string;
}

/** A table or team block that is no battle, or a condition that cost a value, with how often its page has it. */
export interface TrainerLeftover {
  page: string;
  reason: string;
  count: number;
}

export interface Trainers {
  files: [path: string, value: unknown][];
  /** The label of each class slug. */
  classes: Record<string, string>;
  ids: TrainerIds;
  leftovers: TrainerLeftover[];
}

export function buildTrainers({ pages, context, ids, recorded, versionGroup }: TrainersInput): Trainers {
  const found: FoundBattle[] = [];
  const classes: Record<string, string> = {};
  const left = new Map<string, TrainerLeftover>();
  const list = (page: string, reason: string, count = 1) => {
    const key = `${page}\n${reason}`;
    const entry = left.get(key) ?? { page, reason, count: 0 };
    entry.count += count;
    left.set(key, entry);
  };
  for (const { title, blocks, skipped } of pages) {
    for (const [reason, count] of Object.entries(skipped)) list(title, reason, count);
    for (const block of blocks) {
      const result = blockToBattle(block, title, context);
      if ('reason' in result) {
        list(title, result.reason);
        continue;
      }
      for (const note of result.dropped) list(title, `value dropped: ${note}`);
      for (const { class: label } of block.trainers) if (idOf(label)) classes[idOf(label)] ??= label;
      found.push({ kind: block.kind, page: title, battle: result.battle, ...(block.caption !== undefined && { group: JSON.stringify([title, block.headings]) }) });
    }
  }
  const merged = mergeBattles(found, recorded);
  const untold = merged.find(b => b.trainers.some(t => t.teams.filter(team => !team.when).length > 1));
  if (untold) throw new Error(`Trainers: teams that no condition tells apart, ${untold.location ?? untold.facility} ${untold.trainers.map(t => t.name ?? t.class).join('+')}`);
  const { battles, table } = numberBattles(merged, ids);
  const groups = Map.groupBy(battles.flatMap(battle => [...new Set(battle.games.map(versionGroup))].map(group => ({ group, battle }))), one => one.group);
  return {
    files: [
      ...[...groups.keys()].sort().flatMap(group => trainerFiles(group, groups.get(group)!.map(one => one.battle))),
      ['trainers/classes.json', Object.fromEntries(Object.entries(classes).sort(([a], [b]) => (a < b ? -1 : 1)))],
    ],
    classes,
    ids: table,
    leftovers: [...left.values()],
  };
}

/** `tables/trainer-facilities.json`: a page or a block's place that is a facility, to its slug. */
export type TrainerFacilities = Readonly<Record<string, string>>;

export interface TrainerLookups {
  notes: NoteTable;
  facilities: TrainerFacilities;
  pageGames: Readonly<Record<string, readonly string[]>>;
  pagePlaces: Readonly<Record<string, string>>;
  forms: BulbapediaForms;
  species: Readonly<Record<string, { num: number; formes: readonly string[] }>>;
  items: ReadonlySet<string>;
  moves: ReadonlySet<string>;
  abilities: ReadonlySet<string>;
  types: ReadonlySet<string>;
  locations: Readonly<Record<string, { name: string; region?: string }>>;
  /** `data/aliases.json`: an older name's id to the current one. */
  aliases: Readonly<Partial<Record<'items' | 'moves' | 'abilities', Readonly<Record<string, string>>>>>;
}

/** The one-letter and two-letter number suffixes of the location tables. */
const REGION_LETTERS: Readonly<Record<string, string>> = { A: 'alola', G: 'galar', H: 'hisui', P: 'paldea', F: 'f' };

/** Suffixes that name the base forme. */
const BASE_SUFFIXES: readonly string[] = ['Full', 'Shield', 'Plant', 'West', 'East', 'Red', 'Baile', 'Single Strike', 'M'];

/** An id without its hyphens: a table writes a name as its game did, so spaces, hyphens and case do not count. */
const bare = (name: string) => idOf(name).replaceAll('-', '');

export function trainerContext({ notes, pageGames, pagePlaces, facilities, forms, species, items, moves, abilities, types, locations, aliases }: TrainerLookups): TrainerContext {
  const byNumber = new Map(Object.values(species).map(s => [String(s.num), s] as const));
  const byPlace = new Map(Object.keys(locations).map(id => [bare(id), id] as const));
  const byName = new Map(Object.entries(locations).map(([id, l]) => [bare(l.name), id] as const));
  // A table writes a name as its game did, so spaces, hyphens and case do not count. An older name is read through the alias list.
  const known = (ids: ReadonlySet<string>, older: Readonly<Record<string, string>> = {}) => {
    const by = new Map([...Object.entries(older).map(([from, to]) => [bare(from), to] as const), ...[...ids].map(id => [bare(id), id] as const)]);
    return (name: string) => by.get(bare(name));
  };
  return {
    notes,
    forme(cellNumber, form) {
      // The suffix stands in the number cell or in its own parameter.
      const [, dex = cellNumber, attached] = /^(\d+)-?(.+)?$/.exec(cellNumber) ?? [];
      const suffix = (form || attached)?.replace(/^-/, '');
      const cell = suffix ? `${dex}-${suffix}` : dex;
      const found = byNumber.get(dex);
      if (/^\d+$/.test(cell)) return found?.formes[0];
      // The sexes of a species whose female is no forme of its own share the base one.
      if (suffix === 'Male') return found?.formes[0];
      if (suffix === 'Female') return found?.formes.find(f => f.endsWith('-f')) ?? found?.formes[0];
      if (forms[cell]) return forms[cell].forme;
      if (!found || !suffix) return undefined;
      const word = REGION_LETTERS[suffix] ?? idOf(suffix);
      const named = found.formes.find(f => f === `${found.formes[0]}-${word}`);
      return named ?? (BASE_SUFFIXES.includes(suffix) ? found.formes[0] : undefined);
    },
    item: known(items, aliases.items),
    move: known(moves, aliases.moves),
    ability: known(abilities, aliases.abilities),
    type: known(types),
    location(name) {
      const find = (text: string) => byPlace.get(bare(text)) ?? byName.get(bare(text));
      // A gym stands in its town, and a page tells two places of one name apart by the region after it.
      const [, town] = / Gym$/.test(name) ? [name, name.replace(/ Gym$/, '')] : [];
      const [, place, region] = /^(.+) \((\w+)\)$/.exec(name) ?? [];
      // A table leaves out that a route is over water.
      return find(name) ?? find(name.replace(/ Route (?=\d+$)/, ' Sea Route ')) ?? (town ? find(`${town} City`) ?? find(`${town} Town`) : undefined) ?? (place ? find(`${region} ${place}`) : undefined);
    },
    region: (location, name) => (location && locations[location]?.region) || /\b(Kanto|Johto|Hoenn|Orre|Sinnoh|Unova|Kalos|Alola|Galar|Hisui|Paldea)\b/.exec(name)?.[1]!.toLowerCase(),
    facility: page => facilities[page],
    games: page => pageGames[page]?.slice(),
    place: page => pagePlaces[page],
  };
}
