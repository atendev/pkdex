import type { Finding } from '../pipeline/report';
import type { UndergroundLevel, Unlock } from '../schema/world';
import type { BdspRow } from './bdspExtract';
import type { Bulbapedia } from './bulbapedia';
import type { PkhexWildData } from './pkhexWildSource';
import type { WildZone, WildZoneResult } from './wildZones';

export interface UndergroundZoneInput {
  bulbapedia: Bulbapedia;
  /** PKHeX's wild files: the species each game's underground file names. */
  wild: PkhexWildData;
  /** Every species: its national number and its formes, the base forme first. */
  species: Readonly<Record<string, { num: number; formes: readonly string[] }>>;
  /** The forme roster of the Brilliant Diamond and Shining Pearl version group. */
  roster: ReadonlySet<string>;
}

const GAMES = { bd: 'brilliant-diamond', sp: 'shining-pearl' } as const;
/** The objective a cave page's list label names, `undefined` for the base list. */
function unlockOf(label: string): Unlock | undefined {
  const move = /(strength|defog|waterfall)/.exec(label)?.[1];
  if (move) return { move };
  if (label.includes('icicle')) return { badge: 'icicle' };
  return label.includes('nationalpok') || label.includes('national-pok') ? { nationalDex: true } : undefined;
}
const byString = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Builds the zone rows of the Grand Underground from the 18 Bulbapedia cave pages (ticket 177). A cave is a zone, a visible spawn of a forme is one row, with the objective
 * that adds it, and a rare spawn another, with its share of the cave's rare spawns. No rate or level ships here. A row goes to the species' base forme. The pages do not say which sea a Shellos or Gastrodon is from, and the seas are appearances of one forme.
 * `bdsp:zones-rows`: every cave page has rows and none has a form. `bdsp:zones-roster`: every number is a species whose base forme is on the roster.
 * `bdsp:zones-pkhex`: each game's species are the species of PKHeX's underground file, both ways. Which cave a species is in rests on Bulbapedia alone.
 */
export function buildUndergroundZones({ bulbapedia, wild, species, roster }: UndergroundZoneInput): WildZoneResult & { levels: UndergroundLevel[] } {
  const findings: Finding[] = [];
  const error = (check: string, message: string) => findings.push({ severity: 'error', check, message });
  const speciesByNum = new Map(Object.values(species).map(s => [s.num, s] as const));
  const zones: Record<string, WildZone[]> = {};
  const counts: Record<string, number> = {};
  const listed = { bd: new Set<number>(), sp: new Set<number>() };

  for (const { id, zone, rows } of bulbapedia.bdspCaves()) {
    if (rows.length === 0) error('bdsp:zones-rows', `${id} has no rows`);
    for (const game of ['bd', 'sp'] as const) {
      // One visible row and one rare row for a species: the first visible row is the earliest, as the base list leads the page.
      const visible = new Map<number, BdspRow>();
      const rare = new Map<number, number | undefined>();
      for (const row of rows) {
        if (row.versions !== 'both' && row.versions !== game) continue;
        if (row.form !== '') error('bdsp:zones-rows', `${id} has a form row for ${row.dex}`);
        if (/rare/i.test(row.section)) rare.set(row.dex, row.rates[0] ?? (Number(/^([\d.]+)%$/.exec(row.other)?.[1]) || undefined));
        else if (!visible.has(row.dex)) visible.set(row.dex, row);
      }
      for (const num of new Set([...visible.keys(), ...rare.keys()])) {
        listed[game].add(num);
        const forme = speciesByNum.get(num)?.formes[0];
        if (forme === undefined || !roster.has(forme)) { error('bdsp:zones-roster', `${id}: #${num} has no base forme on the version group roster`); continue; }
        const row = visible.get(num);
        const unlock = row?.div === undefined || row.div.startsWith('base') ? undefined : unlockOf(row.div) ?? void error('bdsp:zones-rows', `${id} has the list ${row.div}, which is no known objective`);
        const base = { version: GAMES[game], forme, kind: 'grand-underground' as const, zone };
        const share = rare.get(num);
        const added = [...(row ? [{ ...base, ...(unlock ? { unlock } : {}) }] : []), ...(rare.has(num) ? [{ ...base, rare: true as const, ...(share !== undefined ? { rareShare: share } : {}) }] : [])];
        (zones[forme] ??= []).push(...added);
        counts[GAMES[game]] = (counts[GAMES[game]] ?? 0) + added.length;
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

  const tables = bulbapedia.bdspCaves().map(c => JSON.stringify(c.levels));
  if (new Set(tables).size !== 1 || tables[0] === '[]') error('bdsp:zones-levels', 'the cave pages do not all give the one level table');
  const levels: UndergroundLevel[] = (bulbapedia.bdspCaves()[0]?.levels ?? []).map(([badges, minLevel, maxLevel]) => (badges === 0 ? { eliteFourDefeated: true, minLevel, maxLevel } : { badges, minLevel, maxLevel }));

  const order = Object.values(GAMES) as readonly string[];
  for (const rows of Object.values(zones)) rows.sort((a, b) => order.indexOf(a.version) - order.indexOf(b.version) || byString(a.zone, b.zone));
  const sorted = Object.fromEntries(Object.keys(zones).sort(byString).map(id => [id, zones[id]!]));
  const total = Object.values(sorted).reduce((n, rows) => n + rows.length, 0);
  findings.push({ severity: 'report', check: 'bdsp:zones', message: `${total} zone rows for ${Object.keys(sorted).length} formes: ${Object.entries(counts).map(([g, n]) => `${g} ${n}`).join(', ')}` });
  return { zones: sorted, counts, levels, findings };
}
