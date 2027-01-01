/** The edition of a trainer battle that is not in the cartridge: an e-Reader card's, or one of a World Tournament download. */

import type { TrainerBattle, TrainerTeam } from '../../src/records';
import type { UnnumberedBattle } from './trainers';

export type Edition = NonNullable<TrainerBattle['edition']>;

/** `every` is both editions. `gap` is a release that neither edition names, so the record says nothing and docs/limitations.md does. */
type Release = Edition | 'every' | 'gap';

/** `tables/trainer-editions.json`. A page with lists of several releases names them by heading, and the innermost one counts. */
export interface EditionTable {
  pages: Readonly<Record<string, Release | Readonly<Record<string, Release>>>>;
  tournaments: Readonly<Record<string, Release>>;
}

const editionOf = (release: Release): Edition | undefined => (release === 'every' || release === 'gap' ? undefined : release);

/** Whether every trainer of a page is fought only after the page's e-Reader card is scanned. */
export const isCardPage = (page: string): boolean => page.endsWith('(Battle e)') || page === 'Card e Room';

const unlisted = (what: string) => new Error(`Trainers: tables/trainer-editions.json does not list ${what}`);

/** The edition the card or download of a page was released for. */
export function pageEdition(page: string, headings: readonly string[], { pages }: EditionTable): Edition | undefined {
  const entry = pages[page];
  if (entry === undefined) {
    if (isCardPage(page)) throw unlisted(page);
    return undefined;
  }
  if (typeof entry === 'string') return editionOf(entry);
  const heading = headings.findLast(h => entry[h]);
  if (!heading) throw unlisted(`${page}: ${headings.join(', ')}`);
  return editionOf(entry[heading]!);
}

/** The edition that has all of these tournaments. */
export function tournamentEdition(slugs: readonly string[], { tournaments }: EditionTable): Edition | undefined {
  const editions = new Set(slugs.map(slug => {
    const release = tournaments[slug];
    if (!release) throw unlisted(slug);
    return editionOf(release);
  }));
  if (editions.size > 1) throw new Error(`Trainers: one list for tournaments of different editions: ${slugs.join(', ')}`);
  return [...editions][0];
}

/** The edition stands on the battle where every team has the same one. */
export function withBattleEdition(battle: UnnumberedBattle): UnnumberedBattle {
  const teams = battle.trainers.flatMap(t => t.teams);
  const edition = teams[0]?.edition;
  if (!edition || teams.some(team => team.edition !== edition)) return battle;
  const { trainers, ...facts } = battle;
  return { ...facts, edition, trainers: trainers.map(t => ({ ...t, teams: t.teams.map(({ edition: _, ...team }): TrainerTeam => team) })) };
}
