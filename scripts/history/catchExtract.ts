import { toId } from '../ids/toId';
import type { BulbapediaPage } from './bulbapediaSource';

/**
 * The Bulbapedia wild tables of X, Y, Omega Ruby, Alpha Sapphire, Sun, Moon, Ultra Sun and Ultra Moon (`Template:Catch/entry6`, `entryoras`, `entry7`, `entryusum`). Only
 * numbers, the method cell and the label above a row are kept, and the label only as one of a few kinds.
 */
export const CATCH_GAMES = {
  entry6: ['x', 'y'],
  entryoras: ['omega-ruby', 'alpha-sapphire'],
  entry7: ['sun', 'moon'],
  entryusum: ['ultra-sun', 'ultra-moon'],
} as const;
export type CatchTemplate = keyof typeof CATCH_GAMES;

/** What the `catch/div` label above a row says about it. `part` is a table of one field or patch, told apart by `partKey`. */
export type CatchList = 'part' | 'bubbling-spot' | 'berry-pile' | 'other-encounter';

export interface CatchRow {
  template: CatchTemplate;
  /** The headings above the row, outermost first. */
  section: string[];
  /** The number cell without leading zeros, with its form suffix: "27A", "133". */
  dex: string;
  /** Which of the two games of the template have the row. */
  games: [boolean, boolean];
  /** The method cell. */
  method: string;
  minLevel: number;
  maxLevel: number;
  /** One rate, a day and a night rate, or morning, day and night, in percent. Empty when a cell is no number. */
  rates: number[];
  list?: CatchList;
  /** A count of the `catch/div` labels read before the row, so that two tables of one method are told apart. */
  partKey: number;
}

export interface CatchExtract { rows: CatchRow[] }

const ENTRY = /^\{\{\s*catch\/(entry6|entryoras|entry7|entryusum)\s*\|(.*)\}\}\s*$/i;
const DIV = /^\{\{\s*catch\/div\s*\|[^|]*\|(.*)\}\}\s*$/i;
const HEADING = /^(={2,6})\s*(.*?)\s*\1\s*$/;
const unlink = (text: string): string => text.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1');

/** Drops nested templates, keeping the second argument of those that only colour a name. */
function plain(text: string): string {
  let out = unlink(text);
  for (let before = ''; before !== out;) {
    before = out;
    out = out.replace(/\{\{\s*(?:color2?|pcolor|mcolor|tt)\s*\|([^{}]*)\}\}/gi, (_, args: string) => args.split('|').filter(a => a.length > 3)[0] ?? '').replace(/\{\{[^{}]*\}\}/g, '');
  }
  return out;
}

const listOf = (label: string): CatchList => {
  if (/DexNav|Island Scan|SOS|Special|Gift|Horde(?! Encounter)|Swarm|First partner|^Slot \d|allies/i.test(label)) return 'other-encounter';
  if (/bubbling spot/i.test(label)) return 'bubbling-spot';
  if (/Berries by Berry tree|Berry tree$/i.test(label)) return 'berry-pile';
  return 'part';
};

export function extractCatch(wikitext: string): CatchExtract {
  const rows: CatchRow[] = [];
  const stack: { level: number; text: string }[] = [];
  let list: CatchList | undefined;
  let partKey = 0;
  for (const raw of wikitext.split('\n')) {
    const line = raw.trim();
    const heading = HEADING.exec(line);
    if (heading) {
      const level = heading[1]!.length;
      while (stack.length > 0 && stack[stack.length - 1]!.level >= level) stack.pop();
      stack.push({ level, text: plain(heading[2]!).replace(/'{2,}/g, '').trim().slice(0, 40) });
      list = undefined;
      partKey++;
      continue;
    }
    const div = DIV.exec(line);
    if (div) { list = listOf(plain(div[1]!).replace(/<[^>]*>/g, ' ').trim()); partKey++; continue; }
    const entry = ENTRY.exec(line);
    if (!entry) continue;
    const args = plain(entry[2]!).split('|').map(a => a.trim());
    const named = new Map(args.filter(a => /^[a-z0-9]+\s*=/i.test(a)).map(a => [a.slice(0, a.indexOf('=')).trim().toLowerCase(), a.slice(a.indexOf('=') + 1).trim()] as const));
    const [dex, , first, second, method, levels, ...timed] = args.filter(a => !/^[a-z0-9]+\s*=/i.test(a));
    const number = /^0*([1-9]\d*[A-Z]*)$/.exec(dex ?? '')?.[1];
    const numbers = [...(levels ?? '').matchAll(/\d+/g)].map(m => Number(m[0])).filter(n => n >= 1 && n <= 100);
    if (number === undefined || !method || numbers.length === 0) continue;
    const all = named.get('all');
    const cells = all !== undefined ? [all] : timed;
    // A dash is a time of day with no encounter.
    const parsed = cells.map(c => (/^[-–—]$/.test(c) ? 0 : Number(/^(\d{1,3}(?:\.5)?)%$/.exec(c)?.[1] ?? Number.NaN)));
    rows.push({
      template: entry[1]!.toLowerCase() as CatchTemplate,
      section: stack.map(h => h.text),
      dex: number,
      games: [first === 'yes', second === 'yes'],
      method: method.slice(0, 40),
      minLevel: Math.min(...numbers),
      maxLevel: Math.max(...numbers),
      rates: parsed.every(n => !Number.isNaN(n)) && parsed.length <= 3 ? parsed : [],
      ...(list === undefined ? {} : { list }),
      partKey,
    });
  }
  return { rows };
}

/** The pages that use one of the four templates, read from `list=embeddedin`. */
export const CATCH_TITLES: readonly string[] = [
  'Aether House', 'Aether Paradise', 'Akala Outskirts', 'Alola Route 1', 'Alola Route 10', 'Alola Route 11', 'Alola Route 12', 'Alola Route 13', 'Alola Route 14',
  'Alola Route 15', 'Alola Route 16', 'Alola Route 17', 'Alola Route 2', 'Alola Route 3', 'Alola Route 4', 'Alola Route 5', 'Alola Route 6', 'Alola Route 7',
  'Alola Route 8', 'Alola Route 9', 'Ambrette Town', 'Ancient Poni Path', 'Aquacorde Town', 'Azure Bay', 'Battle Resort', 'Berry fields (Kalos)', 'Blush Mountain',
  'Brooklet Hill', 'Café Soleil', 'Camphrier Town', 'Cave of Origin', 'Connecting Cave', 'Contest Hall', 'Coumarine City', 'Couriway Town', 'Cyllage City',
  'Devon Corporation', 'Dewford Town', "Diglett's Tunnel", 'Dividing Peak Tunnel', 'Ever Grande City', 'Exeggutor Island', 'Fallarbor Town', 'Fiery Path', 'Fortree City',
  'Friend Safari', 'Frost Cavern', 'Geosenge Town', 'Glittering Cave', 'Granite Cave', 'Haina Desert', 'Hano Beach', "Hau'oli Cemetery", "Hau'oli City", 'Heahea Beach',
  'Heahea City', 'Hoenn Route 101', 'Hoenn Route 102', 'Hoenn Route 103', 'Hoenn Route 104', 'Hoenn Route 105', 'Hoenn Route 106', 'Hoenn Route 107', 'Hoenn Route 108',
  'Hoenn Route 109', 'Hoenn Route 110', 'Hoenn Route 111', 'Hoenn Route 112', 'Hoenn Route 113', 'Hoenn Route 114', 'Hoenn Route 115', 'Hoenn Route 116',
  'Hoenn Route 117', 'Hoenn Route 118', 'Hoenn Route 119', 'Hoenn Route 120', 'Hoenn Route 121', 'Hoenn Route 122', 'Hoenn Route 123', 'Hoenn Route 124',
  'Hoenn Route 125', 'Hoenn Route 126', 'Hoenn Route 127', 'Hoenn Route 128', 'Hoenn Route 129', 'Hoenn Route 130', 'Hoenn Route 131', 'Hoenn Route 132',
  'Hoenn Route 133', 'Hoenn Route 134', 'Hoenn Safari Zone', 'Horde Encounter', 'Iki Town', 'Jagged Pass', "Kala'e Bay", 'Kalos Route 10', 'Kalos Route 11',
  'Kalos Route 12', 'Kalos Route 13', 'Kalos Route 14', 'Kalos Route 15', 'Kalos Route 16', 'Kalos Route 17', 'Kalos Route 18', 'Kalos Route 19', 'Kalos Route 2',
  'Kalos Route 20', 'Kalos Route 21', 'Kalos Route 22', 'Kalos Route 3', 'Kalos Route 4', 'Kalos Route 5', 'Kalos Route 6', 'Kalos Route 7', 'Kalos Route 8',
  'Kalos Route 9', 'Konikoni City', 'Lake of the Moone', 'Lake of the Sunne', 'Lavaridge Town', 'Laverre City', 'Lilycove City', 'Lost Hotel', 'Lush Jungle', 'Malie City',
  'Malie Garden', 'Megalo Tower', 'Melemele Meadow', 'Melemele Sea', 'Memorial Hill', 'Meteor Falls', 'Mirage Cave (north of Fallarbor Town)',
  'Mirage Cave (north of Fortree City)', 'Mirage Cave (north of Route 124)', 'Mirage Cave (north of Route 132)', 'Mirage Cave (south of Route 107)',
  'Mirage Cave (south of Route 131)', 'Mirage Cave (southeast of Route 129)', 'Mirage Cave (west of Route 115)', 'Mirage Forest (east of Mossdeep City)',
  'Mirage Forest (north of Lilycove City)', 'Mirage Forest (north of Route 111)', 'Mirage Forest (north of Route 124)', 'Mirage Forest (south of Route 109)',
  'Mirage Forest (south of Route 132)', 'Mirage Forest (west of Route 105)', 'Mirage Forest (west of Route 114)', 'Mirage Island (north of Route 113)',
  'Mirage Island (north of Route 124)', 'Mirage Island (north of Route 125)', 'Mirage Island (south of Pacifidlog Town)', 'Mirage Island (south of Route 132)',
  'Mirage Island (south of Route 134)', 'Mirage Island (west of Dewford Town)', 'Mirage Island (west of Route 104)', 'Mirage Mountain (east of Route 125)',
  'Mirage Mountain (north of Lilycove City)', 'Mirage Mountain (north of Route 125)', 'Mirage Mountain (northeast of Route 125)', 'Mirage Mountain (south of Route 129)',
  'Mirage Mountain (south of Route 131)', 'Mirage Mountain (southeast of Route 129)', 'Mirage Mountain (west of Route 104)', 'Mossdeep City', 'Mount Hokulani',
  'Mount Lanakila', 'Mt. Pyre', 'New Mauville', 'Pacifidlog Town', 'Paniola Ranch', 'Paniola Town', 'Parfum Palace', 'Petalburg City', 'Petalburg Woods', 'Pikachu Valley',
  'Pokémon Research Lab (Kalos)', 'Pokémon Village', 'Pokémon X and Y demo', 'Poni Breaker Coast', 'Poni Coast', 'Poni Gauntlet', 'Poni Grove', 'Poni Meadow',
  'Poni Plains', 'Poni Wilds', 'Reflection Cave', 'Resolution Cave', 'Royal Avenue', 'Rustboro City', 'Rusturf Tunnel', 'Sandy Cave', 'Santalune City', 'Santalune Forest',
  'Scorched Slab', 'Sea Mauville', 'Seafloor Cavern', 'Seafolk Village', 'Sealed Chamber', 'Seaward Cave', 'Shalour City', 'Shoal Cave', 'Sky Pillar', 'Slateport City',
  'Snowbelle City', 'Soaring in the sky', 'Sootopolis City', 'South Boulevard', 'Southern Island', 'Tapu Village', 'Team Aqua Hideout', 'Team Magma Hideout',
  'Ten Carat Hill', 'Terminus Cave', 'Thrifty Megamart (Abandoned Site)', 'Tower of Mastery', "Trainers' School (Alola)", "Ula'ula Beach", "Ula'ula Meadow",
  'Ultra Megalopolis', 'Ultra Space Wilds', 'Underwater', 'Vaniville Town', 'Vast Poni Canyon', 'Verdant Cavern', 'Verdanturf Town', 'Victory Road (Hoenn)',
  'Victory Road (Kalos)', 'Weather Institute', 'Wela Volcano Park',
];

export const catchPageId = (title: string): string => `catch-${toId(title)}`;

export const CATCH_PAGES: Readonly<Record<string, BulbapediaPage>> = Object.fromEntries(
  CATCH_TITLES.map(title => [catchPageId(title), { title, version: 1, extract: extractCatch }] as const),
);
