/**
 * The statuses and stat changes of Legends: Z-A moves (ticket 013 of restore-omitted-data). Each Bulbapedia move page holds the game's own description, which names the effect, and a
 * `LegendsZAMove` box, which gives its chance. Both are read into numbers and short names only, and the text is dropped (ADR 0005).
 */
import { squash } from './serebiiSource';

/** The id of the Bulbapedia extract that holds one row per Legends: Z-A move page. */
export const ZA_MOVE_PAGES = 'legends-za-move-pages';

type Target = 'user' | 'target';
/** `unknown` is an effect the description says "may" happen with no chance in the box. A certain effect has no `chance`. */
type Chance = number | 'unknown';
export interface ZaAilment { status?: string; volatile?: string; oneOf?: string[]; target: Target; chance?: Chance }
export interface ZaStatChange { stat: string; stages: 1 | -1; target: Target; chance?: Chance }
export interface ZaEffectRow { key: string; ailments: ZaAilment[]; stats: ZaStatChange[] }

/** Effects a description names that no code here holds, so the field stays `no-source` and is not read as none. */
export const ZA_UNCODED: Readonly<Record<string, 'ailments' | 'statChanges'>> = {
  saltcure: 'ailments', stoneaxe: 'ailments', spectralthief: 'statChanges',
  // Continual damage from a vortex or an infestation.
  firespin: 'ailments', whirlpool: 'ailments', sandtomb: 'ailments', magmastorm: 'ailments', infestation: 'ailments',
};

/** Moves whose sentence names an effect that lands only on a condition or on later attackers, which no field holds. */
const CONDITIONAL: ReadonlySet<string> = new Set(['toxicspikes', 'stickyweb', 'kingsshield', 'mist', 'octolock']);

const STATS: Readonly<Record<string, string>> = { attack: 'atk', defense: 'def', 'sp. atk': 'spa', 'sp. def': 'spd', 'movement speed': 'spe' };
const ALL_STATS = ['atk', 'def', 'spa', 'spd', 'spe'];
const STAT_NAME = '(?:sp\\. atk|sp\\. def|attack|defense|movement speed)';
const STAT_CHANGE = new RegExp(
  `\\b(boosts?|boosting|raises?|increases?|increasing|increase|lowers?|lowering)\\s+(?:(its|the user's|their|targets'|all the user's|all its|the targets')\\s+)?(?:(stats)|(${STAT_NAME}(?:(?:,? and|,)\\s+${STAT_NAME})*))`, 'g',
);
const SLOWER = /makes? (?:targets|them) (?:also )?move more slowly/;

const WORDS: Readonly<Record<string, Pick<ZaAilment, 'status' | 'volatile'>>> = {
  burn: { status: 'burn' }, burned: { status: 'burn' }, frozen: { status: 'freeze' }, paralyzed: { status: 'paralysis' }, poisoned: { status: 'poison' },
  'badly poisoned': { status: 'bad-poison' }, drowsy: { status: 'drowsy' }, confused: { volatile: 'confusion' }, flinch: { volatile: 'flinch' },
};
const ONE_OF = /leave targets (burned), (frozen), or (paralyzed)/;
const ON_TARGET: ReadonlyArray<readonly [RegExp, string]> = [
  [/(?:leaves?|leaving) (?:targets|them|those hit) (?:with a )?(burn|burned|frozen|paralyzed|badly poisoned|poisoned|confused|drowsy)\b/, ''],
  [/makes? (?:targets|them) (flinch|drowsy)\b/, ''],
  [/inflict a (burn) on targets/, ''],
  [/badly poisons targets/, 'badly poisoned'],
  [/inflicts drowsiness/, 'drowsy'],
  [/which may also poison targets/, 'poisoned'],
];
const ON_USER = /\b(?:then )?becomes? (confused)\b/;

const chanceOf = (sentence: string, box: number | undefined): { chance?: Chance } =>
  /\bmay\b/.test(sentence) ? { chance: box ?? 'unknown' } : {};

/** The effects one official description states, with `box` the chance the move box gives. */
export function readZaDescription(description: string, key: string, box: number | undefined): ZaEffectRow {
  const row: ZaEffectRow = { key, ailments: [], stats: [] };
  if (CONDITIONAL.has(key)) return row;
  // "Sp. Atk" is not the end of a sentence.
  for (const sentence of description.toLowerCase().replace(/\s+/g, ' ').split(/(?<=[.!])(?<!sp\.)\s+/)) {
    const chance = chanceOf(sentence, box);
    const oneOf = ONE_OF.exec(sentence);
    if (oneOf) {
      row.ailments.push({ oneOf: oneOf.slice(1).map(word => WORDS[word!]!.status!), target: 'target', ...chance });
    } else {
      for (const [pattern, word] of ON_TARGET) {
        const found = pattern.exec(sentence);
        if (found) row.ailments.push({ ...WORDS[word || found[1]!]!, target: 'target', ...chance });
      }
      const own = ON_USER.exec(sentence);
      if (own) row.ailments.push({ ...WORDS[own[1]!]!, target: 'user', ...chance });
    }
    for (const [, verb, whose = 'its', all, named] of sentence.matchAll(STAT_CHANGE)) {
      const stats = all || whose.startsWith('all') ? ALL_STATS : named!.split(/,? and |,/).map(name => STATS[name.trim()]!);
      const stages = verb!.startsWith('lower') ? -1 : 1;
      const target: Target = whose === 'their' || whose.endsWith("targets'") ? 'target' : 'user';
      row.stats.push(...stats.map(stat => ({ stat, stages, target, ...chance } as const)));
    }
    if (SLOWER.test(sentence)) row.stats.push({ stat: 'spe', stages: -1, target: 'target', ...chance });
  }
  return row;
}

/** Reads one move page. A page with no description of the game gives no row. */
export function readZaMovePage(wikitext: string, key: string): ZaEffectRow | undefined {
  const description = /\{\{gameabbrev9\|ZA\}\}\s*\|([^\n]*?)\}\}/.exec(wikitext)?.[1];
  if (description === undefined) return undefined;
  // The page's boxes for other games give their own chances, so only the text of this game's box is read.
  const start = wikitext.indexOf('{{LegendsZAMove');
  const block = start < 0 ? '' : wikitext.slice(start, wikitext.indexOf('\n}}', start));
  const box = /\|\s*param\s*=\s*Chance\s*\|\s*param-val\s*=\s*(\d+)%/.exec(block)?.[1];
  return readZaDescription(description, key, box === undefined ? undefined : Number(box));
}

export const extractZaMovePages = (pages: readonly { title: string; wikitext: string }[]): ZaEffectRow[] =>
  pages.flatMap(p => readZaMovePage(p.wikitext, squash(p.title.replace(/ \(move\)$/, ''))) ?? [])
    .sort((a, b) => (a.key < b.key ? -1 : 1));
