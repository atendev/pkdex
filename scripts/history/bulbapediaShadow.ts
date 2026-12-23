import { isDeepStrictEqual } from 'node:util';
import { toId } from '../ids/toId.ts';
import type { HpCut, MoveId } from '../../src/records.ts';
import type { BulbapediaPage } from './bulbapediaSource';

/** What the build reads from one `movelist/shadow` row of Bulbapedia's Shadow move page: numbers and join keys, never the row's sentence. */
export interface ShadowRow {
  game: 'colosseum' | 'xd';
  power: number | null;
  accuracy: number;
  /** A drop of the target's stat, in stages. */
  statChanges?: { stat: string; stages: number }[];
  /** The status or volatile condition the sentence names. The sentence gives no chance, so none is read. */
  ailments?: ({ status: string } | { volatile: string })[];
  /** True where the sentence says the move hurts the user, which gives no fraction. */
  recoil?: true;
  /** The HP cuts the sentence names. A sentence that says "by half" names no base, so the rule reads the current HP (see `readSentence`). */
  hpCut?: HpCut[];
  /** The weather the sentence names and the number of turns it lasts. */
  weather?: { id: string; turns: number };
  /** True where the sentence says the move removes Reflect and similar moves. Which moves is read from PokeAPI's effect text. */
  removesScreens?: true;
}

export type ShadowExtract = Record<string, ShadowRow>;

const STATS: Readonly<Record<string, string>> = { attack: 'atk', defense: 'def', 'special attack': 'spa', 'special defense': 'spd', speed: 'spe', accuracy: 'acc', evasiveness: 'evasion' };
const STATUSES: Readonly<Record<string, string>> = { paralyze: 'par', freeze: 'frz', 'inflict a burn': 'brn' };

/**
 * The rules that turn a sentence into fields. The stat, ailment and recoil phrases are ones the 14 Shadow moves with a read effect number use, and
 * `checkBulbapediaShadow` holds the reading to the XD table for every one of them. The HP cut, weather and screen phrases belong to moves whose effect number the table
 * cannot read, so they are held to PokeAPI's effect text instead (`checkEffectText`). A sentence that matches no rule gives no field.
 *
 * "Cuts everyone's HP by half" names no base and no user. It reads as half of the current HP of every Pokémon in the battle, the user included, which is what Bulbapedia's
 * own Shadow Half page says (https://bulbapedia.bulbagarden.net/wiki/Shadow_Half_(move)): "50% of each Pokémon's current HP, rounded down, to all Pokémon in battle, including the user".
 */
export function readSentence(sentence: string): Pick<ShadowRow, 'statChanges' | 'ailments' | 'recoil' | 'hpCut' | 'weather' | 'removesScreens'> {
  const out: ReturnType<typeof readSentence> = {};
  const drop = /sharply cuts the foe's ([a-z ]+?)\b(?:\.|$)/i.exec(sentence);
  if (drop) {
    const stat = STATS[drop[1]!.toLowerCase()];
    if (!stat) throw new Error(`Bulbapedia shadow-moves: no stat for "${drop[1]}"`);
    out.statChanges = [{ stat, stages: -2 }];
  }
  const ailments: NonNullable<ShadowRow['ailments']> = [];
  const status = /may (paralyze|freeze|inflict a burn)/i.exec(sentence);
  if (status) ailments.push({ status: STATUSES[status[1]!.toLowerCase()]! });
  if (/confuse condition/i.test(sentence)) ailments.push({ volatile: 'confusion' });
  if (ailments.length > 0) out.ailments = ailments;
  if (/rebounds on the user|hurts the attacker/i.test(sentence)) out.recoil = true;
  if (/cuts everyone's HP by half/i.test(sentence)) out.hpCut = [{ target: 'all', fraction: [1, 2], of: 'current' }];
  const weather = /darkness hurts all(?: but Shadow Pok.mon)? for (\d+) turns/i.exec(sentence);
  if (weather) out.weather = { id: 'shadow-sky', turns: Number(weather[1]) };
  if (/eliminates Reflect and similar moves/i.test(sentence)) out.removesScreens = true;
  return out;
}

/** Reads the `movelist/shadow` rows into `<game>/<move id>` entries. A row of another shape, or a Pokémon game other than Colosseum and XD, is an error. */
export function extractShadowMoves(wikitext: string, where: string): ShadowExtract {
  const out: ShadowExtract = {};
  for (const line of wikitext.split('\n')) {
    const m = /^\{\{movelist\/shadow\|(.*)\}\}\s*$/.exec(line);
    if (!m) continue;
    const [game, name, , power, accuracy, , ...sentence] = m[1]!.split('|');
    const key = game === 'Colosseum' ? 'colosseum' : game === 'XD' ? 'xd' : undefined;
    if (!key || !name || sentence.length === 0) throw new Error(`Bulbapedia ${where}: a Shadow move row has an unexpected shape`);
    if (!/^(\d+|—)$/.test(power?.trim() ?? '') || !/^\d+$/.test(accuracy?.trim() ?? '')) throw new Error(`Bulbapedia ${where}: ${name} has no numeric power or accuracy`);
    const id = `${key}/${toId(name)}`;
    if (out[id]) throw new Error(`Bulbapedia ${where}: ${name} is listed twice for ${game}`);
    out[id] = { game: key, power: power!.trim() === '—' ? null : Number(power), accuracy: Number(accuracy), ...readSentence(sentence.join('|')) };
  }
  if (Object.keys(out).length !== 18 + 1) throw new Error(`Bulbapedia ${where}: expected 19 Shadow move rows, read ${Object.keys(out).length}`);
  return out;
}

/** What the build reads from Bulbapedia's Shadow Rush page: Colosseum's power and the share of HP the move costs its user. */
export interface ShadowRushExtract {
  power: number;
  hpCut: HpCut[];
}

/** The number a run of superscript or subscript digits writes. */
const digits = (text: string, alphabet: string): number => Number(Array.from(text, c => alphabet.indexOf(c)).join(''));

/** Reads the Colosseum section of the Shadow Rush page. A section without one power and one share of the user's maximum HP is an error. */
export function extractShadowRush(wikitext: string, where: string): ShadowRushExtract {
  const section = /^===\{\{g\|Colosseum\}\}===$([\s\S]*?)(?=^==)/m.exec(wikitext)?.[1];
  const power = /with a power of (\d+)/.exec(section ?? '')?.[1];
  const share = /([⁰¹²³⁴-⁹]+)⁄([₀-₉]+) of the user's maximum \[\[HP\]\]/.exec(section ?? '');
  if (!power || !share) throw new Error(`Bulbapedia ${where}: no Colosseum power and HP cost`);
  return { power: Number(power), hpCut: [{ target: 'user', fraction: [digits(share[1]!, '⁰¹²³⁴⁵⁶⁷⁸⁹'), digits(share[2]!, '₀₁₂₃₄₅₆₇₈₉')], of: 'max' }] };
}

export const SHADOW_RUSH_PAGE: BulbapediaPage = { title: 'Shadow Rush (move)', version: 1, extract: extractShadowRush };

export const SHADOW_MOVES_PAGE: BulbapediaPage = { title: 'Shadow move', version: 2, extract: extractShadowMoves };

/** The effect fields the XD build fills from Bulbapedia for a Shadow move whose effect number it cannot read (ticket 125). */
export interface BulbapediaEffects {
  statChanges?: { stat: string; stages: number; target: 'target' }[];
  ailments?: ({ status: string; target: 'target' } | { volatile: string; target: 'target' })[];
  hpCut?: HpCut[];
  weather?: { id: string; turns: number };
  /** True where the sentence says the move removes screens. The moves it removes come from PokeAPI's effect text. */
  removesScreens?: true;
  /** True where the sentence says the move's damage rebounds on the user. The sentence gives no fraction, so the cut comes from PokeAPI's effect text. */
  selfCost?: true;
}

/**
 * The fields a sentence supports. A field the sentence does not name is absent, as it is for the 14 moves with a read effect number. `critRatio` is a number no sentence
 * gives, so it is not read and keeps its marker.
 */
export const bulbapediaEffects = (row: ShadowRow): BulbapediaEffects => ({
  ...(row.statChanges ? { statChanges: row.statChanges.map(s => ({ ...s, target: 'target' as const })) } : {}),
  ...(row.ailments ? { ailments: row.ailments.map(a => ({ ...a, target: 'target' as const })) } : {}),
  ...(row.hpCut ? { hpCut: row.hpCut } : {}),
  ...(row.weather ? { weather: row.weather } : {}),
  ...(row.removesScreens ? { removesScreens: row.removesScreens } : {}),
  ...(row.recoil ? { selfCost: true as const } : {}),
});

const NUMBER_WORDS: Readonly<Record<string, number>> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };

/**
 * What PokeAPI's effect text says of the effects the XD table cannot read. The text of Shadow Half gives no base for its cut. The text of Shadow End gives the user's
 * loss with its base, which is the one place the build takes a fraction from the text.
 */
export interface TextReading {
  hpCut?: { target: 'all'; fraction: [number, number] } | { target: 'user'; fraction: [number, number]; of: 'current' | 'max' };
  weather?: { id: string; turns: number };
  removesScreens?: MoveId[];
}

/** Reads PokeAPI's effect text for the HP cuts, weather and screen removal. A text that matches none gives nothing. */
export function readEffectText(text: string | undefined): TextReading {
  const out: TextReading = {};
  if (!text) return out;
  if (/^Halves HP of all Pok.mon on the field/i.test(text)) out.hpCut = { target: 'all', fraction: [1, 2] };
  const own = /\bUser takes (\d+)\/(\d+) of its (current|max) HP in recoil\./i.exec(text);
  if (own) out.hpCut = { target: 'user', fraction: [Number(own[1]), Number(own[2])], of: own[3]!.toLowerCase() as 'current' | 'max' };
  const weather = /changes the weather to ([A-Za-z ]+?) for (\w+) turns/i.exec(text);
  if (weather) {
    const turns = NUMBER_WORDS[weather[2]!.toLowerCase()] ?? Number(weather[2]);
    if (!Number.isInteger(turns)) throw new Error(`PokeAPI's effect text gives a weather for "${weather[2]}" turns`);
    out.weather = { id: toId(weather[1]!), turns };
  }
  const removed = /^Removes the effects of ([^.]+)\./i.exec(text);
  if (removed) out.removesScreens = removed[1]!.split(/,\s*(?:and\s+)?|\s+and\s+/).map(name => toId(name));
  return out;
}

/**
 * The HP cuts a Shadow move gets: the sentence's own, or, where the sentence says the damage rebounds on the user, the user's loss PokeAPI's text gives. Call it after
 * `checkEffectText` finds no problem, so a sentence and a text that disagree are not filled.
 */
export const hpCutOf = (said: BulbapediaEffects, text: TextReading): HpCut[] | undefined => said.hpCut ?? (said.selfCost && text.hpCut?.target === 'user' ? [text.hpCut] : undefined);

/**
 * Holds what the page's sentence says to what PokeAPI's effect text says, for an HP cut, a weather and a screen removal. The page must give each exactly when the text does, with
 * the same target and fraction, the same weather and turns, and a removal that includes Reflect, the move the sentence names. Returns the problems found.
 */
export function checkEffectText(said: BulbapediaEffects, text: TextReading): string[] {
  const problems: string[] = [];
  const sentenceCut = said.hpCut?.map(({ target, fraction }) => ({ target, fraction })) ?? (said.selfCost ? [{ target: 'user' }] : undefined);
  const textCut = text.hpCut && [{ target: text.hpCut.target, ...(said.hpCut ? { fraction: text.hpCut.fraction } : {}) }];
  if (!isDeepStrictEqual(sentenceCut, textCut)) problems.push(`HP cut: Bulbapedia gives ${JSON.stringify(said.hpCut ?? (said.selfCost ? 'a cost to the user' : undefined))}, PokeAPI ${JSON.stringify(text.hpCut)}`);
  if (text.hpCut?.target === 'user' && !isDeepStrictEqual([text.hpCut.fraction, text.hpCut.of], [[1, 2], 'current'])) problems.push(`HP cut: PokeAPI gives the user ${JSON.stringify(text.hpCut)}, and ticket 137 settled half of its current HP`);
  if (!isDeepStrictEqual(said.weather, text.weather)) problems.push(`weather: Bulbapedia gives ${JSON.stringify(said.weather)}, PokeAPI ${JSON.stringify(text.weather)}`);
  if ((said.removesScreens === true) !== (text.removesScreens !== undefined) || (text.removesScreens && !text.removesScreens.includes('reflect'))) problems.push(`screen removal: Bulbapedia ${said.removesScreens ? 'names Reflect' : 'names no removal'}, PokeAPI gives ${JSON.stringify(text.removesScreens)}`);
  return problems;
}

/** The fields of an XD table reading that Bulbapedia's sentence also gives: stat changes and ailments, without the ailment chances the sentence never gives. */
const comparable = (fields: NonNullable<TableReading['fields']>) => ({
  statChanges: fields.statChanges,
  ailments: fields.ailments?.map(({ chance: _chance, ...rest }: { chance?: number }) => rest),
});

/** What the XD table gives for one Shadow move: the effect fields the build reads, and its power and accuracy. */
export interface TableReading {
  /** The effect fields the table's effect number gives, or `undefined` where the build cannot read the number. Only power and accuracy are compared then. */
  fields?: { critRatio?: number; statChanges?: unknown; ailments?: readonly object[] };
  power: number | null;
  /** `'always'` where the table gives 0, which the page lists as a number, so it is not compared. */
  accuracy: number | 'always';
}

/**
 * Holds the page to the XD table: for every Shadow move, the power and accuracy columns match the table's, and for every one whose effect number the build reads, what the
 * sentence gives is what the table gives. Returns the problems found, one per move. The moves with no read effect number are the ones filled from the sentence, so the
 * rules are held to the others first.
 */
export function checkBulbapediaShadow(extract: ShadowExtract, reads: ReadonlyMap<string, TableReading>): string[] {
  const problems: string[] = [];
  for (const [id, table] of reads) {
    const row = extract[`xd/${id}`];
    if (!row) { problems.push(`${id} has no XD row on the Bulbapedia page`); continue; }
    if (row.power !== table.power || (table.accuracy !== 'always' && row.accuracy !== table.accuracy)) problems.push(`${id}: Bulbapedia gives power ${row.power} and accuracy ${row.accuracy}, the table ${table.power} and ${table.accuracy}`);
    if (!table.fields) continue;
    if (row.recoil || row.hpCut || row.weather || row.removesScreens) { problems.push(`${id} reads a recoil, HP cut, weather or screen removal from Bulbapedia, and the table gives none`); continue; }
    const sentence = bulbapediaEffects(row);
    if (!isDeepStrictEqual(comparable(sentence), comparable(table.fields))) problems.push(`${id}: Bulbapedia gives ${JSON.stringify(comparable(sentence))}, the table ${JSON.stringify(comparable(table.fields))}`);
  }
  return problems;
}
