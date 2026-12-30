/**
 * The numbers of the Legends: Arceus move effects (tickets 141 and 169). Bulbapedia's `LegendsMove` block on each move's page gives the statuses, stat changes, shares of HP and
 * chances, and Serebii's per-move pages of `ARCEUS_CRIT_MOVES` can veto them. Both are read into numbers and short names only.
 */
import type { MoveStyles } from '../../src/records.ts';
import type { ArceusReading, EffectField, EffectValue } from './arceusEffects';

/** The id of the Bulbapedia extract that holds one row per move page. */
export const ARCEUS_MOVE_PAGES = 'legends-arceus-move-pages';

/**
 * The stats a modifier changes and by how much: Bulbapedia's `Stat modifier` page (revision 4687649) gives Legends: Arceus one level up (x1.5) or down (x2/3), and an Attack or
 * Defense modifier affects the special stat equally.
 */
const STATS = { offensive: ['atk', 'spa'], defensive: ['def', 'spd'] } as const;
const STAT_ORDER = ['atk', 'def', 'spa', 'spd'];

export type Target = 'user' | 'target';
export interface Ailment { status: string; target: Target }
export interface StatChange { stat: string; stages: number; target: Target }
/** The Standard, Agile and Strong values of one parameter, in percent (turns in turns). */
export type ByStyle = [number, number | null, number | null];

export interface ArceusMovePageRow {
  key: string;
  /** The revision of the move's page. */
  revision: number;
  ailments: Ailment[];
  /** The states the block names that are no status condition: obscured, primed, fixated and splinters. */
  volatiles: { volatile: string; target: Target }[];
  stats: StatChange[];
  chance?: ByStyle;
  /** Magma Storm names its 100% chance after the status, which makes the burn certain. */
  certain?: true;
  drain?: ByStyle;
  heal?: ByStyle;
  recoil?: ByStyle;
  /** A cost as a share of the user's maximum HP, which ships as `hpCut`. */
  hpCost?: ByStyle;
  turns?: ByStyle;
  /** The base critical-hit stages above none, where the page names them. */
  critStage?: ByStyle;
}

/** What an approved Serebii page says of a move's effect. Anything it does not say vetoes nothing. */
export interface SerebiiEffectRow {
  key: string;
  /** The Standard style's effect rate in percent. */
  chance?: number;
  statuses: string[];
  stats: StatChange[];
  /** The Standard shares of damage or HP the effect line gives, in percent, rounded down (1/3 is 33). */
  shares: number[];
  /** The Strong style's effect rate in percent. */
  strongChance?: number;
  /** The Strong shares the effect line gives in brackets, in percent. */
  strongShares?: number[];
  /** The Strong style's base critical hit rate in percent. */
  strongCrit?: number;
  /** The effect turns the page lists, per style. */
  turns?: Partial<Record<'standard' | 'agile' | 'strong', number>>;
}

const STATUS_WORDS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bburn/, 'burn'], [/\bfrostbite/, 'frostbite'], [/\bparaly[sz]/, 'paralysis'], [/\bpoison/, 'poison'], [/\bdrows/, 'drowsy'],
];
const STAT_LINE = /\b(raises?|increases?|boosts?|lowers?|lower's|reduces?|drops?)\b[^.]*?\b(user's|target's|opponent's|its) (offensive|defensive|offensive and defensive) stats?/g;

/** The stat changes a line names. */
export function statChangesIn(line: string): StatChange[] {
  return [...line.matchAll(STAT_LINE)].flatMap(([, verb, whose, which]) => {
    const stats = which === 'offensive and defensive' ? [...STATS.offensive, ...STATS.defensive] : [...STATS[which as keyof typeof STATS]];
    const stages = /^(raise|increase|boost)/.test(verb!) ? 1 : -1;
    const target: Target = whose === "user's" ? 'user' : 'target';
    return stats.sort((a, b) => STAT_ORDER.indexOf(a) - STAT_ORDER.indexOf(b)).map(stat => ({ stat, stages, target }));
  });
}

export const statusesIn = (line: string): string[] => STATUS_WORDS.filter(([word]) => word.test(line)).map(([, status]) => status);

const VOLATILE_LINES: ReadonlyArray<readonly [RegExp, string, Target]> = [
  [/splinters/, 'splinters', 'target'], [/^obscures the user/, 'obscured', 'user'], [/becomes primed/, 'primed', 'user'], [/becomes fixated/, 'fixated', 'user'],
];

/** Lines of a block's `effect` that state no field of this reading. */
const NO_FIELD_LINE = /action speed|critical|crit ratio|never misses|power is doubled|the greater the power|at least 1 hp|^cures|swaps the user's|higher of the user's|^\(ties/;

const PARAMS = new Set(['chance', 'burn', 'heal', 'recoil', '[[recoil]]', 'turns', 'crit. stage']);

/** The text of the first `{{LegendsMove` template of a page: a second block is the Origin Forme's. */
function legendsBlock(wikitext: string, where: string): string {
  const start = wikitext.indexOf('{{LegendsMove');
  if (start < 0) throw new Error(`Bulbapedia ${where}: no LegendsMove block`);
  let depth = 0;
  for (let i = start; i < wikitext.length - 1; i++) {
    const pair = wikitext.slice(i, i + 2);
    if (pair === '{{') { depth++; i++; } else if (pair === '}}') {
      depth--;
      i++;
      if (depth === 0) return wikitext.slice(start, i - 1);
    }
  }
  throw new Error(`Bulbapedia ${where}: the LegendsMove block does not close`);
}

/** The named parameters of a block. A `|` inside a link or a nested template does not split. */
function blockFields(block: string): Map<string, string> {
  const flat = block.slice(2)
    .replace(/\[\[(?:[^\]|]*\|)([^\]]*)\]\]/g, '$1')
    .replace(/\{\{(?:[^{}|]*\|)*([^{}|]*)\}\}/g, '$1');
  return new Map(flat.split('|').slice(1).map(part => {
    const at = part.indexOf('=');
    return [part.slice(0, at).trim(), part.slice(at + 1).trim()] as const;
  }));
}

/** Reads one move page's Legends: Arceus block. A parameter name or an effect line the reader does not know fails the build. */
export function readMovePage(wikitext: string, key: string, revision: number): ArceusMovePageRow {
  const fields = blockFields(legendsBlock(wikitext, key));
  const fail = (why: string): never => { throw new Error(`Bulbapedia ${key}: ${why}`); };
  const row: ArceusMovePageRow = { key, revision, ailments: [], volatiles: [], stats: [] };
  let share: ByStyle | undefined;
  for (const name of ['param', 'param2', 'param3', 'param4']) {
    const param = fields.get(name)?.toLowerCase();
    if (!param) continue;
    if (!PARAMS.has(param)) fail(`unknown parameter ${JSON.stringify(param)}`);
    const values = ['', '-agile', '-strong'].map(style => fields.get(`${name}-val${style}`));
    const [standard] = values;
    const numbers = values.map((value, style) => {
      // A dash is a style the move does not have (Struggle). An absent value is the Standard one, as the page's template prints it.
      if (value === '—' && style > 0) return null;
      const n = /^\+?(\d+)%?$/.exec(value ?? standard ?? '')?.[1];
      return n === undefined ? fail(`${param} is ${JSON.stringify(value)}`) : Number(n);
    }) as ByStyle;
    if (param === 'chance') row.chance = numbers;
    else if (param === 'turns') row.turns = numbers;
    else if (param === 'burn') {
      if (numbers[0] !== 100) fail(`a Burn parameter of ${numbers[0]}%`);
      row.certain = true;
    } else if (param === 'crit. stage') {
      if (numbers[0] !== 1) fail(`a crit stage of ${numbers[0]}`);
      row.critStage = numbers;
    } else share = numbers;
  }
  const lines = (fields.get('effect') ?? '').replace(/\[\[|\]\]/g, '').toLowerCase().split(/<br\s*\/?>/).map(l => l.trim()).filter(l => l.length > 0);
  let shareRead = false;
  for (const line of lines) {
    const stats = statChangesIn(line);
    const state = VOLATILE_LINES.find(([pattern]) => pattern.test(line));
    if (state) row.volatiles.push({ volatile: state[1], target: state[2] });
    else if (/percentage of/.test(line)) {
      if (!share) fail(`a share with no value: ${JSON.stringify(line)}`);
      const field = /(total|maximum|max) hp/.test(line) ? (/damages the user/.test(line) ? 'hpCost' : 'heal')
        : /^(heals|restores)/.test(line) ? 'drain' : 'recoil';
      row[field] = share;
      shareRead = true;
    } else if (stats.length > 0) row.stats.push(...stats);
    else if (/^cures|power is doubled/.test(line)) continue;
    else if (/inflicts?|paraly[sz]e/.test(line)) {
      const statuses = statusesIn(line);
      if (statuses.length === 0) fail(`no status in ${JSON.stringify(line)}`);
      row.ailments.push(...statuses.map(status => ({ status, target: /on the user/.test(line) ? 'user' as const : 'target' as const })));
    } else if (!NO_FIELD_LINE.test(line)) fail(`unknown effect line ${JSON.stringify(line)}`);
  }
  if (share && !shareRead) fail('a share parameter that no effect line explains');
  return row;
}

const fraction = (percent: number): [number, number] => {
  let [a, b] = [percent, 100];
  while (b) [a, b] = [b, a % b];
  return [percent / a, 100 / a];
};

/** How Serebii bears on a value the move page states: it gives a matching number or name (not always both), it says nothing (Bulbapedia ships alone), or it says otherwise and the field is no source. */
export type VetoStatus = 'agreed' | 'alone' | 'vetoed';
export interface NumberedValue extends EffectValue { veto?: VetoStatus }

const NO_SOURCE: EffectValue = { has: false };
const VETOED: NumberedValue = { has: false, veto: 'vetoed' };
const sameSet = (a: readonly string[], b: readonly string[]): boolean => [...a].sort().join() === [...b].sort().join();
const statKey = (s: StatChange): string => `${s.stat}:${s.stages}:${s.target}`;

export interface NumbersInput {
  category: unknown;
  /** The reading of ticket 121, where the two list pages agree. */
  reading: ArceusReading | undefined;
  /** True when the move's in-game description says "may". */
  may: boolean;
  page: ArceusMovePageRow | undefined;
  veto: SerebiiEffectRow | undefined;
}

/**
 * The value of one effect field with the move page's numbers over ticket 121's reading (`base`). A damaging move takes a value only where the reading is read and names the same
 * effect. A status move whose list sentence could not be read takes what the block states. A vetoed, contradictory or unattributable value is no source.
 */
export function numberedValue(field: EffectField, base: EffectValue, { category, reading, may, page, veto }: NumbersInput): NumberedValue {
  if (!page || field === 'multihit' || field === 'ohko') return base;
  const damaging = category !== 'status';
  if (damaging && !reading?.read) return base;

  if (field === 'drain' || field === 'recoil' || field === 'heal') {
    const share = page[field];
    const named = reading?.fields.includes(field) ?? false;
    if (!share) {
      // The reader names drain and heal together, and a recoil that is a share of maximum HP is not `recoil`: the block says which one the move has.
      const other = field === 'drain' ? page.heal : field === 'heal' ? page.drain : page.hpCost;
      return damaging && named && other ? { has: true } : base;
    }
    if (damaging && !named) return NO_SOURCE;
    const shares = veto?.shares ?? [];
    if (shares.length > 0 && !shares.includes(share[0])) return VETOED;
    return { has: true, value: fraction(share[0]), veto: shares.length > 0 ? 'agreed' : 'alone' };
  }

  const chance = page.chance?.[0];
  const effects = page.ailments.length > 0 && page.stats.length > 0;
  // One chance that covers both a status and a stat change cannot be given to either.
  if (chance !== undefined && effects) return NO_SOURCE;
  const vetoedChance = veto?.chance !== undefined && veto.chance !== (chance ?? 100);
  const rate = chance === undefined ? {} : { chance };

  if (field === 'ailments') {
    let ailments = page.ailments;
    // Infernal Parade's block gives a chance and names no status.
    if (ailments.length === 0 && chance !== undefined && page.stats.length === 0) ailments = (reading?.statuses ?? []).map(status => ({ status, target: 'target' as const }));
    const names = ailments.map(a => a.status);
    if (ailments.length === 0) return reading?.statuses.length ? NO_SOURCE : base;
    if (damaging && !sameSet(names, reading!.statuses)) return NO_SOURCE;
    if ((chance !== undefined && ailments.length > 1) || (!page.certain && (chance !== undefined) !== may)) return NO_SOURCE;
    if (vetoedChance || (veto && veto.statuses.length > 0 && !sameSet(veto.statuses, names))) return VETOED;
    return { has: true, value: ailments.map(a => ({ ...a, ...rate })), veto: veto?.statuses.length || veto?.chance !== undefined ? 'agreed' : 'alone' };
  }

  // Action speed, obscured and primed are no stat change.
  if (page.stats.length === 0) return damaging && reading!.fields.includes('statChanges') ? { has: true } : base;
  if (damaging && !reading!.fields.includes('statChanges')) return NO_SOURCE;
  if ((chance !== undefined) !== may) return NO_SOURCE;
  if (vetoedChance || (veto && veto.stats.length > 0 && !sameSet(veto.stats.map(statKey), page.stats.map(statKey)))) return VETOED;
  return { has: true, value: page.stats.map(s => ({ ...s, ...rate })), veto: veto?.stats.length || veto?.chance !== undefined ? 'agreed' : 'alone' };
}

/** The cost in maximum HP of the Standard style (ticket 183). Serebii can veto it, which leaves it no source. */
export function hpCutValue(page: ArceusMovePageRow | undefined, veto: SerebiiEffectRow | undefined): NumberedValue {
  const share = page?.hpCost?.[0];
  if (share === undefined) return NO_SOURCE;
  const shares = veto?.shares ?? [];
  if (shares.length > 0 && !shares.includes(share)) return VETOED;
  return { has: true, value: [{ target: 'user', fraction: fraction(share), of: 'max' }], veto: shares.length > 0 ? 'agreed' : 'alone' };
}

/** The base critical hit rate in percent that Serebii's pages give a `critRatio` (stage 1 is 1 in 8, stage 2 is 1 in 2). */
const CRIT_PERCENT: Readonly<Record<number, number>> = { 2: 12.5, 3: 50 };

export type StyleValues = Pick<MoveStyles, 'critRatio' | 'chance' | 'drain' | 'recoil' | 'heal' | 'hpCut' | 'turns'>;

/** The effect values a move ships at the top level of the group, `undefined` where it ships none. */
export interface ShippedEffects {
  statChanges?: ReadonlyArray<{ chance?: number }>;
  ailments?: ReadonlyArray<{ chance?: number }>;
  critRatio?: unknown;
  drain?: unknown;
  recoil?: unknown;
  heal?: unknown;
  hpCut?: unknown;
  swapsStats?: unknown;
}

const STYLES = [['agile', 1], ['strong', 2]] as const;

/**
 * The Agile and Strong crit ratios, chances and shares and the turns of a move page (tickets 183 and 185). A value ships only beside a top-level value of the same field, and `turns` beside a
 * stat change or a status. `omitted` names every value the page states that is left out, with why. Serebii can veto a Strong crit ratio, chance or share and the turns.
 */
export function styleValues(page: ArceusMovePageRow, veto: SerebiiEffectRow | undefined, shipped: ShippedEffects): { values: StyleValues; omitted: string[] } {
  const values: StyleValues = {};
  const omitted: string[] = [];
  const byStyle = <T>(name: string, percent: ByStyle | undefined, ships: boolean, vetoed: (strong: number) => boolean, map: (n: number) => T): { agile?: T; strong?: T } | undefined => {
    const out: { agile?: T; strong?: T } = {};
    for (const [style, index] of STYLES) {
      const n = percent?.[index] ?? undefined;
      if (n === undefined) continue;
      const why = !ships ? 'no Standard value ships' : n === 0 ? 'the page gives 0%' : style === 'strong' && vetoed(n) ? 'Serebii says otherwise' : undefined;
      if (why) omitted.push(`${name}.${style} (${why})`);
      else out[style] = map(n);
    }
    return Object.keys(out).length > 0 ? out : undefined;
  };

  const ratios = page.critStage?.map(stage => (stage === null ? null : stage + 1)) as ByStyle | undefined;
  const critRatio = byStyle('critRatio', ratios, shipped.critRatio !== undefined, n => veto?.strongCrit !== undefined && veto.strongCrit !== CRIT_PERCENT[n], n => n);
  if (critRatio) values.critRatio = critRatio;
  const rows = [...(shipped.statChanges ?? []), ...(shipped.ailments ?? [])];
  const chance = byStyle('chance', page.chance, rows.some(r => typeof r.chance === 'number'), n => veto?.strongChance !== undefined && veto.strongChance !== n, n => n);
  if (chance) values.chance = chance;
  const vetoedShare = (n: number): boolean => !!veto?.strongShares?.length && !veto.strongShares.includes(n);
  for (const [field, percent] of [['drain', page.drain], ['recoil', page.recoil], ['heal', page.heal], ['hpCut', page.hpCost]] as const) {
    const shares = byStyle(field, percent, shipped[field] !== undefined, vetoedShare, fraction);
    if (shares) values[field] = shares;
  }

  if (page.turns) {
    const [standard, agile, strong] = page.turns;
    const said = veto?.turns ?? {};
    if (rows.length === 0 && shipped.swapsStats === undefined) omitted.push('turns (no stat change or status ships)');
    else if (agile === null || strong === null) omitted.push('turns (the page lacks a style)');
    else if ((['standard', 'agile', 'strong'] as const).some(style => said[style] !== undefined && said[style] !== { standard, agile, strong }[style])) omitted.push('turns (Serebii says otherwise)');
    else values.turns = { standard, agile, strong };
  }
  return { values, omitted };
}
