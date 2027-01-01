/** Turns the blocks read from Bulbapedia into trainer battles, and joins the two kinds of table where both hold a battle. */

import type { BulbapediaForms } from '../history/spawnRows';
import type { TrainerBlock, TrainerMonRow, TrainerPage, TrainerRow, Value } from '../history/bulbapediaTrainers';
import { markedGames, readCaption, readGames, readHeadings, readNote, statesPartner, type NoteReading, type NoteTable } from '../history/trainerConditions';
import type { Trainer, TrainerBattle, TrainerCondition, TrainerPokemon, TrainerPrize, TrainerTeam, TrainerTeamCondition } from '../../src/records';
import { joinPret, type PretJoinInput } from './trainerValues';
import { joinTowers, type TowerInput } from './towerValues';
import { isCardPage, pageEdition, tournamentEdition, withBattleEdition, type EditionTable } from './trainerEditions';
import { joinZa, type ZaTrainerInput } from './zaTrainers';
import { idOf, numberBattles, trainerFiles, type TrainerIds, type UnnumberedBattle } from './trainers';

/** The joins from a page's words to pkdex ids. Each gives nothing for a name it does not know. */
export interface TrainerContext {
  notes: NoteTable;
  editions: EditionTable;
  forme(dex: string, form: string | undefined): string | undefined;
  /** The appearance a number cell names, such as an Unown's letter. */
  appearance(dex: string): string | undefined;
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

/** The place the World Tournament's tables state. */
const TOURNAMENT_HALL = 'Pokémon World Tournament';

/** The tournaments a team is listed for: what its innermost heading names, else its page. */
function tournamentsOf({ location, headings }: TrainerBlock, page: string, { notes }: TrainerContext): readonly string[] | undefined {
  if (location !== TOURNAMENT_HALL) return undefined;
  const named = headings.findLast(h => notes.tournaments?.[h]);
  // A page of one tournament may stand under another name, as `Type Expert Tournament/Bug` does.
  return notes.tournaments?.[named ?? page.split('/')[0]!];
}

/** What a page's own headings state, such as a facility's mode. */
const modeOf = ({ headings }: TrainerBlock, page: string, { notes }: TrainerContext): TrainerTeamCondition =>
  Object.assign({}, ...headings.map(h => notes.pages?.[page]?.[h] ?? {}));

/** The edition whose cartridge holds a battle of a facility that differs between them, and the number of scanned card trainers that brings in a replacement trainer. */
function editionOf({ headings, floor }: TrainerBlock): Pick<TrainerBattle, 'edition' | 'condition'> {
  const edition = headings.some(h => h.startsWith('Japanese versions')) ? 'japan' : headings.some(h => h === 'International versions') ? 'international' : undefined;
  if (!edition) return {};
  // One card puts the preset trainer on the first floor, three on the second, and so on.
  const cards = headings.includes('Replacement Trainers') && floor !== undefined ? floor * 2 - 1 : undefined;
  return { edition, ...(cards && { condition: { eReaderCards: cards } }) };
}

/** `under` is what the headings and dividers over the block state, and `dropped` the conditions that cost a value of a battle that still ships. */
export type BlockResult = { battle: UnnumberedBattle; under: TrainerTeamCondition; dropped: string[] } | { reason: string };

/** A block that cannot ship, by the reason it is listed under. */
class Leftover extends Error {}

const need = <T>(value: T | undefined, what: string): T => {
  if (value === undefined) throw new Leftover(`unknown ${what}`);
  return value;
};

const holds = (when: object) => JSON.stringify(Object.entries(when).sort(([a], [b]) => (a < b ? -1 : 1)));

/** `when` without its rematch numbers, which may be a range. */
const besides = ({ rematch: _, onwards: _open, ...rest }: TrainerTeamCondition): TrainerTeamCondition => rest;

/** Both conditions at once: the rematches the two share, and nothing where they share none. */
function meet(a: TrainerTeamCondition, b: TrainerTeamCondition): TrainerTeamCondition | undefined {
  if (a.rematch === undefined || b.rematch === undefined) return { ...a, ...b };
  const rematch = Math.max(a.rematch, b.rematch);
  if ([a, b].some(when => !when.onwards && when.rematch !== rematch)) return undefined;
  return { ...besides(a), ...besides(b), rematch, ...(a.onwards && b.onwards && { onwards: true as const }) };
}

/** Whether `part` holds wherever `when` does. */
function within(part: TrainerTeamCondition, when: TrainerTeamCondition): boolean {
  if (!Object.entries(besides(part)).every(([name, value]) => JSON.stringify(when[name as keyof TrainerTeamCondition]) === JSON.stringify(value))) return false;
  if (part.rematch === undefined) return true;
  const shared = when.rematch === undefined ? undefined : meet(part, when);
  return shared !== undefined && shared.rematch === when.rematch && shared.onwards === when.onwards;
}

/** Each condition of one list with each of the other. */
const both = (a: readonly TrainerTeamCondition[], b: readonly TrainerTeamCondition[]): TrainerTeamCondition[] =>
  a.length === 0 ? [...b] : a.flatMap(x => b.flatMap(y => meet(x, y) ?? []));

/** Whether two teams hold for one fight, so that nothing says which is used. */
const overlap = (a: TrainerTeam, b: TrainerTeam) => {
  const [x, y] = [a.when ?? {}, b.when ?? {}];
  if (a.games && b.games && !a.games.some(game => b.games!.includes(game))) return false;
  return holds(besides(x)) === holds(besides(y)) && (x.rematch === undefined) === (y.rematch === undefined) && meet(x, y) !== undefined;
};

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
    const marked = note && markedGames(note, games);
    if (marked && marked.length < games.length) {
      dropped.push(note);
      continue;
    }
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

/** The number a cell starts with, which an item or a remark may follow. A range is none. */
const number = (text: string | undefined) => {
  const digits = /^[\d,]+(?![\d,.-])/.exec(text ?? '')?.[0];
  return digits ? Number(digits.replaceAll(',', '')) : undefined;
};

function prizeOf(text: string | undefined): TrainerPrize | undefined {
  if (/^none$/i.test(text ?? '')) return { amount: 0 };
  const amount = number(text);
  if (amount === undefined) return undefined;
  if (amount === 0) return { amount };
  const unit = /^[\d,]+ ?(Battle Point|Poké Coupon)/.exec(text!)?.[1];
  return { amount, currency: unit === 'Battle Point' ? 'battle-point' : unit ? 'poke-coupon' : 'pokedollar' };
}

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
  const appearance = context.appearance(row.dex);
  return {
    forme: need(context.forme(row.dex, row.form), `Pokémon ${row.dex}${row.form ? ` ${row.form}` : ''}`) as TrainerPokemon['forme'],
    ...(appearance && { appearance }),
    ...(level !== undefined && level <= 100 && { level }),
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

function trainer(row: TrainerRow, scope: Scope, battle: { condition?: TrainerCondition; unused?: true }, captioned: TrainerTeamCondition | undefined, partner: boolean): Trainer {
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
  // A cell may note a rematch that the name leaves out, and then the cell is right.
  const unnamed = valued.filter(v => both(named, [v]).length === 0);
  const all: (TrainerTeamCondition | undefined)[] = named.length > 0
    ? named.flatMap(n => [...both([n], valued), ...unnamed.map(v => ({ ...besides(n), ...v })), n])
    : [...valued, undefined];
  const distinct = [...new Map(all.map(when => [when && holds(when), when])).values()];
  // Where every level is noted for some condition, there is no team without one. The same holds for the prize of the team that adds no noted condition; a team
  // under a noted condition ships without a prize where none is noted for it.
  const plain = (when: TrainerTeamCondition | undefined) => !when || named.some(n => holds(n) === holds(when));
  // A level noted for the very condition of a team is enough to state it.
  const levelled = (when: TrainerTeamCondition | undefined) => when && row.mons.some(m => m.level?.some(({ note }) => {
    const reading = note ? read(note, context) : undefined;
    return reading?.kind === 'when' && reading.when.some(w => holds(w) === holds(when));
  }));
  const stated = distinct.filter(when => [...(plain(when) && !levelled(when) ? [row.prize] : []), ...row.mons.map(m => m.level)].every(cell => !cell?.some(v => v.note && read(v.note, context).kind === 'when') || pick(cell, when, scope) !== undefined));
  const whens = stated.length > 0 ? stated : distinct;
  // `Subsequent battles` counts from the second rematch where the first has values of its own.
  const counted = (when: TrainerTeamCondition) =>
    (when.onwards && whens.some(w => w && !w.onwards && w.rematch === when.rematch && holds(besides(w)) === holds(besides(when))) ? { ...when, rematch: when.rematch! + 1 } : when);
  const teams = whens.map((when): TrainerTeam => {
    const prize = partner ? undefined : prizeOf(pick(row.prize, when, scope));
    return {
      ...(when && { when: counted(when) }),
      ...(battleType && { battleType }),
      ...(prize && { prize }),
      members: row.mons.map(m => member(m, when, scope)),
    };
  });
  return { ...(idOf(row.class) && { class: idOf(row.class) }), ...(/\p{L}/u.test(row.name) && { name: row.name }), ...(partner && { role: 'partner' as const }), teams };
}

const REMATCH: TrainerTeamCondition = { rematch: 1, onwards: true };

/** `when` with what `under` states too. A numbered rematch says more than a heading that states only a rematch. */
function narrowedBy(under: TrainerTeamCondition, when: TrainerTeamCondition): TrainerTeamCondition {
  const { rematch, onwards, ...rest } = under;
  return when.rematch === undefined ? { ...under, ...when } : { ...rest, ...when };
}

/** A World Tournament list under one twin's heading is that twin's, though the table names both. */
function ownName(row: TrainerRow, { location, headings }: TrainerBlock): TrainerRow {
  const heading = headings.at(-1);
  return location === TOURNAMENT_HALL && heading && row.name.split(' and ').includes(heading) ? { ...row, name: heading } : row;
}

/** A team with what its list states of the draw and of the tournaments. A list at two levels, each noted with its tournament, is one team per tournament. */
function listed(team: TrainerTeam, { picks, leads }: TrainerBlock, row: TrainerRow, tournaments: readonly string[] | undefined, { context, dropped }: Scope): TrainerTeam[] {
  const lead = leads === undefined ? undefined : team.members.find(m => m.forme === idOf(leads) || m.forme.startsWith(`${idOf(leads)}-`))?.forme;
  if (leads !== undefined && !lead) dropped.push(`leading Pokémon that is not in the list: ${leads}`);
  const drawn: TrainerTeam = {
    ...team,
    ...(picks && { picks: team.battleType ? picks[team.battleType as keyof typeof picks] : picks }),
    ...(lead && { leads: lead }),
  };
  if (!tournaments) return [drawn];
  const listedFor = (slugs: readonly string[], members = drawn.members): TrainerTeam => {
    const edition = tournamentEdition(slugs, context.editions);
    return { ...drawn, when: { ...drawn.when, tournament: slugs.length > 1 ? [...slugs] : slugs[0]! }, ...(edition && { edition }), members };
  };
  // The level a cell notes for one tournament.
  const noted = (tournament: string) => row.mons.map(m => m.level?.find(({ note }) => note && context.notes.tournaments?.[note]?.includes(tournament))?.v);
  if (tournaments.length > 1 && tournaments.every(t => noted(t).every(v => v !== undefined))) {
    return tournaments.map(tournament => {
      const levels = noted(tournament);
      return listedFor([tournament], drawn.members.map((m, i) => ({ ...m, level: Number(levels[i]) })));
    });
  }
  return [listedFor(tournaments)];
}

export function blockToBattle(block: TrainerBlock, page: string, context: TrainerContext): BlockResult {
  const caption = block.caption === undefined ? {} : readCaption(block.caption);
  if (!caption) return { reason: `caption that cannot be expressed: ${block.caption}` };
  const location = context.place(page) ?? context.location(block.location ?? page);
  const stated = context.games(page) ?? caption.games ?? readGames(block, context.region(location, block.location ?? page));
  const marked = stated && block.trainers.flatMap(t => t.notes ?? []).flatMap(note => markedGames(note, stated) ?? []);
  const games = marked?.length ? stated!.filter(game => marked.includes(game)) : stated;
  if (!games) return { reason: 'no game stated' };
  if (games.length === 0) return { reason: 'game that pkdex does not hold' };
  const scope: Scope = { context, games, dropped: [] };
  const { edition: held, condition } = editionOf(block);
  const edition = held ?? pageEdition(page, block.headings, context.editions);
  const facts: { condition?: TrainerCondition; unused?: true } = isCardPage(page) ? { condition: { eReader: true } } : { ...(condition && { condition }) };
  const floor = held ? block.floor : undefined;
  const fixed = { ...modeOf(block, page, context), ...(floor !== undefined && { floors: { min: floor, max: floor } }), ...caption.when };
  const known = Object.keys(fixed).length > 0 ? fixed : undefined;
  try {
    let trainers = block.trainers.map(row => trainer(ownName(row, block), scope, facts, known, statesPartner(block.headings)));
    const tournaments = tournamentsOf(block, page, context);
    trainers = trainers.map((t, i) => ({ ...t, teams: t.teams.flatMap(team => listed(team, block, block.trainers[i]!, tournaments, scope)) }));
    const named = context.facility(block.location ?? page) ?? context.facility(page);
    // An e-Reader card's page names Trainer Hill, but its list is not one the facility itself holds.
    const facility = named === 'trainer-hill' && isCardPage(page) ? undefined : named;
    return {
      battle: {
        games: games as TrainerBattle['games'],
        ...(location && { location: location as TrainerBattle['location'] }),
        ...(facility && { facility }),
        // Two opponents may also face the player alone, so only a table that says Multi Battle makes one.
        ...(trainers.length > 1 && [...block.headings, ...block.trainers.flatMap(t => t.notes ?? [])].some(text => /Multi Battle/.test(text)) && { multi: true as const }),
        ...facts,
        ...(edition && { edition }),
        trainers,
      },
      under: narrowedBy(block.rematch ? REMATCH : {}, readHeadings(block.headings.filter(h => !context.notes.pages?.[page]?.[h]), context.notes)),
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
  /** What the headings and dividers over the table state, which tells the teams of one battle apart. */
  under?: TrainerTeamCondition;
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

type Found = Pick<FoundBattle, 'kind' | 'page' | 'battle'> & { under: TrainerTeamCondition; at: number };

/** Which table's values are kept: the page of the person fought, then any team block, then a location table. */
const rank = ({ kind, page, battle }: FoundBattle) => (kind === 'row' ? 2 : battle.trainers.some(t => t.name && page.startsWith(t.name)) ? 0 : 1);

/**
 * Two pages that each have a table of one person are one battle written twice. A grunt, or two tables of one page, may be two trainers who look alike.
 */
function writtenTwice(a: Found, b: Found): boolean {
  const lines = ({ battle }: Found) => JSON.stringify(battle.trainers.map(t => t.teams.map(lineUp).toSorted()));
  return a.page !== b.page && named(b.battle) && lines(a) === lines(b);
}

/** Who fights where and in which games, without the names, which two tables may write at different lengths. */
const meeting = ({ games, location, facility, edition, trainers }: UnnumberedBattle) => [games, location ?? facility, edition, trainers.map(t => t.class)];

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
    } else if (name === 'prize') {
      if (JSON.stringify(kept) !== JSON.stringify(value)) differ.add(name);
    } else if (typeof value === 'object' && value !== null) fill(kept as object, value, /^\d+$/.test(name) ? field : name, differ);
    else if (kept !== value) differ.add(/^\d+$/.test(name) ? field : name);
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

/** Whether both hold as many teams, so that what is stated over one table is true of the other. */
const sameSize = (a: UnnumberedBattle, b: UnnumberedBattle) => a.trainers.every((t, i) => t.teams.length === b.trainers[i]!.teams.length);

const named = (battle: UnnumberedBattle) => battle.trainers.every(t => t.name && !/grunt/i.test(t.name));

/** The conditions of every team of `one`, with what stands over its table. */
const allWhens = ({ battle, under }: Found) => battle.trainers.map(t => t.teams.map(team => narrowedBy(under, team.when ?? {})));

/** Whether each team is one for a later fight or a changed setting, and not the first one a person brings. A team block may note a story point of its own, so there only its headings count. */
const isLater = (one: Found) => {
  const later = ({ rematch, after, difficulty }: TrainerTeamCondition) => rematch !== undefined || after !== undefined || difficulty === 'challenge';
  return later(one.under) || (one.kind === 'row' && allWhens(one).flat().every(later));
};

/** Puts the rematches and changed teams of a person, each of which has a table or a row of its own, in the battle they belong to. */
function joinRematches(merged: readonly Found[]): UnnumberedBattle[] {
  const gone = new Set<Found>();
  const facts = ({ battle: { trainers, games: _, ...rest } }: Found) => JSON.stringify([Object.entries(rest).sort(([a], [b]) => (a < b ? -1 : 1)), trainers.map(t => [t.class, t.role])]);
  for (const group of Map.groupBy(merged.filter(one => named(one.battle)), facts).values()) {
    const firsts = group.filter(one => !isLater(one)).toSorted((a, b) => a.at - b.at);
    const later = group.filter(isLater).toSorted((a, b) => a.at - b.at);
    const joined = new Map<Found, Found[]>();
    for (const one of later) {
      // A rematch may be in only some of the games that have the first fight.
      const same = firsts.filter(first => sameNames(first.battle, one.battle) && one.battle.games.every(game => first.battle.games.includes(game)));
      // On one page a rematch follows the fight it repeats. Between two pages the order says nothing, so there has to be one fight to repeat.
      const first = same.findLast(other => other.page === one.page && other.at < one.at) ?? (same.length === 1 ? same[0] : undefined)
        ?? (same.length === 0 ? [...joined.keys()].find(other => later.includes(other) && sameNames(other.battle, one.battle) && one.battle.games.every(game => other.battle.games.includes(game))) : undefined);
      if (!first) {
        if (same.length === 0) joined.set(one, [one]);
        continue;
      }
      const parts = joined.get(first) ?? [first];
      const seen = parts.filter(part => part.battle.games.some(game => one.battle.games.includes(game))).map(allWhens);
      if (allWhens(one).some((whens, i) => whens.some(when => seen.some(other => other[i]!.some(w => holds(w) === holds(when)))))) {
        if (same.length === 0) joined.set(one, [one]);
        continue;
      }
      joined.set(first, [...parts, one]);
    }
    for (const [first, parts] of joined) {
      if (parts.length === 1) continue;
      const whens = parts.map(allWhens);
      first.battle = {
        ...first.battle,
        trainers: first.battle.trainers.map((t, i) => ({
          ...t,
          teams: parts.flatMap((part, p) => part.battle.trainers[i]!.teams.map(({ when: _, ...team }, n): TrainerTeam => {
            const when = whens[p]![i]![n]!;
            return { ...(Object.keys(when).length > 0 && { when }), ...(part.battle.games.length < first.battle.games.length && { games: part.battle.games }), ...team };
          })),
        })),
      };
      for (const part of parts.slice(1)) gone.add(part);
    }
  }
  return merged.filter(one => !gone.has(one)).map(one => one.battle);
}

/** The conditions that only say where a list is used, so that one list used in two places is written once. */
const whereUsed = ({ course: _, tournament: _t, rematch: _r, onwards: _o, ...rest }: TrainerTeamCondition = {}) => holds(rest);

const several = (a: string | string[] | undefined, b: string | string[] | undefined): string | string[] | undefined => {
  const all = [...new Set([a ?? [], b ?? []].flat())];
  return all.length > 1 ? all : all[0];
};

/** Two tables may list one team, and one moveset, in two orders. */
const listOf = ({ members, battleType, games, when }: TrainerTeam) =>
  JSON.stringify([members.map(({ moves, ...rest }) => holds({ ...rest, ...(moves && { moves: moves.toSorted() }) })).sort(), battleType, games, whereUsed(when)]);

/** One list of Pokémon with the places it is used in. A list of two editions stays two teams. */
function foldTeams(teams: readonly TrainerTeam[]): TrainerTeam[] {
  const folded = new Map<string, TrainerTeam>();
  for (const team of teams) {
    const list = `${team.edition ?? ''}${listOf(team)}`;
    const kept = folded.get(list);
    if (!kept) {
      folded.set(list, team);
      continue;
    }
    const [a, b] = [kept.when ?? {}, team.when ?? {}];
    const course = several(a.course, b.course) as TrainerTeamCondition['course'];
    const tournament = several(a.tournament, b.tournament);
    const when = { ...a, ...b, ...(course && { course }), ...(tournament && { tournament }) };
    folded.set(list, { ...team, ...kept, ...(Object.keys(when).length > 0 && { when }) });
  }
  return [...folded.values()];
}

/**
 * The modes of a facility and the tournaments of the World Tournament each have a table of one trainer, which are teams of one battle. A list the page of the trainer
 * gives outside every tournament folds into the one that repeats it.
 */
export function gatherModes(battles: readonly UnnumberedBattle[]): UnnumberedBattle[] {
  const facts = ({ games, location, facility, edition, condition, trainers }: UnnumberedBattle) =>
    JSON.stringify([games, location, facility, edition, condition, trainers.map(t => [t.class, t.name, t.role])]);
  const moded = (b: UnnumberedBattle) => b.trainers.some(t => t.teams.some(team => team.when?.course || team.when?.tournament));
  const groups = Map.groupBy(battles.filter(moded), facts);
  const repeats = (battle: UnnumberedBattle) => {
    const group = groups.get(facts(battle));
    return group !== undefined && battle.trainers.every((t, i) => {
      const listed = new Set(group.flatMap(one => one.trainers[i]!.teams).map(listOf));
      return t.teams.every(team => listed.has(listOf(team)));
    });
  };
  const extra = Map.groupBy(battles.filter(b => !moded(b) && repeats(b)), facts);
  return battles.flatMap(battle => {
    const group = groups.get(facts(battle));
    if (!moded(battle)) return repeats(battle) ? [] : [battle];
    if (group![0] !== battle) return [];
    return [withBattleEdition({ ...battle, trainers: battle.trainers.map((t, i) => {
      const listed = group!.flatMap(one => one.trainers[i]!.teams);
      const repeated = (extra.get(facts(battle)) ?? []).flatMap(one => one.trainers[i]!.teams).map(team => {
        // A list given outside every tournament states no edition, so it takes that of the list it repeats.
        const { edition } = listed.find(other => listOf(other) === listOf(team))!;
        return { ...team, ...(edition && { edition }) };
      });
      return { ...t, teams: foldTeams([...listed, ...repeated]) };
    }) })];
  });
}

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
  for (const [{ kind, page, battle, under = {} }, at] of gather(found).map((one, i) => [one, i] as const).toSorted(([a], [b]) => rank(a) - rank(b))) {
    const same = sameBattle(battle);
    const alike = byShape.get(same) ?? [];
    byShape.set(same, alike);
    const tried = alike
      .filter(other => sameNames(other.battle, battle))
      .map(other => ({ other, ...filled(other.battle, arranged(renamed(battle, other.battle), other.battle)) }));
    // Two tables of one kind that differ are two trainers who look alike, such as two grunts of a floor.
    // A name written at two lengths is one person.
    const match = tried.find(t => t.differ.size === 0)
      ?? tried.find(t => t.other.kind !== kind || t.other.battle.trainers.some((one, i) => one.name !== battle.trainers[i]!.name) || writtenTwice(t.other, { kind, page, battle, under, at }));
    if (!match) {
      alike.push({ kind, page, battle: structuredClone(battle), under, at });
      continue;
    }
    // One page that lists a team under two headings means it for both.
    match.other.under = match.other.page === page && holds(match.other.under) !== holds(under) ? {} : narrowedBy(under, match.other.under);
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
      if (sameSize(other.battle, part.battle)) other.under = narrowedBy(part.under, other.under);
      other.battle = repeat.into;
      keep(repeat.into, repeat.differ);
      folded.add(part);
      break;
    }
  }
  // A page about no one place may repeat a named person's battle. Where the same teams are fought in two places, it is not known which it repeats.
  const placed = Map.groupBy(merged.filter(one => !folded.has(one) && (one.battle.location ?? one.battle.facility)), one => unplaced(one.battle));
  for (const part of merged) {
    if (folded.has(part) || part.battle.location || part.battle.facility || !named(part.battle)) continue;
    const [other, ...more] = (placed.get(unplaced(part.battle)) ?? []).filter(one => sameNames(one.battle, part.battle));
    if (!other || more.length > 0) continue;
    // The better table keeps its values, and takes the place from the one that states it.
    const { location, facility } = other.battle;
    const better = rank(part) < rank(other);
    const [first, second] = better ? [{ ...part.battle, ...(location && { location }), ...(facility && { facility }) }, other.battle] : [other.battle, part.battle];
    const { into, differ } = filled(first, arranged(renamed(second, first), first));
    Object.assign(other, { battle: into, under: narrowedBy(part.under, other.under), ...(better && { kind: part.kind, page: part.page, at: part.at }) });
    keep(into, differ);
    folded.add(part);
  }
  if (unrecorded.size > 0) throw new Error(`Trainers: ${unrecorded.size} unrecorded trainer conflicts, such as ${[...unrecorded].slice(0, 10).join(', ')}`);
  return joinRematches(merged.filter(one => !folded.has(one)));
}

export interface TrainersInput {
  /** The classes only the battle facility files name. */
  facilityClasses?: Record<string, string>;
  pages: readonly (TrainerPage & { title: string })[];
  context: TrainerContext;
  ids: TrainerIds;
  recorded(conflict: string): boolean;
  /** Whether a species has a Shadow Pokémon record in a game. */
  isShadow(forme: string, game: string): boolean;
  /** The version group of each game. */
  versionGroup(game: string): string;
  pret: Omit<PretJoinInput, 'recorded'>;
  za: ZaTrainerInput;
  towers: TowerInput;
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
  /** The battles the ID table does not hold, as the entries it needs. */
  unnumbered: string[];
  leftovers: TrainerLeftover[];
  /** The pret rows that are not shipped. */
  unjoined: ReturnType<typeof joinPret>['unjoined'];
  /** The Trainer Hill and Trainer Tower rows that no pret team matches. */
  unjoinedTowers: string[];
  /** The Z-A rows that ship without a name or place. */
  unnamed: string[];
  /** The Z-A ID endings that are not applied. */
  unproven: string[];
  /** The games that have a battle. */
  games: string[];
}

export function buildTrainers({ pages, context, ids, recorded, isShadow, versionGroup, facilityClasses = {}, pret, za, towers }: TrainersInput): Trainers {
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
      const { games, trainers } = result.battle;
      const shadows = new Set(trainers.flatMap(t => t.teams).flatMap(team => team.members).filter(m => m.shadow).map(m => m.forme));
      for (const forme of shadows) if (!games.every(game => isShadow(forme, game))) list(title, `Shadow Pokémon without a record: ${forme}`);
      for (const note of result.dropped) list(title, `value dropped: ${note}`);
      for (const { class: label } of block.trainers) if (idOf(label)) classes[idOf(label)] ??= label;
      found.push({ kind: block.kind, page: title, battle: result.battle, under: result.under, ...(block.caption !== undefined && { group: JSON.stringify([title, block.headings]) }) });
    }
  }
  // pret's values go in before the modes are gathered, so two modes are one team only where pret's values are the same.
  const towered = joinTowers(mergeBattles(found, recorded), towers);
  const merged = gatherModes(towered.battles);
  const untold = merged.find(b => b.trainers.some(t => t.teams.some((team, i) => t.teams.slice(i + 1).some(other => overlap(team, other)))));
  if (untold) throw new Error(`Trainers: teams that no condition tells apart, ${untold.location ?? untold.facility} ${untold.trainers.map(t => t.name ?? t.class).join('+')}`);
  const { battles: numbered, table, added } = numberBattles(merged, ids, versionGroup);
  // After the numbers, so that a value of pret's never renumbers a battle.
  const { battles: withPret, unjoined } = joinPret(numbered, { ...pret, recorded });
  const { battles, unnamed, unproven } = joinZa(withPret, za);
  const groups = Map.groupBy(battles.flatMap(battle => [...new Set(battle.games.map(versionGroup))].map(group => ({ group, battle }))), one => one.group);
  return {
    files: [
      ...[...groups.keys()].sort().flatMap(group => trainerFiles(group, groups.get(group)!.map(one => one.battle))),
      ['trainers/classes.json', Object.fromEntries(Object.entries({ ...facilityClasses, ...classes }).sort(([a], [b]) => (a < b ? -1 : 1)))],
    ],
    classes,
    ids: table,
    unnumbered: added,
    leftovers: [...left.values()],
    unjoined,
    unjoinedTowers: towered.unjoined,
    unnamed,
    unproven,
    games: [...new Set<string>(battles.flatMap(battle => battle.games))],
  };
}

/** `tables/trainer-facilities.json`: a page or a block's place that is a facility, to its slug. */
export type TrainerFacilities = Readonly<Record<string, string>>;

export interface TrainerLookups {
  notes: NoteTable;
  editions: EditionTable;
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
const REGION_LETTERS: Readonly<Record<string, string>> = { A: 'alola', G: 'galar', H: 'hisui', P: 'paldea' };

/** Suffixes that name the base forme. */
const BASE_SUFFIXES: readonly string[] = ['Full', 'Shield', 'Plant', 'West', 'East', 'Red', 'Baile', 'Single Strike'];

/** An id without its hyphens: a table writes a name as its game did, so spaces, hyphens and case do not count. */
const bare = (name: string) => idOf(name).replaceAll('-', '');

export function trainerContext({ notes, editions, pageGames, pagePlaces, facilities, forms, species, items, moves, abilities, types, locations, aliases }: TrainerLookups): TrainerContext {
  const byNumber = new Map(Object.values(species).map(s => [String(s.num), s] as const));
  const byPlace = new Map(Object.keys(locations).map(id => [bare(id), id] as const));
  const byName = new Map(Object.entries(locations).map(([id, l]) => [bare(l.name), id] as const));
  const known = (ids: ReadonlySet<string>, older: Readonly<Record<string, string>> = {}) => {
    const by = new Map([...Object.entries(older).map(([from, to]) => [bare(from), to] as const), ...[...ids].map(id => [bare(id), id] as const)]);
    return (name: string) => by.get(bare(name));
  };
  return {
    notes,
    editions,
    forme(cellNumber, form) {
      // The suffix stands in the number cell or in its own parameter.
      const [, dex = cellNumber, attached] = /^(\d+)-?(.+)?$/.exec(cellNumber) ?? [];
      const suffix = (form || attached)?.replace(/^-/, '');
      const cell = suffix ? `${dex}-${suffix}` : dex;
      const found = byNumber.get(dex);
      if (/^\d+$/.test(cell)) return found?.formes[0];
      // The sexes of a species whose female is no forme of its own share the base one.
      if (suffix === 'Male' || suffix === 'M') return found?.formes[0];
      if (suffix === 'Female' || suffix === 'F') return found?.formes.find(f => f.endsWith('-f')) ?? found?.formes[0];
      // A letter may be part of the number, as for Unown.
      const listed = forms[cell] ?? forms[cellNumber];
      if (listed) return listed.forme;
      if (!found || !suffix) return undefined;
      const word = REGION_LETTERS[suffix] ?? idOf(suffix);
      const named = found.formes.find(f => f === `${found.formes[0]}-${word}`);
      return named ?? (BASE_SUFFIXES.includes(suffix) ? found.formes[0] : undefined);
    },
    appearance: dex => forms[dex]?.appearance,
    item: known(items, aliases.items),
    move: known(moves, aliases.moves),
    ability: known(abilities, aliases.abilities),
    type: known(types),
    location(name) {
      const find = (text: string) => byPlace.get(bare(text)) ?? byName.get(bare(text));
      // A gym stands in its town, and a page tells two places of one name apart by the region after it.
      const town = / Gym$/.test(name) ? name.replace(/ Gym$/, '') : undefined;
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
