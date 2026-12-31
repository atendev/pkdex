/** The pages of `tables/facility-pages.json`, each read as its set rows, its Pokémon blocks and its trainer tables. */

import facilityPages from '../../tables/facility-pages.json';
import type { BulbapediaPage } from './bulbapediaSource';
import { facilityApprentices, facilityBlocks, pyramidItemTables, type PyramidItemTables, facilityRows, facilityTables, type FacilityApprenticeRow, type FacilityListRow, type FacilityTable } from './bulbapediaFacilityLists';

export interface FacilityPage {
  /** The position of the page in `tables/facility-pages.json`: a title may be too long for an extract. */
  page: number;
  rows: FacilityListRow[];
  blocks: FacilityListRow[];
  tables: FacilityTable[];
  apprentices: FacilityApprenticeRow[];
  pyramidItems?: PyramidItemTables;
}

/** The Battle Pike page's `lop/facility` rows are not sets of its pools; only its blocks are. */
const BLOCKS_ONLY: ReadonlySet<string> = new Set(['Battle Pike']);

/** A species name can read as a sentence (Mr. Mime), and is only shown in errors. */
const keyed = (rows: FacilityListRow[]) => rows.map(row => ({ ...row, name: row.name.replace(/[^\p{L}\p{N}♀♂]/gu, '') }));

/** On a page of one class's trainers, a heading with no anchor still lists the trainers. */
const byTrainer = (row: FacilityListRow): FacilityListRow => row.trainers || row.under.length === 0 ? row : {
  ...row, under: row.under.slice(0, -1), trainers: row.under.at(-1)!.split(/,\s*(?:and\s+)?|\s+and\s+|\s*&\s*/),
};

export function extractFacilityPage(page: number, wikitext: string): FacilityPage {
  const title = facilityPages.titles[page]!;
  const rows = BLOCKS_ONLY.has(title) ? [] : keyed(facilityRows(wikitext, title));
  return {
    page,
    rows: /Trainers.*\//.test(title) ? rows.map(byTrainer) : rows,
    blocks: keyed(facilityBlocks(wikitext, title)),
    tables: facilityTables(wikitext),
    apprentices: facilityApprentices(wikitext),
    ...(title === 'Battle Pyramid' && { pyramidItems: pyramidItemTables(wikitext, title) }),
  };
}

const PAGES_PER_ENTRY = 100;
export const FACILITY_PAGE_IDS: readonly string[] = Array.from({ length: Math.ceil(facilityPages.titles.length / PAGES_PER_ENTRY) }, (_, i) => `facilities-${i + 1}`);

export const FACILITY_PAGES: Readonly<Record<string, BulbapediaPage>> = Object.fromEntries(FACILITY_PAGE_IDS.map((id, i) => [id, {
  title: `Battle facility pages ${i + 1}`,
  titles: facilityPages.titles.slice(i * PAGES_PER_ENTRY, (i + 1) * PAGES_PER_ENTRY),
  version: 4,
  extract: () => [],
  extractMembers: (pages: readonly { wikitext: string }[]) => pages.map((page, j) => extractFacilityPage(i * PAGES_PER_ENTRY + j, page.wikitext)),
}]));
