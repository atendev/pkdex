import type { BulbapediaPage } from './bulbapediaSource';

/** The names the page uses for the games it lists, as the version group each one is. */
const GROUP_OF_GAME: Readonly<Record<string, string>> = { 'Legends: Arceus': 'legends-arceus', 'Legends: Z-A': 'legends-za' };

export interface StatusExtractRule {
  versionGroups: string[];
  residualDamage?: [number, number];
  specialDamageDealt?: number;
  damageTaken?: number;
  cooldownMultiplier?: number;
  mayFailToAct?: true;
  immuneTypes?: string[];
}

export interface StatusExtract {
  replaces: string;
  rules: StatusExtractRule[];
}

const fail = (where: string, why: string): never => { throw new Error(`Bulbapedia ${where}: ${why}`); };

/** The opening paragraph of one status's section, up to its move description box. */
function opening(wikitext: string, heading: string, where: string): string {
  const start = wikitext.indexOf(`\n=====${heading}=====\n`);
  if (start < 0) return fail(where, `no section "${heading}"`);
  const body = wikitext.slice(start + heading.length + 12);
  const end = body.indexOf('{{movedesc');
  if (end < 0) return fail(where, `section "${heading}" has no move description box`);
  return body.slice(0, end);
}

const num = (text: string, pattern: RegExp, where: string, what: string): number => {
  const m = pattern.exec(text);
  return m ? Number(m[1]) : fail(where, `no ${what}`);
};

const groupsOf = (text: string, where: string): string[] => {
  const names = [...text.matchAll(/exclusive to ((?:\{\{g\|[^}]+\}\}(?:,? and |, )?)+)/g)].flatMap(m => [...m[1]!.matchAll(/\{\{g\|([^}]+)\}\}/g)].map(g => g[1]!));
  if (names.length === 0) fail(where, 'no list of games');
  return names.map(n => GROUP_OF_GAME[n] ?? fail(where, `an unknown game "${n}"`));
};

const replaces = (text: string, where: string, expected: string): string => {
  const m = /replacing the (\w+) condition/.exec(text);
  if (m?.[1] !== expected) fail(where, `expected to replace ${expected}`);
  return expected;
};

/** Reads frostbite and drowsy from the Status condition page into numbers, version groups and type IDs. Anything the page no longer says stops the build. */
export function extractStatusConditions(wikitext: string, where: string): Record<string, StatusExtract> {
  const frost = opening(wikitext, 'Frostbite', where);
  if (groupsOf(frost, where).join() !== 'legends-arceus') fail(where, 'frostbite is no longer Legends: Arceus only');
  if (!/Ice\}\} Pokémon cannot get frostbite/.test(frost)) fail(where, 'no frostbite immunity');
  if (!/halves damage dealt by its \[\[special move\]\]s/.test(frost)) fail(where, 'no special move halving');
  const frostbite: StatusExtract = {
    replaces: replaces(frost, where, 'freeze'),
    rules: [{
      versionGroups: ['legends-arceus'],
      residualDamage: [1, num(frost, /damage equal to 1\/(\d+) of the target's maximum HP every turn/, where, 'frostbite damage')],
      specialDamageDealt: 0.5,
      immuneTypes: ['ice'],
    }],
  };

  const drowsy = opening(wikitext, 'Drowsy', where);
  if (groupsOf(drowsy, where).join() !== 'legends-arceus,legends-za') fail(where, 'drowsy is no longer Legends: Arceus and Legends: Z-A');
  const split = drowsy.indexOf('In Legends: Z-A,');
  const arceus = drowsy.slice(0, split);
  const za = drowsy.slice(split);
  if (split < 0 || !/In Legends: Arceus,/.test(arceus)) fail(where, 'drowsy is no longer split by game');
  if (!/unable to move/.test(arceus)) fail(where, 'no drowsy action failure');
  if (!/doubles the length of the Pokémon's attack \[\[cooldown\]\]s/.test(za)) fail(where, 'no Z-A cooldown doubling');
  return {
    frostbite,
    drowsy: {
      replaces: replaces(drowsy, where, 'sleep'),
      rules: [
        { versionGroups: ['legends-arceus'], damageTaken: num(arceus, /(\d+(?:\.\d+)?) times the damage/, where, 'drowsy damage taken'), mayFailToAct: true },
        { versionGroups: ['legends-za'], cooldownMultiplier: 2 },
      ],
    },
  };
}

/** The Status condition page: frostbite and drowsy, from Legends: Arceus and Legends: Z-A (ticket 122). */
export const STATUS_CONDITION_PAGE: BulbapediaPage = { title: 'Status condition', version: 1, extract: extractStatusConditions };
