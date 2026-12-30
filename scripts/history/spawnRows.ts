import type { Finding } from '../pipeline/report';
import type { Unlock, WildPlace, WildZone } from '../schema/world';
import type { Bulbapedia } from './bulbapedia';
import { HISUI_SPAWNS_PAGE, PALDEA_SPAWNS_PAGE, PALDEA_TITLES, POKEWALKER_PAGE, ZA_SPAWNS_PAGE, type SpawnPage, type SpawnRow, type WalkerCourseRow } from './bulbapediaSpawns';
import { PKHEX_LOOKS, type PkhexLook } from './pkhexForms';
import type { PkhexWalkerSlot } from './pkhexSource';
import type { PkhexWildData } from './pkhexWildSource';
import { PLACE_GAMES, type Serebii } from './serebii';
import { squash, type PlaceFolder } from './serebiiSource';
import type { Rosters } from './entityGate';

const byString = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
type Species = Readonly<Record<string, { num: number; formes: readonly string[] }>>;

/** `tables/bulbapedia-forms.json`: a spawn table's number cell with a form suffix, to its forme. */
export type BulbapediaForms = Readonly<Record<string, { forme: string; appearance?: string; gender?: 'M' | 'F' } | null>>;

interface Placed { forme: string; appearance?: string; gender?: 'M' | 'F' }

/** Resolves number cells. A suffix needs a table entry (`null` leaves the row out); a bare number is the base forme, or the one forme of the species on the roster. */
export function formeResolver(species: Species, forms: BulbapediaForms, error: (message: string) => void) {
  const byNum = new Map(Object.values(species).map(s => [s.num, s] as const));
  const byName = new Map(Object.entries(species).map(([id, s]) => [squash(id), s] as const));
  return {
    resolve(cell: string, roster: ReadonlySet<string>): Placed | undefined {
      const found = byNum.get(Number(/^\d+/.exec(cell)?.[0])) ?? byName.get(cell);
      if (!found) { error(`the number cell ${cell} names no species`); return undefined; }
      if (/^\d+$/.test(cell) || byName.has(cell)) {
        const base = found.formes[0]!;
        if (roster.has(base)) return { forme: base };
        const on = found.formes.filter(f => roster.has(f));
        return { forme: on.length === 1 ? on[0]! : base };
      }
      const entry = forms[cell];
      if (entry === undefined) { error(`the number cell ${cell} has no entry in tables/bulbapedia-forms.json`); return undefined; }
      if (entry === null) return undefined;
      if (!found.formes.includes(entry.forme)) { error(`${cell} maps to ${entry.forme}, which is no forme of its species`); return undefined; }
      return entry;
    },
  };
}
export type FormeResolver = ReturnType<typeof formeResolver>;

const numbersOf = (species: Species): ReadonlyMap<string, number> => new Map(Object.values(species).flatMap(s => s.formes.map(f => [f, s.num] as const)));

/** Why a row is not shipped: the forme is off the roster, or the game's wild file, which is the higher tier, does not hold it. */
function supportOf(wild: PkhexWildData, game: 'sv' | 'la' | 'za', pkhex: ReadonlyMap<string, { national: number; form: number }>, species: Species) {
  const inFile = new Set(wild.games[game].rows.map(r => r[0]));
  const pairs = new Set(wild.games[game].rows.map(r => `${r[0]}:${r[1]}`));
  const numberOf = numbersOf(species);
  return (forme: string, roster: ReadonlySet<string>): string | undefined => {
    if (!roster.has(forme)) return 'not on the forme roster';
    const pair = pkhex.get(forme);
    const held = pair !== undefined && pair.form !== 0 ? pairs.has(`${pair.national}:${pair.form}`) : inFile.has(numberOf.get(forme)!);
    return held ? undefined : `not in PKHeX's ${game} wild file`;
  };
}

const rosterOf = (rosters: Rosters, group: string) => new Set([...(rosters[group]?.formes?.present ?? []), ...(rosters[group]?.formes?.unknown ?? [])]);

interface Shared {
  bulbapedia: Bulbapedia;
  wild: PkhexWildData;
  species: Species;
  rosters: Rosters;
  forms: BulbapediaForms;
  pkhexMap: { entries: readonly { forme: string; national: number; form: number }[] };
}

export interface SpawnResult<T> {
  rows: Record<string, T[]>;
  counts: Record<string, number>;
  findings: Finding[];
}

/** Adds rows to the index: a detailed row replaces the bare Serebii row with its values, and equal rows are one. */
function merge<T extends { version: string; forme: string; kind: string }>(base: Readonly<Record<string, readonly T[]>>, added: readonly T[], key: (row: T) => string, bare: (row: T) => boolean): Record<string, T[]> {
  const detailed = new Set(added.map(key));
  const out: Record<string, T[]> = {};
  const seen = new Set<string>();
  for (const row of [...Object.values(base).flat().filter(r => !(bare(r) && detailed.has(key(r)))), ...added]) {
    const id = JSON.stringify(row);
    if (seen.has(id)) continue;
    seen.add(id);
    (out[row.forme] ??= []).push(row);
  }
  for (const rows of Object.values(out)) rows.sort((a, b) => byString(a.version, b.version) || byString(key(a), key(b)) || byString(JSON.stringify(a), JSON.stringify(b)));
  return Object.fromEntries(Object.keys(out).sort(byString).map(id => [id, out[id]!]));
}

const countByGame = (rows: Readonly<Record<string, readonly { version: string }[]>>) => {
  const counts: Record<string, number> = {};
  for (const row of Object.values(rows).flat()) counts[row.version] = (counts[row.version] ?? 0) + 1;
  return counts;
};

function reporter(check: string) {
  const findings: Finding[] = [];
  const left = new Map<string, number>();
  return {
    findings,
    error: (message: string) => findings.push({ severity: 'error', check, message }),
    note: (message: string) => findings.push({ severity: 'report', check, message }),
    leave: (why: string, n = 1) => left.set(why, (left.get(why) ?? 0) + n),
    close() {
      for (const [why, n] of [...left].sort(([a], [b]) => byString(a, b))) findings.push({ severity: 'report', check, message: `${n} rows left out: ${why}` });
    },
  };
}

function coverage(note: (message: string) => void, label: string, pages: readonly SpawnPage[]) {
  const without = pages.filter(p => p.rows.length === 0).map(p => p.page);
  note(`${label}: ${pages.length - without.length} of ${pages.length} pages have rows${without.length > 0 ? ` (none: ${without.join(', ')})` : ''}`);
}

export interface PlaceSpawnInput extends Shared {
  serebii: Serebii;
  /** The place rows of Serebii's area pages, which keep their values. */
  places: Readonly<Record<string, readonly WildPlace[]>>;
  /** Place rows other sources' readers built: Brilliant Diamond and Shining Pearl's Solaceon Ruins. */
  extraPlaces: readonly WildPlace[];
  /** Every PokeAPI location as a pkdex id, with the ids of its areas. */
  locations: ReadonlyMap<string, readonly string[]>;
  /** `tables/pkhex-locations.json`, the Scarlet and Violet numbers. */
  paldeaNumbers: Readonly<Record<number, string>>;
}

const folderOfTitle = (index: number): PlaceFolder => (index <= PALDEA_TITLES.indexOf('Great Crater of Paldea') ? 'paldea' : index < PALDEA_TITLES.indexOf('Canyon Biome') ? 'kitakami' : 'terarium');
const PALDEA_FOLDERS: ReadonlyMap<string, PlaceFolder> = new Map(PALDEA_TITLES.map((title, i) => [squash(title), folderOfTitle(i)]));

/** The map a Scarlet and Violet location number of PKHeX is on. The game numbers the places of Paldea first, then Kitakami's from 132 and the Terarium's from 172. */
const folderOfNumber = (number: number): PlaceFolder => (number < 132 ? 'paldea' : number < 172 ? 'kitakami' : 'terarium');

/** Pages of places PokeAPI has no location for, listed in `docs/limitations.md`. Their rows ship once PokeAPI has one. */
const UNPLACED_PAGES: ReadonlySet<string> = new Set(['colonnadehollow', 'crevassepassage', 'secrethollow']);

/** The place rows of Scarlet, Violet, their DLC and Legends: Arceus: Serebii's, the spawn tables of Bulbapedia and PKHeX's fixed spawns. */
export function buildPlaceSpawns(input: PlaceSpawnInput): SpawnResult<WildPlace> {
  const { bulbapedia, wild, species, rosters, serebii, locations, paldeaNumbers } = input;
  const r = reporter('spawns:places');
  const resolver = formeResolver(species, input.forms, r.error);
  const pkhex = new Map(input.pkhexMap.entries.map(e => [e.forme, e] as const));
  const numberOf = numbersOf(species);
  const locationByKey = new Map<string, string>();
  for (const id of locations.keys()) {
    locationByKey.set(squash(id), id);
    for (const region of ['paldea', 'hisui']) if (id.startsWith(`${region}-`)) locationByKey.set(squash(id.slice(region.length + 1)), id);
  }
  const locate = (page: string) => locationByKey.get(page) ?? locationByKey.get(page.replace(/(paldea|hisui)$/, ''));
  const unplaced = ({ page, rows }: SpawnPage) => {
    if (UNPLACED_PAGES.has(page)) r.leave(`${page}: PokeAPI has no location for it`, rows.length);
    else r.error(`the page ${page} joins to no location`);
  };
  const added: WildPlace[] = [...input.extraPlaces];
  const paldeaSupport = supportOf(wild, 'sv', pkhex, species);
  const gamesOf = (folder: PlaceFolder, dex: number, only?: string) => {
    const { games } = PLACE_GAMES[folder];
    const exclusive = serebii.data.placeVersions[folder];
    const side = only ?? (exclusive.scarlet.includes(dex) ? 'scarlet' : exclusive.violet.includes(dex) ? 'violet' : undefined);
    return side === undefined ? games : [games[side === 'scarlet' ? 0 : 1]];
  };
  const rowFields = ({ dex: _, kind: _k, versions: _v, ...fields }: SpawnRow) => fields;

  const paldea = bulbapedia.spawnPages(PALDEA_SPAWNS_PAGE);
  coverage(r.note, 'Scarlet and Violet', paldea);
  for (const page of paldea) {
    const folder = PALDEA_FOLDERS.get(page.page)!;
    const location = page.page === 'greatcraterofpaldea' ? 'great-crater-of-paldea' : locate(page.page);
    if (location === undefined) { unplaced(page); continue; }
    const roster = rosterOf(rosters, PLACE_GAMES[folder].group);
    for (const row of page.rows) {
      const found = resolver.resolve(row.dex, roster);
      if (!found) continue;
      const why = paldeaSupport(found.forme, roster);
      // The Great Crater's fixed encounters are not wild slots, so the wild file does not check them.
      if (why && (row.kind === 'wild' || !roster.has(found.forme))) { r.leave(`Paldea: ${why}`); continue; }
      for (const version of gamesOf(folder, numberOf.get(found.forme)!, row.versions)) {
        added.push({ version, forme: found.forme, location, kind: row.kind, ...rowFields(row), ...(found.appearance ? { appearance: found.appearance } : {}) });
      }
    }
  }

  const hisui = bulbapedia.spawnPages(HISUI_SPAWNS_PAGE);
  coverage(r.note, 'Legends: Arceus', hisui);
  const hisuiRoster = rosterOf(rosters, 'legends-arceus');
  const hisuiSupport = supportOf(wild, 'la', pkhex, species);
  for (const page of hisui) {
    for (const [why, n] of Object.entries(page.skipped)) r.leave(`Legends: Arceus ${why}`, n);
    if (page.rows.length === 0) continue;
    const location = locate(page.page);
    if (location === undefined) { unplaced(page); continue; }
    const areas = locations.get(location) ?? [];
    for (const row of page.rows) {
      const found = resolver.resolve(row.dex, hisuiRoster);
      if (!found) continue;
      const why = hisuiSupport(found.forme, hisuiRoster);
      if (why) { r.leave(`Legends: Arceus: ${why}`); continue; }
      added.push({ version: 'legends-arceus', forme: found.forme, location, ...(areas.length === 1 ? { area: areas[0]! } : {}), kind: row.kind, ...rowFields(row), ...(found.appearance ? { appearance: found.appearance } : {}) });
    }
  }

  // PKHeX's fixed spawns add the place and level the pages lack. A spawn that can be met on both sides of a border names each place, and has a row for each.
  const formeByPair = new Map(input.pkhexMap.entries.filter(e => e.form !== 0).map(e => [`${e.national}:${e.form}`, { forme: e.forme }] as const));
  const baseByNum = new Map(Object.values(species).map(s => [s.num, s.formes[0]!] as const));
  const lookOf = (num: number, form: number): PkhexLook | undefined => {
    const base = baseByNum.get(num);
    return form === 0 && base !== undefined ? { forme: base } : formeByPair.get(`${num}:${form}`) ?? PKHEX_LOOKS.get(`${num}:${form}`);
  };
  const placeKey = (p: WildPlace) => `${p.version}/${p.forme}/${p.location}/${p.kind}/${p.level}`;
  const lookKey = (p: WildPlace) => `${placeKey(p)}/${p.appearance ?? ''}`;
  const pkhexRows = new Map<string, WildPlace>();
  for (const [num, form, level, numbers, tera] of wild.fixed) {
    const look = lookOf(num, form);
    if (look === undefined) { r.leave('PKHeX fixed spawn of a form with no forme'); continue; }
    for (const number of numbers) {
      const location = paldeaNumbers[number];
      if (location === undefined) { r.leave('PKHeX fixed spawn whose location number joins to no place'); continue; }
      const folder = folderOfNumber(number);
      if (!rosterOf(rosters, PLACE_GAMES[folder].group).has(look.forme)) { r.leave('PKHeX fixed spawn off the forme roster'); continue; }
      for (const version of gamesOf(folder, num)) {
        const row: WildPlace = { version, ...look, location, kind: tera ? 'tera' : 'fixed', level };
        pkhexRows.set(lookKey(row), row);
      }
    }
  }
  // Serebii names no look, so its row is the same spawn as a PKHeX row that names one, unless PKHeX also has the default look there.
  const lookNamed = new Set([...pkhexRows.values()].filter(p => p.appearance !== undefined).map(placeKey));
  const levelled = Object.values(input.places).flat().filter(p => p.level !== undefined);
  const serebiiKept = (p: WildPlace) => !lookNamed.has(placeKey(p)) || pkhexRows.has(lookKey(p));
  const places = Object.fromEntries(Object.entries(input.places).map(([forme, list]) => [forme, list.filter(serebiiKept)]));
  const shipped = new Set([...added, ...levelled.filter(serebiiKept)].map(lookKey));
  added.push(...[...pkhexRows].filter(([key]) => !shipped.has(key)).map(([, row]) => row));
  const pkhexPlaces = new Set([...pkhexRows.values()].map(placeKey));
  const unconfirmed = levelled.filter(p => !pkhexPlaces.has(placeKey(p))).length;
  r.note(`Serebii's fixed spawns and Tera battles: ${levelled.length - unconfirmed} of ${levelled.length} are in PKHeX's fixed spawn file at the same place and level`);

  const rows = merge(places, added, p => `${p.version}/${p.location}/${p.kind}/${p.forme}`, p => p.level === undefined && p.minLevel === undefined && p.kind === 'wild');
  r.close();
  return { rows, counts: countByGame(rows), findings: r.findings };
}

export interface ZoneSpawnInput extends Shared {
  /** The zone rows of Serebii's lists and the Grand Underground's. */
  zones: Readonly<Record<string, readonly WildZone[]>>;
  walker: readonly PkhexWalkerSlot[];
  moveByNumber: ReadonlyMap<number, string>;
}

/** The courses in the order of PKHeX's Pokéwalker file, six slots each (`PokewalkerCourse4`). */
export const WALKER_COURSES = [
  'refreshing-field', 'noisy-forest', 'rugged-road', 'beautiful-beach', 'suburban-area', 'dim-cave', 'blue-lake', 'town-outskirts', 'hoenn-field', 'warm-beach', 'volcano-path',
  'treehouse', 'scary-cave', 'sinnoh-field', 'icy-mountain-rd', 'big-forest', 'white-lake', 'stormy-beach', 'resort', 'quiet-cave', 'beyond-the-sea', 'night-skys-edge',
  'yellow-forest', 'rally', 'sightseeing', 'winners-path', 'amity-meadow',
] as const;
const SLOTS_PER_COURSE = 6;

const unlockOf = (course: WalkerCourseRow): Unlock | undefined => {
  const unlock: Unlock = {
    ...(course.watts !== undefined ? { watts: course.watts } : {}),
    ...(course.nationalDex ? { nationalDex: true as const } : {}),
    ...(course.special === 'foreign-pokemon' ? { tradedPokemon: 'foreign' as const } : {}),
    ...(course.special === 'jirachi' ? { transfer: 'jirachi' } : {}),
    ...(course.special === 'event' ? { eventDownload: true as const } : {}),
  };
  return Object.keys(unlock).length > 0 ? unlock : undefined;
};

/** The zone rows with the Z-A spawn tables and the Pokéwalker courses. */
export function buildZoneSpawns(input: ZoneSpawnInput): SpawnResult<WildZone> {
  const { bulbapedia, wild, species, rosters, walker, moveByNumber } = input;
  const r = reporter('spawns:zones');
  const resolver = formeResolver(species, input.forms, r.error);
  const pkhex = new Map(input.pkhexMap.entries.map(e => [e.forme, e] as const));
  const added: WildZone[] = [];

  const za = bulbapedia.spawnPages(ZA_SPAWNS_PAGE);
  coverage(r.note, 'Legends: Z-A', za);
  const roster = rosterOf(rosters, 'legends-za');
  const support = supportOf(wild, 'za', pkhex, species);
  for (const page of za) {
    for (const [why, n] of Object.entries(page.skipped)) r.leave(`Legends: Z-A ${why}`, n);
    const zone = page.page.replace(/^wildzone/, 'wild-zone-');
    for (const { dex, kind: _, versions: _v, level: _l, scaledMinLevel: _a, scaledMaxLevel: _b, terrain: _t, weights: _w, ...fields } of page.rows) {
      const found = resolver.resolve(dex, roster);
      if (!found) continue;
      const why = support(found.forme, roster);
      if (why) { r.leave(`Legends: Z-A: ${why}`); continue; }
      added.push({ version: 'legends-za', forme: found.forme, kind: 'wild-zone', zone, ...fields, ...(found.gender ? { gender: found.gender } : {}) });
    }
  }

  const courses = new Map(bulbapedia.walkerCourses(POKEWALKER_PAGE).map(c => [c.course, c] as const));
  if (walker.length !== WALKER_COURSES.length * SLOTS_PER_COURSE) r.error(`the Pokéwalker file has ${walker.length} slots, not ${WALKER_COURSES.length * SLOTS_PER_COURSE}`);
  const baseByNum = new Map(Object.values(species).map(s => [s.num, s.formes[0]!] as const));
  walker.forEach((slot, i) => {
    const zone = WALKER_COURSES[Math.floor(i / SLOTS_PER_COURSE)]!;
    const course = courses.get(squash(zone));
    if (!course) { r.error(`the Pokéwalker page has no course ${zone}`); return; }
    const forme = baseByNum.get(slot.species);
    const moves = slot.moves.flatMap(n => moveByNumber.get(n) ?? []);
    if (forme === undefined || moves.length !== slot.moves.length) { r.error(`Pokéwalker slot ${i} has no forme or move match`); return; }
    const unlock = unlockOf(course);
    const gender = slot.gender === 0 ? 'M' : slot.gender === 1 ? 'F' : undefined;
    for (const version of ['heartgold', 'soulsilver']) {
      added.push({ version, forme, kind: 'pokewalker-course', zone, minLevel: slot.level, maxLevel: slot.level, ...(gender ? { gender } : {}), moves, ...(unlock ? { unlock } : {}) });
    }
  });

  const rows = merge(input.zones, added, z => `${z.version}/${z.zone}/${z.kind}/${z.forme}`, z => z.kind === 'wild-zone' && z.minLevel === undefined && z.alphaMinLevel === undefined);
  r.close();
  return { rows, counts: countByGame(rows), findings: r.findings };
}
