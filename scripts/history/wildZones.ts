import type { Finding } from '../pipeline/report';
import type { PkhexWildData } from './pkhexWildSource';
import { ZONE_PAGES, type Serebii } from './serebii';
import { squash } from './serebiiSource';

/** What a zone list is: the zones the game builds for wild Pokémon to live in, the areas a mass outbreak happens in, or the Grand Underground's biome caves. */
export type WildZoneKind = (typeof ZONE_PAGES)[keyof typeof ZONE_PAGES]['kind'] | 'grand-underground';

/** One row of `indexes/forme-wild-zones/{formeId}.json`. */
export interface WildZone {
  version: string;
  forme: string;
  kind: WildZoneKind;
  zone: string;
}

export interface WildZoneInput {
  serebii: Serebii;
  /** PKHeX's wild files: the Legends: Z-A and Legends: Arceus files hold the species the games' wild encounters name. */
  wild: PkhexWildData;
  /** Every species: its national number and its formes, the base forme first. */
  species: Readonly<Record<string, { num: number; formes: readonly string[] }>>;
  /** Each version group's rosters, `presence/{group}.json`. */
  rosters: Readonly<Record<string, { formes?: { present?: readonly string[]; unknown?: readonly string[] } }>>;
}

export interface WildZoneResult {
  /** Forme ID to its rows, in game order then zone order. */
  zones: Record<string, WildZone[]>;
  /** Rows shipped per game. */
  counts: Record<string, number>;
  findings: Finding[];
}

const PKHEX_FILE = { za: 'za', arceus: 'la' } as const;
const byString = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
/** Numbers before text, and numbers by value: `wild-zone-2` before `wild-zone-10`. */
const byZone = (a: string, b: string) => byString(a.replace(/\d+$/, ''), b.replace(/\d+$/, '')) || Number(a.match(/\d+$/)?.[0] ?? 0) - Number(b.match(/\d+$/)?.[0] ?? 0) || byString(a, b);

/**
 * Builds the zone rows of the two lists. The pages name species, so a row goes to the species' base forme. Where the game's roster lacks the base forme and holds exactly
 * one other forme of the species (a Hisuian forme in Legends: Arceus), the row goes to that forme, and PKHeX's wild file must then list the species with no form 0. Where
 * the roster holds several formes of the species, or none, the row is not placed and is an error: nothing is guessed. A zone of the Legends: Z-A list is `wild-zone-<number>`
 * and an area of the Legends: Arceus outbreak list takes its id from `tables/serebii-names.json`.
 * `serebii:zones-rows`: each list has the length it had when the check was written. `serebii:zones-names`: every species names a pkdex species, every area has an id.
 * `serebii:zones-roster`: the forme is on the game's roster. `serebii:zones-pkhex`: the species' national number is in PKHeX's wild file of the game, which is
 * the higher tier, so a list that names a species the game's own file lacks fails the build.
 */
export function buildWildZones({ serebii, wild, species, rosters }: WildZoneInput): WildZoneResult {
  const findings: Finding[] = [];
  const error = (check: string, message: string) => findings.push({ severity: 'error', check, message });
  const speciesByKey = new Map(Object.keys(species).map(id => [squash(id), id] as const));
  const zones: Record<string, WildZone[]> = {};
  const counts: Record<string, number> = {};
  const substituted = new Set<string>();
  const leftOut = new Set<string>();

  const lists = {
    za: serebii.data.za.zones.map(z => ({ zone: `wild-zone-${z.zone}`, key: z.zone, species: z.species })),
    arceus: serebii.data.arceus.outbreaks.map(z => ({ zone: serebii.names.zones[z.zone]?.id, key: z.zone, species: z.species })),
  };
  for (const page of Object.keys(ZONE_PAGES) as (keyof typeof ZONE_PAGES)[]) {
    const { game, kind, zones: expected } = ZONE_PAGES[page];
    const list = lists[page];
    if (list.length !== expected) error('serebii:zones-rows', `the ${page} zone list has ${list.length} zones, not ${expected}`);
    const roster = new Set([...(rosters[game]?.formes?.present ?? []), ...(rosters[game]?.formes?.unknown ?? [])]);
    const fileRows = wild.games[PKHEX_FILE[page]].rows;
    const inFile = new Set(fileRows.map(r => r[0]));
    const hasBaseForm = new Set(fileRows.filter(r => r[1] === 0).map(r => r[0]));
    for (const { zone, key, species: keys } of list) {
      if (zone === undefined) { error('serebii:zones-names', `${page}: the area "${key}" has no id in tables/serebii-names.json`); continue; }
      for (const speciesKey of keys) {
        const id = speciesByKey.get(speciesKey);
        if (id === undefined) { error('serebii:zones-names', `${page}: "${speciesKey}" in ${zone} is no pkdex species`); continue; }
        const onRoster = species[id]!.formes.filter(f => roster.has(f));
        const base = species[id]!.formes[0];
        const num = species[id]!.num;
        // The base forme takes the row when it is the species' only forme on the roster, or when PKHeX's file lists the species' form 0. When the roster lacks the base forme and
        // holds one other forme of the species, and the file lists no form 0, that forme takes it. Anything else could be a regional forme, a pattern or another, so the row is
        // left out and reported, and nothing is guessed.
        const baseOn = base !== undefined && onRoster.includes(base);
        const forme = baseOn && (onRoster.length === 1 || hasBaseForm.has(num)) ? base
          : !baseOn && onRoster.length === 1 && !hasBaseForm.has(num) ? onRoster[0] : undefined;
        if (forme === undefined) { leftOut.add(`${page}: ${id} in ${zone} (the roster has ${onRoster.join(', ') || 'none of its formes'}; PKHeX's file ${hasBaseForm.has(num) ? 'lists' : 'does not list'} its form 0)`); continue; }
        if (forme !== base) substituted.add(`${page}: ${id} to ${forme}`);
        if (!inFile.has(num)) error('serebii:zones-pkhex', `${page}: ${id} (#${num}) in ${zone} is not in PKHeX's ${PKHEX_FILE[page]} wild file`);
        (zones[forme] ??= []).push({ version: game, forme, kind, zone });
        counts[game] = (counts[game] ?? 0) + 1;
      }
    }
  }
  for (const key of Object.keys(serebii.names.zones)) if (!serebii.data.arceus.outbreaks.some(z => z.zone === key)) error('serebii:zones-names', `tables/serebii-names.json has the zone ${key}, which the outbreak list does not name`);

  const order = (game: string) => Object.values(ZONE_PAGES).findIndex(p => p.game === game);
  for (const rows of Object.values(zones)) rows.sort((a, b) => order(a.version) - order(b.version) || byZone(a.zone, b.zone));
  const sorted = Object.fromEntries(Object.keys(zones).sort(byString).map(id => [id, zones[id]!]));
  const pairs = Object.values(sorted).flat();
  const seen = new Set<string>();
  for (const r of pairs) {
    const key = `${r.version}/${r.forme}/${r.zone}`;
    if (seen.has(key)) error('serebii:zones-rows', `${key} is listed twice`);
    seen.add(key);
  }
  if (leftOut.size > 0) findings.push({ severity: 'report', check: 'serebii:zones', message: `left out, because the species' forme is ambiguous: ${[...leftOut].sort(byString).join('; ')}` });
  if (substituted.size > 0) findings.push({ severity: 'report', check: 'serebii:zones', message: `placed on the one forme of the species on the roster, which PKHeX's file lists with no form 0: ${[...substituted].sort(byString).join('; ')}` });
  findings.push({ severity: 'report', check: 'serebii:zones', message: `${pairs.length} zone rows for ${Object.keys(sorted).length} formes: ${Object.entries(counts).map(([g, n]) => `${g} ${n}`).join(', ')}` });
  return { zones: sorted, counts, findings };
}

/** Joins two sets of zone rows by forme ID. A forme's rows from `first` stay ahead of its rows from `second`. */
export function mergeWildZones(first: WildZoneResult['zones'], second: WildZoneResult['zones']): WildZoneResult['zones'] {
  const ids = [...new Set([...Object.keys(first), ...Object.keys(second)])].sort(byString);
  return Object.fromEntries(ids.map(id => [id, [...(first[id] ?? []), ...(second[id] ?? [])]]));
}
