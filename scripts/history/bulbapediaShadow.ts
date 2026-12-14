import { isDeepStrictEqual } from 'node:util';
import { toId } from '../ids/toId.ts';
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
  /** The share of each Pokémon's HP the sentence says the move cuts, as `[numerator, denominator]`. */
  hpCut?: [number, number];
  /** The number of turns the sentence says an effect lasts. */
  turns?: number;
}

export type ShadowExtract = Record<string, ShadowRow>;

const STATS: Readonly<Record<string, string>> = { attack: 'atk', defense: 'def', 'special attack': 'spa', 'special defense': 'spd', speed: 'spe', accuracy: 'acc', evasiveness: 'evasion' };
const STATUSES: Readonly<Record<string, string>> = { paralyze: 'par', freeze: 'frz', 'inflict a burn': 'brn' };

/**
 * The rules that turn a sentence into fields. Each phrase is one the 14 Shadow moves with a read effect number use, and `checkBulbapediaShadow` holds the reading
 * to the XD table for every one of them. A sentence that matches no rule gives no field.
 */
export function readSentence(sentence: string): Pick<ShadowRow, 'statChanges' | 'ailments' | 'recoil' | 'hpCut' | 'turns'> {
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
  if (/cuts everyone's HP by half/i.test(sentence)) out.hpCut = [1, 2];
  const turns = /for (\d+) turns/i.exec(sentence);
  if (turns) out.turns = Number(turns[1]);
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

export const SHADOW_MOVES_PAGE: BulbapediaPage = { title: 'Shadow move', version: 1, extract: extractShadowMoves };

/** The effect fields the XD build fills from Bulbapedia for a Shadow move whose effect number it cannot read (ticket 125). */
export interface BulbapediaEffects {
  statChanges?: { stat: string; stages: number; target: 'target' }[];
  ailments?: ({ status: string; target: 'target' } | { volatile: string; target: 'target' })[];
  /** True where the sentence names a recoil and no fraction, so `recoil` keeps its marker. */
  unnumberedRecoil: boolean;
}

/**
 * The fields a sentence supports. A field the sentence does not name is absent, as it is for the 14 moves with a read effect number. `critRatio` is a number no sentence
 * gives, so it is not read and keeps its marker. The fields with no home in the schema (`hpCut`, `turns`) are not filled.
 */
export const bulbapediaEffects = (row: ShadowRow): BulbapediaEffects => ({
  ...(row.statChanges ? { statChanges: row.statChanges.map(s => ({ ...s, target: 'target' as const })) } : {}),
  ...(row.ailments ? { ailments: row.ailments.map(a => ({ ...a, target: 'target' as const })) } : {}),
  unnumberedRecoil: row.recoil === true,
});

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
    if (row.recoil || row.hpCut || row.turns) { problems.push(`${id} reads a recoil, HP cut or duration from Bulbapedia, and the table gives none`); continue; }
    const sentence = bulbapediaEffects(row);
    if (!isDeepStrictEqual(comparable(sentence), comparable(table.fields))) problems.push(`${id}: Bulbapedia gives ${JSON.stringify(comparable(sentence))}, the table ${JSON.stringify(comparable(table.fields))}`);
  }
  return problems;
}
