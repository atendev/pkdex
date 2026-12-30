import { Dex, toID } from '@pkmn/dex';
import type {
  DraftMatchup, DraftMember, FactoryForme, FactoryPool, FactorySet, RandomBattleDraftFile, RandomBattleFile, RandomBattleHeader,
  RandomBattleMove, RandomBattlePoolForme, RandomBattleSet, RandomBattleUnmatched, Stat, StatTable,
} from '../../src/records.ts';
import { RANDOM_BATTLE_SOURCES, randomBattlePath, SKIPPED_RANDOM_BATTLE_FILES, type ShowdownCompetitive } from '../history/showdownCompetitiveSource';
import type { Crosswalk } from '../ids/crosswalk';
import { splitParts } from '../pipeline/parts';
import type { Finding } from '../pipeline/report';

export const MATCHUPS_PER_PART = 250;
/** Showdown's role labels. A new one ships as written and is reported. */
export const RANDOM_BATTLE_ROLES: readonly string[] = [
  'AV Pivot', 'Berry Sweeper', 'Bulky Attacker', 'Bulky Protect', 'Bulky Setup', 'Bulky Support', 'Choice Item user', 'Doubles Bulky Attacker', 'Doubles Bulky Setup', 'Doubles Fast Attacker', 'Doubles Setup Sweeper', 'Doubles Support', 'Doubles Wallbreaker', 'Dynamax User', 'Fast Attacker', 'Fast Bulky Setup', 'Fast Support', 'Generalist', 'Imprisoner', 'Offensive Protect', 'Setup Sweeper', 'Staller', 'Tera Blast user', 'Thief user', 'Wallbreaker', 'Z-Move user',
];

interface Named { sourceIds: { showdown?: string } }
interface NamedForme extends Named { appearances?: readonly { id: string; sourceIds?: { showdown?: string } }[] }
type Records<R = Named> = Readonly<Record<string, R>>;

export interface RandomBattleInput {
  source: ShowdownCompetitive;
  records: { formes: Records<NamedForme>; moves: Records; abilities: Records; items: Records; natures: Records<unknown>; types: Records<unknown> };
  cap: { formes: Records; moves: Records; abilities: Records; items: Records };
  crosswalk: Crosswalk;
}

type NameKind = RandomBattleUnmatched['kind'];
interface Ref { id: string; appearance?: string }

/** The `@pkmn` table that says whether a name exists. */
const PKMN: Record<NameKind, (name: string) => { id: string; exists?: boolean }> = {
  forme: name => Dex.species.get(name),
  move: name => Dex.moves.get(name),
  ability: name => Dex.abilities.get(name),
  item: name => Dex.items.get(name),
  nature: name => Dex.natures.get(name),
  type: name => Dex.types.get(name),
};

/** Each record's Showdown name. Natures and types are named by their own IDs. */
function namesOf(input: RandomBattleInput, cap: boolean): Record<NameKind, Map<string, Ref>> {
  const { records } = input;
  const byShowdown = (table: Records) => Object.entries(table).flatMap(([id, r]): [string, Ref][] => (r.sourceIds.showdown ? [[r.sourceIds.showdown, { id }]] : []));
  const byId = (table: Records<unknown>) => new Map(Object.keys(table).map((id): [string, Ref] => [toID(id), { id }]));
  const appearances = Object.entries(records.formes).flatMap(([id, forme]) =>
    (forme.appearances ?? []).flatMap((a): [string, Ref][] => (a.sourceIds?.showdown ? [[a.sourceIds.showdown, { id, appearance: a.id }]] : [])));
  const names = (own: Records, apart: Records) => new Map([...byShowdown(own), ...(cap ? byShowdown(apart) : [])]);
  return {
    forme: new Map([...appearances, ...names(records.formes, input.cap.formes)]),
    move: names(records.moves, input.cap.moves),
    ability: names(records.abilities, input.cap.abilities),
    item: names(records.items, input.cap.items),
    nature: byId(records.natures),
    type: byId(records.types),
  };
}

const STATS: readonly Stat[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
const list = <T>(value: T | T[]): T[] => (Array.isArray(value) ? value : [value]);
type Json = Record<string, any>;

/** The names one set or matchup could not resolve, which drop it whole. */
type Missing = { name: string; kind: NameKind }[];

/** Reads one source file: resolves its names and reports what it does not know. */
function reader(input: RandomBattleInput, file: string, names: Record<NameKind, Map<string, Ref>>, findings: Finding[], used: Set<string>) {
  const error = (check: string, message: string) => findings.push({ severity: 'error', check, message: `${file}: ${message}` });
  const overrides = input.crosswalk.byRow.get('showdown-random-battle');

  const only = (value: Json, keys: readonly string[], where: string) => {
    const unknown = Object.keys(value).filter(key => !keys.includes(key));
    if (unknown.length > 0) error('random-battle-key', `${where} has unknown keys: ${unknown.join(', ')}`);
  };

  const ref = (kind: NameKind, name: string, missing: Missing): Ref | undefined => {
    const key = toID(name);
    const entry = kind === 'forme' ? overrides?.get(key) : undefined;
    if (entry?.kind === 'map' && entry.file === file) {
      used.add(key);
      if (!input.records.formes[entry.id]) error('random-battle-crosswalk', `the entry for "${key}" names no forme "${entry.id}"`);
      return { id: entry.id };
    }
    const found = names[kind].get(key);
    if (found) return found;
    const known = PKMN[kind](key);
    if (known.exists && known.id === key) error('random-battle-unmatched', `@pkmn knows the ${kind} "${key}", but pkdex cannot match it`);
    missing.push({ name: key, kind });
    return undefined;
  };
  const id = (kind: NameKind, name: string, missing: Missing) => ref(kind, name, missing)?.id ?? '';
  const ids = (kind: NameKind, values: string[], missing: Missing) => values.map(v => id(kind, v, missing));

  const move = (name: string, missing: Missing): RandomBattleMove => {
    const key = toID(name);
    if (!key.startsWith('hiddenpower')) return id('move', name, missing);
    const type = key.slice('hiddenpower'.length);
    if (!type) {
      error('random-battle-hidden-power', `"${name}" has no type`);
      return 'hidden-power';
    }
    return { move: id('move', 'hiddenpower', missing), type: id('type', type, missing) };
  };

  const stats = (value: Json, where: string): Partial<StatTable> => {
    only(value, STATS, where);
    return Object.fromEntries(STATS.flatMap(stat => (value[stat] === undefined ? [] : [[stat, value[stat] as number]])));
  };

  return { error, only, ref, id, ids, move, stats };
}
type Reader = ReturnType<typeof reader>;

/** `unmatched` of one file, once per name, kind and forme. */
function unmatchedList() {
  const seen = new Map<string, RandomBattleUnmatched>();
  return {
    add(missing: Missing, forme?: string) {
      for (const { name, kind } of missing) seen.set(`${kind} ${name} ${forme ?? ''}`, { name, kind, ...(forme ? { forme } : {}) });
    },
    header: () => (seen.size > 0 ? { unmatched: [...seen].sort(([a], [b]) => (a < b ? -1 : 1)).map(([, entry]) => entry) } : {}),
  };
}
type Unmatched = ReturnType<typeof unmatchedList>;

const byKey = <T>(entries: Map<string, T>): Record<string, T> => Object.fromEntries([...entries].sort(([a], [b]) => (a < b ? -1 : 1)));

/** The formes of one pool, keyed by the forme each source key names. */
function formesOf<T>(source: Json, read: Reader, unmatched: Unmatched, make: (forme: string, key: string, value: any) => T | undefined): Record<string, T> {
  const formes = new Map<string, T>();
  const keys = new Set<string>();
  for (const [key, value] of Object.entries(source)) {
    const missing: Missing = [];
    const found = read.ref('forme', key, missing);
    if (!found) {
      unmatched.add(missing);
      continue;
    }
    if (found.appearance) read.error('random-battle-appearance', `the key "${key}" names an appearance of ${found.id}`);
    if (keys.has(found.id)) read.error('random-battle-duplicate', `two keys become the forme ${found.id}`);
    keys.add(found.id);
    const made = make(found.id, key, value);
    if (made !== undefined) formes.set(found.id, made);
  }
  return byKey(formes);
}

const POOL_MOVES = ['exclusiveMoves', 'essentialMoves', 'comboMoves'] as const;

/** A forme of a pool file. A file that lists only moves gives one set without a role. */
function poolForme(read: Reader, unmatched: Unmatched, roles: Set<string>, forme: string, value: Json): RandomBattlePoolForme | undefined {
  const withSets = 'sets' in value;
  read.only(value, withSets ? ['level', 'sets'] : ['level', 'moves', ...POOL_MOVES, 'flagshipMove', 'secondaryMove', 'otherMoves'], forme);
  const sources = (withSets ? value.sets : [value]) as Json[];
  const sets = sources.flatMap((source): RandomBattleSet[] => {
    const missing: Missing = [];
    if (withSets) read.only(source, ['role', 'movepool', 'abilities', 'teraTypes', 'preferredTypes'], `${forme} set`);
    const moves = (values: string[] | undefined) => values?.map(v => read.move(v, missing));
    const movePool = moves(source.movepool ?? source.moves ?? source.otherMoves);
    const set: RandomBattleSet = {
      ...(source.role !== undefined ? { role: source.role as string } : {}),
      ...(movePool ? { movePool } : {}),
      ...(source.abilities ? { abilities: read.ids('ability', source.abilities, missing) } : {}),
      ...(source.teraTypes ? { teraTypes: read.ids('type', source.teraTypes, missing) } : {}),
      ...(source.preferredTypes ? { preferredTypes: read.ids('type', source.preferredTypes, missing) } : {}),
      ...Object.fromEntries(POOL_MOVES.flatMap(key => (source[key] ? [[key, moves(source[key])]] : []))),
      ...(source.flagshipMove ? { flagshipMove: read.move(source.flagshipMove, missing) } : {}),
      ...(source.secondaryMove ? { secondaryMove: read.move(source.secondaryMove, missing) } : {}),
    };
    if (set.role !== undefined) roles.add(set.role);
    unmatched.add(missing, forme);
    return missing.length > 0 ? [] : [set];
  });
  return sets.length > 0 ? { ...(value.level !== undefined ? { level: value.level as number } : {}), sets } : undefined;
}

const SET_KEYS = ['species', 'nickname', 'item', 'ability', 'nature', 'moves', 'evs', 'ivs', 'teraType', 'wantsTera', 'weight', 'gender', 'shiny', 'happiness', 'gigantamax', 'level'];
const FLAGS: Record<string, 'megaOnly' | 'zMoveOnly' | 'sharedLimit'> = { megaOnly: 'megaOnly', zMoveOnly: 'zMoveOnly', zmoveOnly: 'zMoveOnly', limEevee: 'sharedLimit' };

function factorySet(read: Reader, unmatched: Unmatched, forme: string, key: string, source: Json): FactorySet | undefined {
  read.only(source, SET_KEYS, `${forme} set`);
  const missing: Missing = [];
  const species = (source.species ?? key) as string;
  if (source.nickname !== undefined && source.nickname !== species) read.error('random-battle-nickname', `${forme} has the nickname "${source.nickname}"`);
  const own = read.ref('forme', species, missing);
  const set: FactorySet = {
    forme: own?.id ?? '',
    ...(own?.appearance ? { appearance: own.appearance } : {}),
    heldItems: list<string | undefined>(source.item).map(item => (item ? read.id('item', item, missing) : null)),
    abilities: read.ids('ability', list(source.ability ?? []), missing),
    natures: read.ids('nature', list(source.nature ?? []), missing),
    moveSlots: (source.moves as (string | string[])[]).map(slot => list(slot).map(m => read.move(m, missing))),
    evs: read.stats(source.evs ?? {}, `${forme} evs`),
    ...(source.ivs ? { ivs: read.stats(source.ivs, `${forme} ivs`) } : {}),
    ...(source.teraType ? { teraTypes: read.ids('type', list(source.teraType), missing) } : {}),
    ...(source.wantsTera !== undefined ? { wantsTera: source.wantsTera as boolean } : {}),
    ...(source.weight !== undefined ? { weight: source.weight as number } : {}),
    ...(source.gender ? { gender: source.gender as FactorySet['gender'] } : {}),
    ...(source.shiny !== undefined ? { shiny: source.shiny as boolean } : {}),
    ...(source.happiness !== undefined ? { friendship: source.happiness as number } : {}),
    ...(source.gigantamax !== undefined ? { gigantamax: source.gigantamax as boolean } : {}),
    ...(source.level !== undefined ? { level: source.level as number } : {}),
  };
  unmatched.add(missing, forme);
  return missing.length > 0 ? undefined : set;
}

/** A forme of a factory file. The CAP 1v1 file lists a forme's sets with nothing around them. */
function factoryForme(read: Reader, unmatched: Unmatched, forme: string, key: string, value: Json | Json[]): FactoryForme | undefined {
  const entry: Json = Array.isArray(value) ? { sets: value } : value;
  read.only(entry, ['sets', 'flags', 'weight', 'usage'], forme);
  if (entry.weight !== undefined && entry.usage !== undefined) read.error('random-battle-weight', `${forme} has both weight and usage`);
  const flags = (entry.flags ?? {}) as Json;
  read.only(flags, Object.keys(FLAGS), `${forme} flags`);
  const sets = (entry.sets as Json[]).flatMap(source => factorySet(read, unmatched, forme, key, source) ?? []);
  if (sets.length === 0) return undefined;
  const weight = (entry.weight ?? entry.usage) as number | undefined;
  return {
    ...(weight !== undefined ? { weight } : {}),
    ...Object.fromEntries(Object.entries(FLAGS).flatMap(([source, field]) => (flags[source] ? [[field, true]] : []))),
    sets,
  };
}

/** Showdown's packed Pokémon: `name|species|item|ability|moves|nature|evs|gender|ivs|shiny|level|happiness,hpType,ball,gmax,dynamax,teraType`. */
function member(read: Reader, packed: string, missing: Missing, reported: Set<string>, file: string): DraftMember {
  const fields = packed.split('|');
  const [name = '', speciesField = '', item = '', ability = '', moveList = '', nature = '', evs = '', gender = '', ivs = '', shiny = '', level = '', misc = ''] = fields;
  const [happiness = '', , ball = '', gmax = '', dynamax = '', teraType = '', ...rest] = misc.split(',');
  const species = speciesField || name;
  const unknown = { gender, level, happiness, ball, gmax, dynamax, extra: [...fields.slice(12), ...rest].join('') };
  for (const [field, value] of Object.entries(unknown)) if (value) read.error('random-battle-packed', `${species} has the packed field ${field}, which is not shipped`);
  if (speciesField && name !== 'Tera Captain' && name !== speciesField) read.error('random-battle-nickname', `${species} has the nickname "${name}"`);
  if (shiny && shiny !== 'S') read.error('random-battle-packed', `${species} has the shiny value "${shiny}"`);

  let own = read.ref('forme', species, missing);
  const battleOnly = own && !own.appearance ? Dex.species.get(species).battleOnly : undefined;
  if (Array.isArray(battleOnly)) read.error('random-battle-battle-only', `${species} exists only in battle and comes from more than one forme`);
  if (typeof battleOnly === 'string') {
    reported.add(`${file}: ${species} exists only in battle and ships as ${battleOnly}`);
    own = read.ref('forme', battleOnly, missing);
  }
  const moves = moveList.split(',').map(m => {
    if (toID(m).startsWith('hiddenpower')) read.error('random-battle-hidden-power', `${species} names Hidden Power`);
    return read.id('move', m, missing);
  });
  const numbers = (value: string, field: string): Partial<StatTable> | undefined => {
    const values = value.split(',');
    if (value && values.length !== STATS.length) read.error('random-battle-packed', `${species} has the ${field} "${value}"`);
    const stated = STATS.flatMap((stat, i) => (values[i] ? [[stat, Number(values[i])]] : []));
    return stated.length > 0 ? Object.fromEntries(stated) : undefined;
  };
  const statedEvs = numbers(evs, 'EVs');
  const statedIvs = numbers(ivs, 'IVs');
  return {
    forme: own?.id ?? '',
    ...(own?.appearance ? { appearance: own.appearance } : {}),
    heldItem: item ? read.id('item', item, missing) : null,
    ability: read.id('ability', ability, missing),
    moves,
    ...(nature ? { nature: read.id('nature', nature, missing) } : {}),
    ...(statedEvs ? { evs: statedEvs } : {}),
    ...(statedIvs ? { ivs: statedIvs } : {}),
    ...(shiny ? { shiny: true } : {}),
    teraType: read.id('type', teraType, missing),
    ...(name === 'Tera Captain' ? { teraCaptain: true as const } : {}),
  };
}

export function buildRandomBattles(input: RandomBattleInput): { randomBattles: Record<string, RandomBattleFile>; capRandomBattles: Record<string, RandomBattleFile>; findings: Finding[] } {
  const { files, randomBattleDates, randomBattleFiles } = input.source;
  const findings: Finding[] = [];
  const randomBattles: Record<string, RandomBattleFile> = {};
  const capRandomBattles: Record<string, RandomBattleFile> = {};
  const roles = new Set<string>();
  const used = new Set<string>();
  const battleOnly = new Set<string>();
  const ordinaryNames = namesOf(input, false);
  const capNames = namesOf(input, true);

  for (const { file, ruleset, kind, cap } of RANDOM_BATTLE_SOURCES) {
    const path = randomBattlePath(file);
    if (files[path] === undefined) {
      findings.push({ severity: 'error', check: 'random-battle-gone', message: `Showdown no longer has ${path}` });
      continue;
    }
    const source = JSON.parse(files[path]) as Json;
    const read = reader(input, file, cap ? capNames : ordinaryNames, findings, used);
    const unmatched = unmatchedList();
    const head = (): RandomBattleHeader => ({ asOf: randomBattleDates[path]!, ruleset, ...unmatched.header() });
    const out = cap ? capRandomBattles : randomBattles;
    const name = `${ruleset}/${kind}`;

    switch (kind) {
      case 'draft-factory': {
        read.only(source, ['matchups'], 'the file');
        const matchups = (source.matchups as string[][]).flatMap((pair): DraftMatchup[] => {
          const missing: Missing = [];
          if (pair.length !== 2) read.error('random-battle-packed', `a matchup has ${pair.length} teams`);
          const teams = pair.map(team => team.split(']').map(packed => member(read, packed, missing, battleOnly, file)));
          unmatched.add(missing);
          return missing.length > 0 ? [] : [{ teams: teams as DraftMatchup['teams'] }];
        });
        out[name] = { ...head(), kind, matchups };
        break;
      }
      case 'battle-factory':
      case 'bss-factory':
      case '1v1-factory': {
        const pool = (formes: Json) => formesOf(formes, read, unmatched, (forme, key, value: Json) => factoryForme(read, unmatched, forme, key, value));
        const pools: FactoryPool[] = kind === 'battle-factory'
          ? Object.entries(source).map(([tier, formes]) => ({ ...(tier === 'Mono' ? { monotype: true as const } : { tier }), formes: pool(formes as Json) }))
          : [{ formes: pool(source) }];
        out[name] = { ...head(), kind, pools };
        break;
      }
      default: {
        const formes = formesOf(source, read, unmatched, (forme, _key, value: Json) => poolForme(read, unmatched, roles, forme, value));
        out[name] = { ...head(), kind, formes };
      }
    }
  }

  const warn = (check: string, message: string) => findings.push({ severity: 'warn', check, message });
  for (const message of battleOnly) warn('random-battle-battle-only', message);
  const shipped = new Set([...RANDOM_BATTLE_SOURCES.map(s => s.file), ...SKIPPED_RANDOM_BATTLE_FILES]);
  for (const file of randomBattleFiles) if (!shipped.has(file)) warn('random-battle-new-file', `${randomBattlePath(file)} is not read`);
  const newRoles = [...roles].filter(role => !RANDOM_BATTLE_ROLES.includes(role)).sort();
  if (newRoles.length > 0) warn('random-battle-new-role', `new roles: ${newRoles.join(', ')}`);
  for (const [name] of input.crosswalk.byRow.get('showdown-random-battle') ?? []) {
    if (!used.has(String(name))) warn('random-battle-unused-entry', `the crosswalk entry for "${name}" is not used`);
  }
  const unknown = [...new Set([...Object.values(randomBattles), ...Object.values(capRandomBattles)].flatMap(f => (f.unmatched ?? []).map(u => u.name)))].sort();
  if (unknown.length > 0) warn('random-battle-unmatched-unknown', `sets are left out for names @pkmn does not know: ${unknown.join(', ')}`);
  return { randomBattles, capRandomBattles, findings };
}

/** The matchups as `{dir}/index.json` and parts of at most `MATCHUPS_PER_PART`, each with the file's header. */
export function splitDraftFile(dir: string, file: RandomBattleDraftFile): [path: string, value: unknown][] {
  const { matchups, ...head } = file;
  const [index, ...parts] = splitParts(dir, matchups, split => {
    let first = 0;
    return { ...head, parts: split.map(part => ({ first: (first += part.length) - part.length, count: part.length })) };
  }, { maxRecords: MATCHUPS_PER_PART });
  return [index!, ...parts.map(([path, value]): [string, unknown] => [path, { ...head, matchups: value }])];
}
