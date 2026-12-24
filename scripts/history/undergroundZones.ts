import type { Finding } from '../pipeline/report';
import { BDSP_CAVE_TITLES, bdspPageId, type BdspRow } from './bdspExtract';
import type { BulbapediaData } from './bulbapediaSource';
import type { PkhexWildData } from './pkhexWildSource';
import type { WildZone, WildZoneResult } from './wildZones';

export interface UndergroundZoneInput {
  bulbapedia: BulbapediaData;
  /** PKHeX's wild files: the species each game's underground file names. */
  wild: PkhexWildData;
  /** Every species: its national number and its formes, the base forme first. */
  species: Readonly<Record<string, { num: number; formes: readonly string[] }>>;
  /** The forme roster of the Brilliant Diamond and Shining Pearl version group. */
  roster: ReadonlySet<string>;
}

const GAMES = { bd: 'brilliant-diamond', sp: 'shining-pearl' } as const;
const byString = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Builds the zone rows of the Grand Underground from the 18 Bulbapedia cave pages (ticket 177). A cave is a zone, a visible spawn and a rare spawn of a forme are one row,
 * and no rate or level ships. A row goes to the species' base forme. The pages do not say which sea a Shellos or Gastrodon is from, and the seas are appearances of one forme.
 * `bdsp:zones-rows`: every cave page has rows and none has a form. `bdsp:zones-roster`: every number is a species whose base forme is on the roster.
 * `bdsp:zones-pkhex`: each game's species are the species of PKHeX's underground file, both ways. Which cave a species is in rests on Bulbapedia alone.
 */
export function buildUndergroundZones({ bulbapedia, wild, species, roster }: UndergroundZoneInput): WildZoneResult {
  const findings: Finding[] = [];
  const error = (check: string, message: string) => findings.push({ severity: 'error', check, message });
  const speciesByNum = new Map(Object.values(species).map(s => [s.num, s] as const));
  const zones: Record<string, WildZone[]> = {};
  const counts: Record<string, number> = {};
  const listed = { bd: new Set<number>(), sp: new Set<number>() };

  for (const title of BDSP_CAVE_TITLES) {
    const id = bdspPageId(title);
    const zone = id.slice('bdsp-'.length);
    const rows = (bulbapedia.extracts[id] as { rows: BdspRow[] } | undefined)?.rows ?? [];
    if (rows.length === 0) error('bdsp:zones-rows', `${id} has no rows`);
    for (const game of ['bd', 'sp'] as const) {
      const nums = new Set<number>();
      for (const row of rows) {
        if (row.versions !== 'both' && row.versions !== game) continue;
        if (row.form !== '') error('bdsp:zones-rows', `${id} has a form row for ${row.dex}`);
        nums.add(row.dex);
      }
      for (const num of nums) {
        listed[game].add(num);
        const forme = speciesByNum.get(num)?.formes[0];
        if (forme === undefined || !roster.has(forme)) { error('bdsp:zones-roster', `${id}: #${num} has no base forme on the version group roster`); continue; }
        (zones[forme] ??= []).push({ version: GAMES[game], forme, kind: 'grand-underground', zone });
        counts[GAMES[game]] = (counts[GAMES[game]] ?? 0) + 1;
      }
    }
  }
  for (const game of ['bd', 'sp'] as const) {
    const held = new Set(wild.underground[game]);
    const pageOnly = [...listed[game]].filter(n => !held.has(n)).sort((a, b) => a - b);
    const fileOnly = [...held].filter(n => !listed[game].has(n)).sort((a, b) => a - b);
    if (pageOnly.length > 0) error('bdsp:zones-pkhex', `${GAMES[game]}: the cave pages name #${pageOnly.join(', #')}, which PKHeX's underground file lacks`);
    if (fileOnly.length > 0) error('bdsp:zones-pkhex', `${GAMES[game]}: PKHeX's underground file names #${fileOnly.join(', #')}, which no cave page lists`);
  }

  const order = Object.values(GAMES) as readonly string[];
  for (const rows of Object.values(zones)) rows.sort((a, b) => order.indexOf(a.version) - order.indexOf(b.version) || byString(a.zone, b.zone));
  const sorted = Object.fromEntries(Object.keys(zones).sort(byString).map(id => [id, zones[id]!]));
  const total = Object.values(sorted).reduce((n, rows) => n + rows.length, 0);
  findings.push({ severity: 'report', check: 'bdsp:zones', message: `${total} zone rows for ${Object.keys(sorted).length} formes: ${Object.entries(counts).map(([g, n]) => `${g} ${n}`).join(', ')}` });
  return { zones: sorted, counts, findings };
}
