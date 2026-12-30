const fail = (where: string, why: string): never => { throw new Error(`Bulbapedia ${where}: ${why}`); };

/** One effect of the Super Contest Show, as numbers and slugs. `label` is added by the build. */
export interface SuperContestShowEffect {
  kind: 'none' | 'notes-not-judged' | 'groove-held' | 'dance-points-up' | 'hype-up' | 'hype-from-groove';
  seconds?: number;
  percent?: number;
  hypeBonus?: number;
  groove?: 'positive' | 'negative';
  baseHype?: number;
}

export interface SuperContestShowRow {
  effect: SuperContestShowEffect;
  /** The move names at base Hype 1, 2 and 3. The groove effect has one list and no fixed hype. */
  moves: string[][];
}

/** The dance point percentages of the three Heart Gauge effects, which the page states in a tooltip. */
const GAUGE_PERCENT: Record<string, number> = { 'a bit easier': 12, easier: 23, 'much easier': 35 };

function effectOf(cell: string, where: string): SuperContestShowEffect {
  if (cell.includes('no additional effects')) return { kind: 'none' };
  if (cell.includes('depending on the Pokémon')) return { kind: 'hype-from-groove', baseHype: 3 };
  const judged = /For (\d+) seconds, missed notes will not be judged/.exec(cell);
  if (judged) return { kind: 'notes-not-judged', seconds: Number(judged[1]) };
  const held = /Groove will not drop for (\d+) seconds/.exec(cell);
  if (held) return { kind: 'groove-held', seconds: Number(held[1]) };
  const gauge = /For (\d+) seconds, it will be (a bit easier|much easier|easier) to fill up the Heart Gauge[^}]*?award (\d+)% extra/.exec(cell);
  if (gauge) {
    if (GAUGE_PERCENT[gauge[2]!] !== Number(gauge[3])) fail(where, `a Heart Gauge effect gives ${gauge[3]}%`);
    return { kind: 'dance-points-up', seconds: Number(gauge[1]), percent: Number(gauge[3]) };
  }
  const hype = /Hype Points gained will increase by (\d+) if groove is (positive|negative)/.exec(cell);
  if (hype) return { kind: 'hype-up', hypeBonus: Number(hype[1]), groove: hype[2] as 'positive' | 'negative' };
  return fail(where, 'has a Super Contest Show effect it does not know');
}

const moveNames = (cell: string) => [...cell.matchAll(/\{\{m\|([^}|]+)\}\}/g)].map(m => m[1]!);

/** The "Move Effects" table of the Super Contest Show page. The effect sentences are the wiki's, so only their numbers are kept. */
export function extractSuperContestShow(wikitext: string, where: string, effects = 17): SuperContestShowRow[] {
  const table = /====Move Effects====[\s\S]*?\n\|\}/.exec(wikitext)?.[0] ?? fail(where, 'has no Move Effects table');
  const rows = table.split(/\n\|-[^\n]*/).flatMap(chunk => {
    const cells = chunk.split(/\n\|/).slice(1).map(c => c.replace(/^\s*colspan=\d+\s*\|/, '').trim()).filter(c => c && !c.startsWith("'''"));
    if (cells.length === 0 || cells[0] === '}' || cells[0]!.startsWith('width=')) return [];
    const [first, ...lists] = cells.filter(c => c !== '}');
    return [{ effect: effectOf(first!, where), moves: lists.map(moveNames) }];
  });
  if (rows.length !== effects) fail(where, `${rows.length} effect rows read, not ${effects}`);
  return rows;
}

export interface SpectacularMove {
  /** The name in the infobox. */
  move: string;
  type: string;
  appeal: number;
  /** Absent where the infobox leaves it blank. */
  jam?: number;
  /** The game's own effect sentence. */
  text: string;
}

/**
 * The Omega Ruby and Alpha Sapphire block of a move page's `MoveInfobox`, or nothing where the move has none.
 * One page ends its lines with `|` instead of starting them with it, so both are read.
 */
export function extractSpectacularMove(wikitext: string, where: string): SpectacularMove | undefined {
  const uncommented = wikitext.replace(/<!--[\s\S]*?-->/g, '');
  const param = (name: string) => new RegExp(`(?:^|\\|)[ \\t]*${name}[ \\t]*=([^|\\n]*)`, 'm').exec(uncommented)?.[1]?.trim() || undefined;
  const appeal = param('appeal6');
  if (appeal === undefined) return undefined;
  const move = param('name');
  const type = param('category6') ?? param('category');
  const text = param('cdesc6');
  const jam = param('jam6');
  if (!move || !type || !text) fail(where, 'has an ORAS appeal and no name, type or sentence');
  for (const n of [appeal, jam]) if (n !== undefined && !/^\d+$/.test(n)) fail(where, `${JSON.stringify(n)} is not a number of hearts`);
  return { move: move!, type: type!, appeal: Number(appeal), ...(jam === undefined ? {} : { jam: Number(jam) }), text: text! };
}

/** A lead move and the moves that complete a combination with it, by name. */
export interface SpectacularCombo {
  lead: string;
  follows: string[];
}

const comboNames = (text: string) => [...text.matchAll(/\{\{contest-combo\|([^|}]+)\|/g)].map(m => m[1]!.trim());

/** The "Contest Spectaculars" lists of the `Contest combination` page. A lead move with several tables gets one row. */
export function extractSpectacularCombos(wikitext: string, where: string, leads = 52): SpectacularCombo[] {
  const at = wikitext.search(/^===Contest Spectaculars===/m);
  if (at < 0) fail(where, 'has no Contest Spectaculars section');
  const section = wikitext.slice(at).split(/\n==[^=]/)[0]!;
  const out = new Map<string, Set<string>>();
  for (const block of section.split('{{contest-combo/head').slice(1)) {
    const [first, after] = block.split(/!colspan="5"\|Follow Up/);
    const follows = comboNames(after ?? '');
    const firsts = comboNames(first!);
    if (firsts.length === 0 || follows.length === 0) fail(where, 'has a combination table with no lead or no follow-up');
    for (const lead of firsts) out.set(lead, new Set([...(out.get(lead) ?? []), ...follows]));
  }
  if (out.size !== leads) fail(where, `${out.size} lead moves read, not ${leads}`);
  return [...out].map(([lead, follows]) => ({ lead, follows: [...follows].sort() }));
}
