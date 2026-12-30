import { extractBerryPage, extractCurryTable, extractFarm, type BerryPage } from './bulbapediaBerries';
import { extractSpectacularCombos, extractSpectacularMove, extractSuperContestShow, type SpectacularMove } from './bulbapediaContests';
import type { BulbapediaPage, BulbapediaRevision } from './bulbapediaSource';
import { squash } from './serebiiSource';

/** The Berries of Generations III to VIII that have growth or taste values. */
export const BERRY_NAMES = (
  'Cheri Chesto Pecha Rawst Aspear Leppa Oran Persim Lum Sitrus Figy Wiki Mago Aguav Iapapa Razz Bluk Nanab Wepear Pinap Pomeg Kelpsy Qualot Hondew Grepa Tamato Cornn Magost Rabuta Nomel Spelon Pamtre '
  + 'Watmel Durin Belue Occa Passho Wacan Rindo Yache Chople Kebia Shuca Coba Payapa Tanga Charti Kasib Haban Colbur Babiri Chilan Liechi Ganlon Salac Petaya Apicot Lansat Starf Enigma Micle Custap Jaboca Rowap Roseli Kee Maranga'
).split(' ');

/** The twelve e-Reader Berries of Ruby and Sapphire. Chilan's shares its name with a later Berry. */
export const E_READER_BERRIES: Readonly<Record<string, string>> = Object.fromEntries(
  'Pumkin Drash Eggant Strib Chilan Nutpea Ginema Kuo Yago Touga Niniku Topo'.split(' ').map(name => [name, name === 'Chilan' ? 'Chilan Berry (Generation III)' : `${name} Berry`]),
);

/** The Berries that have a Hyperspace form in Mega Dimension. */
export const HYPER_BERRY_NAMES = (
  'Cheri Chesto Pecha Rawst Aspear Persim Lum Sitrus Pomeg Kelpsy Qualot Hondew Grepa Tamato Occa Passho Wacan Rindo Yache Chople Kebia Shuca Coba Payapa Tanga Charti Kasib Haban Colbur Babiri Chilan Roseli Oran'
).split(' ');

export const BERRY_PAGES_ID = 'berry-pages';
export const SPECTACULAR_MOVES_ID = 'spectacular-moves';

export type BerryPageExtract = BerryPage & { title: string };
export type SpectacularMoveExtract = Omit<SpectacularMove, 'move'> & { key: string };

type Revisions = readonly (BulbapediaRevision & { title: string })[];

const berryTitles = [...BERRY_NAMES.map(n => `${n} Berry`), ...Object.values(E_READER_BERRIES), ...HYPER_BERRY_NAMES.map(n => `Hyper ${n} Berry`)];
export const BERRY_AND_CONTEST_PAGES: Readonly<Record<string, BulbapediaPage>> = {
  [BERRY_PAGES_ID]: {
    title: 'Berry pages',
    version: 1,
    titles: berryTitles,
    extract: () => [],
    extractMembers: (pages: Revisions): BerryPageExtract[] => pages.map(p => ({ title: p.title, ...extractBerryPage(p.wikitext, p.title) })),
  },
  'berry-curry': { title: 'Berry', version: 1, extract: (wikitext, where) => extractCurryTable(wikitext, where) },
  'arceus-farm': { title: 'Jubilife Village', version: 1, extract: (wikitext, where) => extractFarm(wikitext, where) },
  'super-contest-show': { title: 'Super Contest Show', version: 1, extract: (wikitext, where) => extractSuperContestShow(wikitext, where) },
  'spectacular-combos': { title: 'Contest combination', version: 1, extract: (wikitext, where) => extractSpectacularCombos(wikitext, where) },
  [SPECTACULAR_MOVES_ID]: {
    title: 'List of moves',
    version: 1,
    gameText: true,
    extract: () => [],
    members: (wikitext, where) => spectacularMoveTitles(wikitext, where),
    extractMembers: (pages: Revisions): SpectacularMoveExtract[] => pages.flatMap(p => {
      const read = extractSpectacularMove(p.wikitext, p.title);
      if (!read) return [];
      const { move: _, ...values } = read;
      return [{ key: squash(p.title.replace(/ \(move\)$/, '')), ...values }];
    }),
  },
};

/** The page of every move up to Hyperspace Fury, the last one Omega Ruby and Alpha Sapphire have, from the numbered list. */
export function spectacularMoveTitles(wikitext: string, where: string, last = 621): string[] {
  // Later tables on the page number other things, so only the list itself is read.
  const list = /==List of moves==[\s\S]*?\n\|\}/.exec(wikitext)?.[0] ?? '';
  const titles = [...list.matchAll(/^\| *(\d+) *\|\| *\{\{m\|([^}|]+)\}\}/gm)].filter(m => Number(m[1]) <= last).map(m => `${m[2]} (move)`);
  if (titles.length !== last) throw new Error(`Bulbapedia ${where}: ${titles.length} moves listed up to number ${last}`);
  return titles;
}
