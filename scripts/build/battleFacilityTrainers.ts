/**
 * Joins a facility's table of trainers to the pages that list each class's sets. The table gives a trainer's number, class, name and streaks; the class page gives their
 * sets under a heading that names them.
 */

import type { FacilitySet, FacilityTrainer } from '../../src/records';
import type { FacilityListRow, FacilityTable, FacilityTableRow } from '../history/bulbapediaFacilityLists';
import { joiner, setFromRow, type FacilityNames, type TrainerList } from './battleFacilitySets';

/** The rows of one class's page, with the class as its title names it. */
export interface ClassPage {
  class: string;
  rows: FacilityListRow[];
}

/** A table writes a class with its sex or clothes after it, and shortens some words. */
const classText = (cell: string) => cell.replace(/^PKMN /, 'Pokémon ').replace(/^Poké Fan/, 'Pokéfan');

/** A table's class cell without the sex, clothes or place its sprite adds. */
export const cellClass = (cell: string) => cell
  .replace(/(?:fe)?male.*$/, '')
  .replace(/ ?(?:Ice|(?:Blue|White) helmet|(?:Pink|Blue|Black|White) furisode)$/, '')
  .replace(/^PKMN /, 'Pokémon ');

const untitled = (page: ClassPage) => page.class.replace(/ \(.*\)$/, '');

/** The class pages that may list a table's class: those of the longest title the cell begins with, or every page when none does. */
function pagesFor(cell: string, pages: readonly ClassPage[]): ClassPage[] {
  const text = classText(cell);
  // A class with two lists, one a level, has two pages: `Triathlete (Lv 50)`.
  const bareTitle = (page: ClassPage) => classText(untitled(page));
  const found = pages.filter(page => text.startsWith(bareTitle(page)));
  const longest = Math.max(0, ...found.map(page => bareTitle(page).length));
  // A table may link a trainer to another class's page, as for Sword and Shield's Schoolgirls.
  if (found.length === 0) return pages.slice();
  return found.filter(page => bareTitle(page).length === longest);
}

/** The ranges of battle numbers ticked in a row, neighbouring ranges joined. A column is headed `1-7` or `50+`. */
export function streakRanges(columns: readonly string[], row: FacilityTableRow): { min: number; max?: number }[] {
  const ranges: { min: number; max?: number }[] = [];
  columns.forEach((column, i) => {
    const heading = /^(\d+)(?:-(\d+)|\+)$/.exec(column);
    if (!heading) return;
    const cell = row.cells[i] ?? '';
    if (cell === '') return;
    if (cell !== '✔' && cell !== '✓') throw new Error(`battle facilities: ${JSON.stringify(cell)} under ${column} is no tick`);
    const [min, max] = [Number(heading[1]), heading[2] === undefined ? undefined : Number(heading[2])];
    const last = ranges.at(-1);
    if (last && last.max === min - 1) {
      if (max === undefined) delete last.max;
      else last.max = max;
    } else ranges.push({ min, ...(max !== undefined && { max }) });
  });
  return ranges;
}

export interface TrainerColumns {
  /** The column that names the trainer. `Name` unless the page heads it with a game. */
  name?: string;
  /** Told of a trainer whose sets no page lists, who is then left out. Absent: every trainer must have them. */
  missing?(name: string): void;
  /** The ID of a class, told its label. */
  classOf(label: string): string;
  /** The page's natures are stored by the game and then not used. */
  unusedNature?: boolean;
  /** Which of a trainer's headings to read, where a page lists one for each level. */
  anchor?(anchor: string): string;
}

/**
 * Each trainer of a table with the keys of their sets. A trainer whose heading is not found and not excused, or a row of theirs that joins no set of the main list, throws.
 */
export function trainerLists(
  table: FacilityTable, pages: readonly ClassPage[], sets: readonly (readonly [string, FacilitySet])[], names: FacilityNames, { name: nameColumn = 'Name', anchor, missing, classOf, unusedNature }: TrainerColumns, where: string,
): TrainerList[] {
  const join = joiner(sets, { strict: true });
  const column = (label: string) => {
    const i = table.columns.indexOf(label);
    if (i < 0) throw new Error(`battle facilities: ${where} has no column ${label}`);
    return i;
  };
  const [numberAt, classAt, nameAt] = [column('#'), column('Trainer class'), column(nameColumn)];
  return table.rows.flatMap(row => {
    const name = row.cells[nameAt]!;
    const at = `${where} ${row.cells[numberAt]} ${name}`;
    const found = pagesFor(row.cells[classAt]!, pages);
    const linked = row.anchors[nameAt] ?? name;
    const wanted = anchor ? anchor(linked) : linked;
    const rows = found.flatMap(page => page.rows.filter(set => set.trainers?.includes(wanted)));
    if (rows.length === 0) {
      if (!missing) throw new Error(`battle facilities: ${at} has no sets under ${wanted}`);
      missing(name);
      return [];
    }
    const keys = rows.map(set => {
      const key = join(setFromRow(set, names, { where: at, unusedNature }));
      if (key === undefined) throw new Error(`battle facilities: ${at} has a set of ${set.dex} that joins no one set of the list`);
      return key;
    });
    const titles = new Set(found.map(untitled));
    const battles = streakRanges(table.columns, row);
    const trainer: FacilityTrainer = {
      ...(Number(row.cells[numberAt]) > 0 && { number: Number(row.cells[numberAt]) }),
      class: classOf(titles.size === 1 ? untitled(found[0]!) : cellClass(row.cells[classAt]!)),
      name,
      ...(battles.length > 0 && { battles }),
    };
    return { trainer, sets: [...new Set(keys)] };
  });
}
