/** Reads the games and tooltip notes of Bulbapedia's trainer tables. A note no rule or table row covers is unknown, and the build fails on it. */

import type { TrainerBattleType, TrainerCondition, TrainerTeamCondition } from '../../src/records';

/**
 * `tables/trainer-conditions.json`: the condition each story point's note states, the notes that state nothing the record holds, and the notes whose condition no key
 * can express, whose value is dropped and listed.
 */
export interface NoteTable {
  notes: Readonly<Record<string, TrainerTeamCondition>>;
  ignored: readonly string[];
  unstated: readonly string[];
  /** The headings that name a later fight or a changed team of one battle, in words the rules for notes do not read. */
  headings: Readonly<Record<string, TrainerTeamCondition>>;
  /** Per page, the condition its own headings state, such as a facility's mode. */
  pages?: Readonly<Record<string, Readonly<Record<string, TrainerTeamCondition>>>>;
  /** A heading or page to the World Tournament tournaments its lists are used in, in the order of the levels of a list given at two. */
  tournaments?: Readonly<Record<string, readonly string[]>>;
}

type Difficulty = NonNullable<TrainerTeamCondition['difficulty']>;

export type NoteReading =
  | { kind: 'when'; when: TrainerTeamCondition[] }
  /** The value the note sits on, per difficulty. */
  | { kind: 'values'; values: Partial<Record<Difficulty, number>> }
  | { kind: 'condition'; condition: TrainerCondition }
  | { kind: 'battleType'; battleType: TrainerBattleType }
  | { kind: 'games'; games: string[] }
  | { kind: 'base' | 'unused' | 'unstated' | 'ignored' };

const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'];

/** Notes that say nothing the record holds: how to reach a trainer, who can join, and the letters that mark a version. */
const IGNORED = [
  /^Requires /,
  /^Potential (Multi|Double)( or (Multi|Double))? Battle with/,
  /^(Multi|Double) Battle with /,
  /^[A-Z]{1,4}$/,
  /^(Ru|Sa|RuSa)$/,
  // Japanese names, and the marks on a stat.
  /[\u3040-\u30ff]/,
  /^Stat#/,
  // Two people pay their prizes together.
  /^Prize money (for both|of [\d,]+ is awarded)/,
  // The value shown is the usual prize.
  /when Gold Writ/,
];

function rematches(note: string): TrainerTeamCondition[] | undefined {
  const match = /^([a-z, ]+?) rematch( onwards?)?$/i.exec(note);
  if (!match) return undefined;
  const numbers = match[1]!.toLowerCase().split(/, and |, | and /).map(word => ORDINALS.indexOf(word) + 1);
  if (numbers.includes(0)) return undefined;
  return numbers.map((rematch, i) => (match[2] && i === numbers.length - 1 ? { rematch, onwards: true } : { rematch }));
}

/** A long note is cut at 40 characters, so the last words may be missing. */
function difficultyValues(note: string): Partial<Record<Difficulty, number>> | undefined {
  const number = (text: string) => Number(text.replaceAll(',', ''));
  const challenge = /^([\d,]+) in Challenge Mode$/i.exec(note);
  if (challenge) return { challenge: number(challenge[1]!) };
  const match = /^([\d,]+)\+? in (Easy|Normal) Mode(?: as \w+)?[,;.] ?([\d,]+)\+? in C[a-z ]*(?:\(.*)?$/i.exec(note);
  if (!match) return undefined;
  return { [match[2]!.toLowerCase()]: number(match[1]!), challenge: number(match[3]!) };
}

/** A battle fought again, by its number: the first is the team that holds without a condition. */
function repeated(note: string): NoteReading | undefined {
  if (/^(First|Initial) battle$/i.test(note)) return { kind: 'base' };
  if (/^(Subsequent battles|Rematch)$/.test(note)) return { kind: 'when', when: [{ rematch: 1, onwards: true }] };
  const nth = /^(Second|Third|Fourth|Fifth) battle$/.exec(note)?.[1];
  if (nth) return { kind: 'when', when: [{ rematch: ORDINALS.indexOf(nth.toLowerCase()) }] };
  const reward = /^Reward match (\d+)$/.exec(note)?.[1];
  return reward ? { kind: 'when', when: [{ round: Number(reward) }] } : undefined;
}

export function readNote(note: string, table: NoteTable): NoteReading | undefined {
  const listed = table.notes[note];
  if (listed) return { kind: 'when', when: [listed] };
  if (table.unstated.includes(note)) return { kind: 'unstated' };
  if (table.ignored.includes(note)) return { kind: 'ignored' };
  if (note === 'Unused') return { kind: 'unused' };
  // `markedGames` reads the mark of a version.
  if (note in CODES) return { kind: 'ignored' };
  const games = titles(note);
  if (games?.length) return { kind: 'games', games };
  const again = repeated(note);
  if (again) return again;
  const when = rematches(note);
  if (when) return { kind: 'when', when };
  const difficulty = /^(Easy|Normal|Challenge) Mode$/.exec(note)?.[1];
  if (difficulty) return { kind: 'when', when: [{ difficulty: difficulty.toLowerCase() as Difficulty }] };
  const values = difficultyValues(note);
  if (values) return { kind: 'values', values };
  const time = /^(Morning|Day|Evening|Night) only$/.exec(note)?.[1];
  if (time) return { kind: 'condition', condition: { time: time.toLowerCase() as NonNullable<TrainerCondition['time']> } };
  const battle = /^(Single|Double|Triple|Rotation|Sky|Inverse) Battle$/.exec(note)?.[1];
  if (battle) return { kind: 'battleType', battleType: battle.toLowerCase() as TrainerBattleType };
  return IGNORED.some(rule => rule.test(note)) ? { kind: 'ignored' } : undefined;
}

/**
 * The condition the headings over a team block or a table state, such as `Rematch (after Stark Mountain)`. A heading no rule reads states none. A numbered battle, such
 * as `Second battle`, may be the next fight of a story, so it states none either.
 */
export function readHeadings(headings: readonly string[], table: NoteTable): TrainerTeamCondition {
  const parts = headings.flatMap(heading => {
    const [, outer, inner] = /^(.+?) \((.+?)\)?$/.exec(heading) ?? [];
    return outer ? [outer, inner!] : [heading];
  });
  return Object.assign({}, ...parts.map(part => {
    const listed = table.headings[part] ?? table.notes[part] ?? table.notes[part[0]!.toUpperCase() + part.slice(1)];
    if (listed) return listed;
    if (/^Rematch(es)?$/i.test(part)) return { rematch: 1, onwards: true };
    const reading = / (battles?|match \d+)$/i.test(part) ? undefined : readNote(part, table);
    return reading?.kind === 'when' && reading.when.length === 1 ? reading.when[0] : {};
  })) as TrainerTeamCondition;
}

/** Whether the headings say that the people of a block fight beside the player. */
export const statesPartner = (headings: readonly string[]): boolean =>
  headings.some(heading => /\bpartners?( \(.*)?$|^Partner Trainer$|^Ally Trainers$/i.test(heading) && !/ and /.test(heading));

const GENERATIONS: readonly (readonly string[])[] = [
  ['red', 'blue', 'yellow'],
  ['gold', 'silver', 'crystal'],
  ['ruby', 'sapphire', 'emerald', 'firered', 'leafgreen', 'colosseum', 'xd'],
  ['diamond', 'pearl', 'platinum', 'heartgold', 'soulsilver'],
  ['black', 'white', 'black-2', 'white-2'],
  ['x', 'y', 'omega-ruby', 'alpha-sapphire'],
  ['sun', 'moon', 'ultra-sun', 'ultra-moon', 'lets-go-pikachu', 'lets-go-eevee'],
  ['sword', 'shield', 'brilliant-diamond', 'shining-pearl', 'legends-arceus'],
  ['scarlet', 'violet', 'legends-za'],
];

/** The codes of the `game` parameter. An empty list is a title pkdex holds no trainers for. */
const CODES: Readonly<Record<string, readonly string[]>> = {
  RGB: ['red', 'blue'], Yellow: ['yellow'], Y: ['yellow'], RGBY: ['red', 'blue', 'yellow'],
  GS: ['gold', 'silver'], C: ['crystal'], GSC: ['gold', 'silver', 'crystal'],
  RS: ['ruby', 'sapphire'], RuSa: ['ruby', 'sapphire'], Ru: ['ruby'], Sa: ['sapphire'], E: ['emerald'], RSE: ['ruby', 'sapphire', 'emerald'],
  FRLG: ['firered', 'leafgreen'], Colo: ['colosseum'], colo: ['colosseum'], Colosseum: ['colosseum'], XD: ['xd'], xd: ['xd'],
  DP: ['diamond', 'pearl'], Pt: ['platinum'], DPPt: ['diamond', 'pearl', 'platinum'], HGSS: ['heartgold', 'soulsilver'],
  BW: ['black', 'white'], B2W2: ['black-2', 'white-2'], B2: ['black-2'], W2: ['white-2'],
  XY: ['x', 'y'], ORAS: ['omega-ruby', 'alpha-sapphire'], OR: ['omega-ruby'], AS: ['alpha-sapphire'],
  SM: ['sun', 'moon'], USUM: ['ultra-sun', 'ultra-moon'], US: ['ultra-sun'], UM: ['ultra-moon'], SMUSUM: ['sun', 'moon', 'ultra-sun', 'ultra-moon'],
  LGPE: ['lets-go-pikachu', 'lets-go-eevee'], PE: ['lets-go-pikachu', 'lets-go-eevee'], LGP: ['lets-go-pikachu'], LGE: ['lets-go-eevee'],
  SwSh: ['sword', 'shield'], Sw: ['sword'], Sh: ['shield'], BDSP: ['brilliant-diamond', 'shining-pearl'], LA: ['legends-arceus'],
  SV: ['scarlet', 'violet'], Sc: ['scarlet'], V: ['violet'], ZA: ['legends-za'],
  stad: [], stad2: [], Stadium: [], Stadium2: [], PBR: [], Champs: [],
};

/** The marks a cell writes shorter than a `game` code does. */
const SHORT_MARKS: Readonly<Record<string, readonly string[]>> = {
  RB: ['red', 'blue'], R: ['red', 'ruby'], B: ['blue'], G: ['gold'], S: ['silver', 'sapphire'], Y: ['yellow', 'y'], X: ['x'],
};

/** The games of `games` that a mark such as `{{sup/3|RS}}` names, or nothing for a note that is no such mark. */
export function markedGames(note: string, games: readonly string[]): string[] | undefined {
  const marked = SHORT_MARKS[note] ?? CODES[note];
  const named = marked && games.filter(game => marked.includes(game));
  return named?.length ? named : undefined;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];

const TITLES: Readonly<Record<string, readonly string[]>> = {
  red: ['red'], blue: ['blue'], yellow: ['yellow'], gold: ['gold'], silver: ['silver'], crystal: ['crystal'],
  ruby: ['ruby'], sapphire: ['sapphire'], emerald: ['emerald'], firered: ['firered'], leafgreen: ['leafgreen'],
  colosseum: ['colosseum'], 'xd: gale of darkness': ['xd'], diamond: ['diamond'], pearl: ['pearl'], platinum: ['platinum'],
  heartgold: ['heartgold'], soulsilver: ['soulsilver'], black: ['black'], white: ['white'], 'black 2': ['black-2'], 'white 2': ['white-2'],
  x: ['x'], y: ['y'], 'omega ruby': ['omega-ruby'], 'alpha sapphire': ['alpha-sapphire'], sun: ['sun'], moon: ['moon'],
  'ultra sun': ['ultra-sun'], 'ultra moon': ['ultra-moon'], "let's go, pikachu!": ['lets-go-pikachu'], "let's go, eevee!": ['lets-go-eevee'],
  sword: ['sword'], shield: ['shield'], 'brilliant diamond': ['brilliant-diamond'], 'shining pearl': ['shining-pearl'],
  'legends: arceus': ['legends-arceus'], scarlet: ['scarlet'], violet: ['violet'], 'legends: z-a': ['legends-za'],
  stadium: [], 'stadium 2': [], 'battle revolution': [],
};

/** A heading as the games it names, or nothing where any part of it is something else. A heading of 40 characters was cut, so its last name may be. */
function titles(heading: string): string[] | undefined {
  if (heading in CODES) return [...CODES[heading]!];
  const roman = /^Generation ([IVX]+)$/.exec(heading)?.[1];
  if (roman) return [...GENERATIONS[ROMAN.indexOf(roman)]!];
  // A heading of three titles is often written without commas.
  if (/^[A-Z][a-z]+( [A-Z][a-z]+)+$/.test(heading)) {
    const words = heading.toLowerCase().split(' ');
    if (words.every(word => word in TITLES)) return words.flatMap(word => TITLES[word]!);
  }
  const names = heading.toLowerCase().replace(/pokémon |versions?/g, '').replace(/let's go, /g, "let's go~ ").split(/,? and |, /).map(n => n.replace('~', ',').trim());
  const out = names.map((name, i) => {
    if (name in TITLES) return TITLES[name];
    if (heading.length < 39 || i !== names.length - 1) return undefined;
    const whole = Object.keys(TITLES).filter(t => t.startsWith(name));
    return whole.length === 1 ? TITLES[whole[0]!] : undefined;
  });
  return out.every(ids => ids !== undefined) ? out.flat() as string[] : undefined;
}

/** The games whose map has each region, which narrows a `game` code that is only a generation. */
const REGION_GAMES: Readonly<Record<string, readonly string[]>> = {
  kanto: ['red', 'blue', 'yellow', 'gold', 'silver', 'crystal', 'firered', 'leafgreen', 'heartgold', 'soulsilver', 'lets-go-pikachu', 'lets-go-eevee'],
  johto: ['gold', 'silver', 'crystal', 'heartgold', 'soulsilver'],
  hoenn: ['ruby', 'sapphire', 'emerald', 'omega-ruby', 'alpha-sapphire'],
  orre: ['colosseum', 'xd'],
  sinnoh: ['diamond', 'pearl', 'platinum', 'brilliant-diamond', 'shining-pearl'],
  unova: ['black', 'white', 'black-2', 'white-2'],
  kalos: ['x', 'y', 'legends-za'],
  alola: ['sun', 'moon', 'ultra-sun', 'ultra-moon'],
  galar: ['sword', 'shield'],
  hisui: ['legends-arceus'],
  paldea: ['scarlet', 'violet'],
};

/** A generation as a whole says nothing about where: the games of it that have the region, or every game where one region is in all of them. */
function narrowed(generation: readonly string[], region: string | undefined): string[] | undefined {
  if (region === undefined) return Object.values(REGION_GAMES).some(there => generation.every(id => there.includes(id))) ? [...generation] : undefined;
  const there = generation.filter(id => REGION_GAMES[region]?.includes(id));
  return there.length ? there : undefined;
}

/**
 * The games a block holds in: its `game` code, else the innermost heading that names games. A generation number is narrowed by the heading, else by the region of the
 * block's location, and gives nothing where neither does.
 */
export function readGames({ game, headings }: { game?: string; headings: readonly string[] }, region?: string): string[] | undefined {
  const named = headings.map(titles).findLast(ids => ids !== undefined);
  if (game === undefined) return named && (GENERATIONS.some(g => g.join() === named.join()) ? narrowed(named, region) : named);
  if (/^[1-9]$/.test(game)) {
    const generation = GENERATIONS[Number(game) - 1]!;
    const both = named?.filter(id => generation.includes(id));
    return both?.length && both.length < generation.length ? both : narrowed(generation, region);
  }
  if (game in CODES) return [...CODES[game]!];
  return titles(game);
}

const STARTERS = ['bulbasaur', 'charmander', 'squirtle', 'chikorita', 'cyndaquil', 'totodile', 'treecko', 'torchic', 'mudkip', 'turtwig', 'chimchar', 'piplup', 'snivy', 'tepig', 'oshawott',
  'chespin', 'fennekin', 'froakie', 'rowlet', 'litten', 'popplio', 'grookey', 'scorbunny', 'sobble', 'sprigatito', 'fuecoco', 'quaxly'];

/** A caption of a team block: the player's choice the team depends on, or the games it holds in. Nothing for a caption no rule reads. */
export function readCaption(caption: string): { when?: TrainerTeamCondition; games?: string[] } | undefined {
  const word = caption.toLowerCase();
  if (STARTERS.includes(word)) return { when: { starter: word as NonNullable<TrainerTeamCondition['starter']> } };
  if (['vaporeon', 'jolteon', 'flareon'].includes(word)) return { when: { rivalEevee: word as NonNullable<TrainerTeamCondition['rivalEevee']> } };
  if (word === 'dark' || word === 'water') return { when: { tower: word === 'dark' ? 'darkness' : 'waters' } };
  const games = caption in CODES ? CODES[caption] : titles(caption);
  return games?.length ? { games: [...games] } : undefined;
}
