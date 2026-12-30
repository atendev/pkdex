import type { SpecialEncounter, SpecialEncounterKind } from '../../src/records';
import type { ChampionsBuild, InGameTrade, RosterRanchExtract, TradePokemon } from '../history/bulbapediaGiftsSource';
import type { PkhexSpecialRow } from '../history/pkhexSpecial';
import type { Finding } from '../pipeline/report';
import { squash } from '../history/serebiiSource';
import { toId } from '../ids/toId';
import type { PkhexLocations } from './pkhexLocations';

export interface SpecialFormeFacts {
  species: string;
  abilities: { '0': string; '1'?: string; H?: string };
}

/** What the build reads of a `FormeEncounter` row. */
export interface PokeapiRow {
  version: string;
  location: string;
  method: string;
  conditions: readonly string[];
}

export interface SpecialInput {
  /** PKHeX's rows. Rows with `promotion` belong to the events, and rows with `weather` are respawning spawns. */
  rows: readonly PkhexSpecialRow[];
  /** The forme of a PKHeX national number and form. */
  formeOf(species: number, form: number): string | undefined;
  formes: Readonly<Record<string, SpecialFormeFacts>>;
  species: Readonly<Record<string, { num: number; formes: readonly string[] }>>;
  moves: Readonly<Record<string, { num?: number }>>;
  /** Every item id. */
  items: ReadonlySet<string>;
  /** The item of an item number, as a squashed name. Only Generation 4 rows hold an item, whose numbers are the ones the later games use. */
  itemName(num: number): string | undefined;
  places: PkhexLocations;
  /** Every location id, for the places Bulbapedia names. */
  locations: ReadonlySet<string>;
  pokeapi: Readonly<Record<string, readonly PokeapiRow[]>>;
  ranch: RosterRanchExtract;
  trades: readonly InGameTrade[];
  /** Game ids in `games.json` order. */
  games: readonly string[];
}

export interface SpecialBuild {
  rows: Record<string, SpecialEncounter[]>;
  counts: { byGame: Record<string, number>; byKind: Record<string, number>; joined: Record<string, { joined: number; numbered: number }> };
  findings: Finding[];
}

/** The PKHeX (national number, form) pairs that are an appearance of a forme. */
const APPEARANCES: ReadonlyMap<string, { forme: string; appearance: string }> = new Map([
  ['422:1', { forme: 'shellos', appearance: 'east' }],
  ...[...'bcdefghijklmnopqrstuvwxyz', 'exclamation', 'question'].map((letter, i): [string, { forme: string; appearance: string }] => [`201:${i + 1}`, { forme: 'unown', appearance: letter }]),
]);

const GIFT_METHODS: ReadonlySet<string> = new Set(['gift', 'gift-egg']);
const STATIC_METHODS: ReadonlySet<string> = new Set(['static', 'pokeflute', 'squirt-bottle', 'wailmer-pail', 'devon-scope', 'roaming-grass', 'roaming-water']);
const TRADE_METHOD = 'npc-trade';
const TRADE_CONDITION = 'trade-';
const ANY_POKEMON = 'any-pokemon';
const CHAMPIONS = 'champions';

const only = <T>(values: readonly T[]): T | undefined => (new Set(values).size === 1 ? values[0] : undefined);
const compact = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

export function buildSpecialEncounters(input: SpecialInput): SpecialBuild {
  const { formes, species, places, locations, pokeapi } = input;
  const findings: Finding[] = [];
  const report = (check: string, message: string) => findings.push({ severity: 'report', check, message });
  const errors: string[] = [];
  const out = new Map<string, Map<string, SpecialEncounter>>();
  const joined: Record<string, { joined: number; numbered: number }> = {};
  const unjoined = new Map<string, Set<number>>();
  const usedTrades = new Set<InGameTrade>();

  const add = (row: SpecialEncounter) => {
    const rows = out.get(row.forme) ?? new Map<string, SpecialEncounter>();
    out.set(row.forme, rows.set(JSON.stringify(row), row));
  };

  const speciesByDex = new Map(Object.values(species).map(s => [s.num, s]));
  const tradeForme = ({ dex, form }: TradePokemon): string | undefined => {
    const base = speciesByDex.get(dex)?.formes[0];
    if (base === undefined || form === undefined || form === 'west') return base;
    const id = form === 'paldeacombat' ? `${base}-paldea-combat` : `${base}-${form}`;
    return formes[id] ? id : undefined;
  };

  // A Bulbapedia place name is a PokeAPI location name, sometimes without the region its id starts with.
  const placeNamed = (name: string, game: string): string | undefined => {
    const id = toId(name);
    if (locations.has(id)) return id;
    const regions = new Set(Object.values(places[game] ?? {}).map(l => l.split('-')[0]!));
    return only([...regions].map(region => `${region}-${id}`).filter(l => locations.has(l)));
  };

  const moveByNum = new Map(Object.entries(input.moves).flatMap(([id, m]) => (m.num === undefined ? [] : [[m.num, id] as const])));
  const moveId = (num: number, at: string): string => {
    const id = moveByNum.get(num);
    if (id === undefined) errors.push(`${at}: unknown move ${num}`);
    return id ?? String(num);
  };
  const itemBySquash = new Map([...input.items].map(id => [squash(id), id]));
  const itemId = (name: string | undefined, at: string): string | undefined => {
    const id = name === undefined ? undefined : itemBySquash.get(squash(name));
    if (id === undefined) errors.push(`${at}: unknown item ${name}`);
    return id;
  };

  let weather = 0;
  for (const source of input.rows) {
    // A weather spawn comes back, except the ones the game fixes IVs or moves for.
    const respawns = source.weather && !source.ivs && !source.moves;
    if (respawns) weather++;
    if (respawns || source.promotion) continue;
    const at = `${source.array} species ${source.species} form ${source.form}`;
    const look = APPEARANCES.get(`${source.species}:${source.form}`);
    const forme = source.randomForm ? speciesByDex.get(source.species)?.formes[0] : look?.forme ?? input.formeOf(source.species, source.form);
    if (forme === undefined || !formes[forme]) { errors.push(`${at}: no such forme`); continue; }

    // A one-time Pokémon that can cross into other areas, as the Galarian birds do, wanders like a roaming one.
    const wanders = source.roaming || (source.weather && source.crossover);
    for (const game of source.games) {
      const number = wanders ? undefined : source.egg ? source.eggLocation ?? source.location : source.location;
      let location: string | undefined;
      if (number !== undefined) {
        location = places[game]?.[number];
        const count = (joined[game] ??= { joined: 0, numbered: 0 });
        count.numbered++;
        if (location !== undefined) count.joined++;
        else unjoined.set(game, (unjoined.get(game) ?? new Set()).add(number));
      }

      const known = (pokeapi[forme] ?? []).filter(e => e.version === game);
      let kind: SpecialEncounterKind | undefined = source.trade ? 'trade' : source.egg ? 'egg' : undefined;
      let matching = known.filter(e => e.method === TRADE_METHOD);
      if (kind === undefined) {
        const there = known.filter(e => GIFT_METHODS.has(e.method) || STATIC_METHODS.has(e.method));
        matching = location === undefined ? there : there.filter(e => e.location === location);
        kind = only(matching.map(e => (GIFT_METHODS.has(e.method) ? 'gift' as const : 'static' as const)));
      }

      let asksFor: string | undefined;
      if (source.trade) {
        // PKHeX lists a DLC's trades under the base game, and Bulbapedia under the DLC, whose game id ends with it.
        const trades = input.trades.filter(t => (t.game === game || t.game.endsWith(`-${game}`)) && tradeForme(t.gives) === forme);
        for (const t of trades) usedTrades.add(t);
        const asked = only(matching.flatMap(e => e.conditions.filter(c => c.startsWith(TRADE_CONDITION)).map(c => c.slice(TRADE_CONDITION.length))));
        // PokeAPI names two where either is taken, which one field cannot hold.
        if (asked !== undefined && asked !== ANY_POKEMON && !asked.includes('-or-')) {
          asksFor = formes[asked] ? asked : species[asked]?.formes[0];
          if (asksFor === undefined) errors.push(`${at}: PokeAPI asks for ${asked}, which is no forme`);
        } else if (asked === undefined) {
          const offered = only(trades.map(t => (t.asks ? tradeForme(t.asks) : ANY_POKEMON)));
          asksFor = offered === ANY_POKEMON ? undefined : offered;
        }
        location ??= only(matching.map(e => e.location)) ?? only(trades.map(t => placeNamed(t.location, game)));
      } else if (number === undefined && !wanders) {
        location = only(matching.map(e => e.location));
      }

      add(compact<SpecialEncounter>({
        game,
        forme,
        appearance: look?.appearance,
        kind,
        level: source.levelMax === undefined ? source.level : undefined,
        location,
        asksFor,
        gender: source.gender === 'male' ? 'M' : source.gender === 'female' ? 'F' : undefined,
        nature: source.nature,
        abilitySlot: source.abilitySlot,
        ivs: source.ivs,
        moves: source.moves?.map(n => moveId(n, at)),
        ball: source.ball,
        heldItem: source.heldItem === undefined ? undefined : itemId(input.itemName(source.heldItem), at),
        teraType: source.teraType,
        shinyLocked: source.shinyLocked,
        titan: source.titan,
      }));
    }
  }

  const championsRow = (build: ChampionsBuild, heldItem: string | undefined) => {
    const at = `Roster Ranch ${build.species}`;
    const forme = speciesByDex.get(build.dex)?.formes[0];
    if (forme === undefined) { errors.push(`${at}: no species ${build.dex}`); return; }
    const slot = (['0', '1', 'H'] as const).find(s => squash(formes[forme]!.abilities[s] ?? '') === build.ability);
    if (slot === undefined) errors.push(`${at}: ${build.ability} is no ability of ${forme}`);
    const moves = build.moves.map(name => {
      const id = Object.keys(input.moves).find(m => squash(m) === name);
      if (id === undefined) errors.push(`${at}: unknown move ${name}`);
      return id ?? name;
    });
    add(compact<SpecialEncounter>({
      game: CHAMPIONS,
      forme,
      kind: 'gift',
      gender: build.gender === 'male' ? 'M' : build.gender === 'female' ? 'F' : undefined,
      nature: build.nature,
      abilitySlot: slot,
      statPoints: build.statPoints,
      moves,
      heldItem: heldItem === undefined ? undefined : itemId(heldItem, at),
    }));
  };
  for (const build of input.ranch.lineup) championsRow(build, undefined);
  for (const { members } of input.ranch.teams) for (const member of members) championsRow(member, member.heldItem);

  if (errors.length > 0) throw new Error(`Special encounters build failed with ${errors.length} problem(s):\n  ${errors.slice(0, 20).join('\n  ')}`);

  if (weather > 0) report('special-weather', `${weather} respawning weather spawns are not one-time and are left out`);
  for (const [game, numbers] of unjoined) report('special-location', `${game}: location numbers that join to no location: ${[...numbers].sort((a, b) => a - b).join(', ')}`);
  const unused = input.trades.filter(t => !usedTrades.has(t));
  if (unused.length > 0) report('special-trades', `Bulbapedia trades PKHeX has no row for: ${unused.map(t => `${t.game} ${t.gives.species}`).join(', ')}`);

  const order = (game: string) => input.games.indexOf(game);
  const rows = Object.fromEntries([...out].sort(([a], [b]) => (a < b ? -1 : 1)).map(([forme, byKey]) => [
    forme,
    [...byKey].sort(([a, x], [b, y]) => order(x.game) - order(y.game) || (x.level ?? 0) - (y.level ?? 0) || (a < b ? -1 : 1)).map(([, row]) => row),
  ]));
  const byGame: Record<string, number> = {};
  const byKind: Record<string, number> = {};
  for (const row of Object.values(rows).flat()) {
    byGame[row.game] = (byGame[row.game] ?? 0) + 1;
    byKind[row.kind ?? 'none'] = (byKind[row.kind ?? 'none'] ?? 0) + 1;
  }
  return { rows, counts: { byGame, byKind, joined }, findings };
}
