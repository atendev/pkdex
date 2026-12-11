import type { Finding } from '../pipeline/report';
import { WILD_PLACE_KINDS, type WildPlace } from '../schema/world';
import { PLACE_GAMES, type Serebii } from './serebii';
import type { WildFormeMap } from './pkhexWild';
import type { PkhexWildData } from './pkhexWildSource';
import { PLACE_FOLDERS, PLACE_PAGES, squash, type PlaceFolder, type SerebiiPlaceMon } from './serebiiSource';

export { WILD_PLACE_KINDS, type WildPlace };

export interface WildPlaceInput {
  serebii: Serebii;
  /** PKHeX's wild files: the Paldea file holds the species and forms the games' wild encounters name. */
  wild: PkhexWildData;
  /** `tables/pkhex-formes.json`: a forme's PKHeX national number and form. */
  pkhexMap: WildFormeMap;
  /** Every species: its national number and its formes, the base forme first. */
  species: Readonly<Record<string, { num: number; formes: readonly string[] }>>;
  /** Each version group's rosters, `presence/{group}.json`. */
  rosters: Readonly<Record<string, { formes?: { present?: readonly string[]; unknown?: readonly string[] } }>>;
  /** Every PokeAPI location, as a pkdex id. */
  locations: ReadonlySet<string>;
  /** Whether a disagreement is allowed by an entry of `exceptions/history-conflicts.json`. */
  allows(key: string): boolean;
}

export interface WildPlaceResult {
  /** Forme ID to its rows, in game order, then location, kind and level. */
  places: Record<string, WildPlace[]>;
  /** Rows shipped per game. */
  counts: Record<string, number>;
  findings: Finding[];
}

const byString = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const GAME_ORDER: readonly string[] = PLACE_FOLDERS.flatMap(f => PLACE_GAMES[f].games);
const KIND_ORDER: readonly string[] = WILD_PLACE_KINDS;

/**
 * Builds the place rows of the three Scarlet and Violet maps from Serebii's area pages. A page joins to the PokeAPI location with the same letters and digits (with or without
 * the `paldea-` prefix its Province areas carry), and a Pokémon of the page's wild list, fixed spawns and Tera battles becomes a row for each game of the map the Pokémon is not
 * excluded from by the map's own Scarlet-only and Violet-only layers. The page names a Pokémon by its national number and a form number or sprite suffix: a base form is the
 * species' base forme, and every other one has an entry in `tables/serebii-names.json` (`placeForms`, `placeTags`). A fixed spawn or Tera battle has one level, and a wild
 * row has none: the page gives no level range, rate or method.
 *
 * `serebii:places-rows`: each map has the pages it had when the check was written.
 * `serebii:places-names`: each page joins to one location, each Pokémon to a pkdex species and forme, and no table entry is unused.
 * `serebii:places-roster`: the forme is on the roster of the map's version group.
 * `serebii:places-pkhex`: a wild row's species is in PKHeX's Paldea wild file (and its form is, for a regional or other non-base form), which is the higher tier. A row the file
 * does not support is dropped, and is a warning unless `exceptions/history-conflicts.json` records `forme:<forme>:places:<group>`.
 */
export function buildWildPlaces({ serebii, wild, pkhexMap, species, rosters, locations, allows }: WildPlaceInput): WildPlaceResult {
  const findings: Finding[] = [];
  const error = (check: string, message: string) => findings.push({ severity: 'error', check, message });
  const speciesByNum = new Map(Object.entries(species).map(([id, s]) => [s.num, id] as const));
  const locationByKey = new Map<string, string>();
  for (const id of locations) {
    locationByKey.set(squash(id), id);
    if (id.startsWith('paldea-')) locationByKey.set(squash(id.slice('paldea-'.length)), id);
  }
  const pkhexOf = new Map<string, { national: number; form: number }>();
  for (const e of pkhexMap.entries) pkhexOf.set(e.forme, { national: e.national, form: e.form });
  const fileRows = wild.games.sv.rows;
  const inFile = new Set(fileRows.map(r => r[0]));
  const pairInFile = new Set(fileRows.map(r => `${r[0]}:${r[1]}`));

  const used = { forms: new Set<string>(), tags: new Set<string>() };
  const dropped = new Map<string, Set<string>>();
  const places: Record<string, WildPlace[]> = {};
  const counts: Record<string, number> = {};
  const seen = new Set<string>();
  let wildRows = 0;
  let fixedRows = 0;
  let teraRows = 0;
  let pairOnly = 0;

  for (const folder of PLACE_FOLDERS) {
    const { games, group } = PLACE_GAMES[folder];
    const pages = serebii.data.places.filter(p => p.page === folder);
    if (pages.length !== PLACE_PAGES[folder].length) error('serebii:places-rows', `the ${folder} map has ${pages.length} area pages, not ${PLACE_PAGES[folder].length}`);
    const roster = new Set([...(rosters[group]?.formes?.present ?? []), ...(rosters[group]?.formes?.unknown ?? [])]);
    const only = serebii.data.placeVersions[folder];
    const scarletOnly = new Set(only.scarlet);
    const violetOnly = new Set(only.violet);

    for (const page of pages) {
      const location = locationByKey.get(page.area);
      if (location === undefined) { error('serebii:places-names', `${folder}: the page "${page.area}" joins to no PokeAPI location`); continue; }
      const resolve = (mon: SerebiiPlaceMon, form: number | undefined): string | undefined => {
        const id = speciesByNum.get(mon.dex);
        if (id === undefined) { error('serebii:places-names', `${folder}/${page.area}: national number ${mon.dex} is no pkdex species`); return undefined; }
        let forme: string | undefined;
        if (form === undefined ? mon.tag === '' : form === 0 && !serebii.names.placeForms[`${mon.dex}:0`]) forme = species[id]!.formes[0];
        else {
          const key = form === undefined ? `${mon.dex}-${mon.tag}` : `${mon.dex}:${form}`;
          const entry = form === undefined ? serebii.names.placeTags[key] : serebii.names.placeForms[key];
          (form === undefined ? used.tags : used.forms).add(key);
          if (entry === undefined) { error('serebii:places-names', `${folder}/${page.area}: ${key} has no entry in tables/serebii-names.json (placeForms or placeTags)`); return undefined; }
          if (!species[id]!.formes.includes(entry.forme)) { error('serebii:places-names', `${folder}/${page.area}: ${key} maps to ${entry.forme}, which is no forme of ${id}`); return undefined; }
          forme = entry.forme;
        }
        return forme;
      };
      const add = (kind: WildPlace['kind'], mon: SerebiiPlaceMon, form: number | undefined, level: number | undefined): void => {
        const forme = resolve(mon, form);
        if (forme === undefined) return;
        if (!roster.has(forme)) {
          const key = `forme:${forme}:places:${group}`;
          (dropped.get(`${key}|roster`) ?? dropped.set(`${key}|roster`, new Set()).get(`${key}|roster`)!).add(`${location} ${kind}`);
          if (!allows(key)) findings.push({ severity: 'warn', check: 'serebii:places-roster', message: `${key}: the page lists ${forme} at ${location}, which is not on the ${group} forme roster. The row is left out: record it in exceptions/history-conflicts.json` });
          return;
        }
        if (kind === 'wild') {
          const pair = pkhexOf.get(forme);
          const num = species[speciesByNum.get(mon.dex)!]!.num;
          const supported = pair !== undefined && pair.form !== 0 ? pairInFile.has(`${pair.national}:${pair.form}`) : inFile.has(num);
          if (!supported) {
            const key = `forme:${forme}:places:${group}`;
            (dropped.get(`${key}|pkhex`) ?? dropped.set(`${key}|pkhex`, new Set()).get(`${key}|pkhex`)!).add(location);
            if (!allows(key)) findings.push({ severity: 'warn', check: 'serebii:places-pkhex', message: `${key}: the page lists ${forme} at ${location}, PKHeX's Paldea wild file has no ${pair !== undefined && pair.form !== 0 ? `(${pair.national}, form ${pair.form})` : `species ${num}`}. PKHeX is used and the row is left out: record it in exceptions/history-conflicts.json` });
            return;
          }
          if (pair !== undefined && pair.form === 0 && !pairInFile.has(`${num}:0`)) pairOnly++;
        }
        const exclusive = scarletOnly.has(mon.dex) ? [games[0]] : violetOnly.has(mon.dex) ? [games[1]] : games;
        for (const version of exclusive) {
          const id = `${version}/${forme}/${location}/${kind}/${level ?? ''}`;
          // Several entries of a page can be one forme (the seven colours of Minior's Meteor Form, the seasons of Deerling), and they are one row.
          if (seen.has(id)) continue;
          seen.add(id);
          (places[forme] ??= []).push({ version, forme, location, kind, ...(level !== undefined ? { level } : {}) });
          counts[version] = (counts[version] ?? 0) + 1;
          if (kind === 'wild') wildRows++; else if (kind === 'fixed') fixedRows++; else teraRows++;
        }
      };
      for (const m of page.wild) add('wild', m, m.form, undefined);
      for (const m of page.fixed) add('fixed', m, undefined, m.level);
      for (const m of page.tera) add('tera', m, undefined, m.level);
    }
  }

  for (const key of Object.keys(serebii.names.placeForms)) if (!used.forms.has(key)) error('serebii:places-names', `tables/serebii-names.json placeForms has ${key}, which no area page lists`);
  for (const key of Object.keys(serebii.names.placeTags)) if (!used.tags.has(key)) error('serebii:places-names', `tables/serebii-names.json placeTags has ${key}, which no fixed spawn or Tera battle lists`);

  const sort = (a: WildPlace, b: WildPlace) => GAME_ORDER.indexOf(a.version) - GAME_ORDER.indexOf(b.version) || byString(a.location, b.location) || KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || (a.level ?? 0) - (b.level ?? 0);
  for (const rows of Object.values(places)) rows.sort(sort);
  const sorted = Object.fromEntries(Object.keys(places).sort(byString).map(id => [id, places[id]!]));
  const total = Object.values(sorted).reduce((n, r) => n + r.length, 0);
  for (const [key, where] of [...dropped].sort(([a], [b]) => byString(a, b))) {
    const [conflict, why] = key.split('|');
    findings.push({ severity: 'report', check: 'serebii:places', message: `left out (${why === 'roster' ? 'not on the forme roster' : "not in PKHeX's Paldea wild file"}): ${conflict} at ${[...where].sort(byString).join(', ')}` });
  }
  findings.push({
    severity: 'report', check: 'serebii:places',
    message: `${total} place rows for ${Object.keys(sorted).length} formes (${wildRows} wild, ${fixedRows} fixed, ${teraRows} tera): ${Object.entries(counts).map(([g, n]) => `${g} ${n}`).join(', ')}. ${pairOnly} wild rows are of a base forme whose species is in PKHeX's file with another form only`,
  });
  return { places: sorted, counts, findings };
}
