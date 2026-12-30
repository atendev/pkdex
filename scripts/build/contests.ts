import table from '../../tables/spectacular-effects.json';
import type { SpectacularMoveExtract } from '../history/bulbapediaBerryPages';
import type { SpectacularCombo, SuperContestShowEffect, SuperContestShowRow } from '../history/bulbapediaContests';
import { squash } from '../history/serebiiSource';
import type { RawContestCombo, RawContestEffect, RawContestType, RawMoveContest, RawSuperContestEffect } from '../pipeline/rawTypes';

/** One Contest Spectacular effect. `spellings` lists the game's sentence as the wiki spells it, the first being the one that ships. */
export interface SpectacularEffectRow { appeal: number; jam: number; spellings: readonly string[] }

/** The number of a move's effect, its place in `tables/spectacular-effects.json` counted from 1. */
export function spectacularEffect(move: SpectacularMoveExtract, rows: readonly SpectacularEffectRow[] = table): number {
  const at = rows.findIndex(r => r.spellings.includes(move.text));
  const row = rows[at];
  if (!row) throw new Error(`contests: ${move.key} has an effect sentence that tables/spectacular-effects.json does not list`);
  if (move.appeal !== row.appeal || (move.jam !== undefined && move.jam !== row.jam)) {
    throw new Error(`contests: ${move.key} has ${move.appeal} and ${String(move.jam)} hearts, not the ${row.appeal} and ${row.jam} of its effect`);
  }
  return at + 1;
}

export type ContestTypeId = 'cool' | 'beauty' | 'cute' | 'smart' | 'tough';
export type ContestSystem = 'contest' | 'superContest' | 'contestSpectacular' | 'superContestShow';

export interface ContestBlock { type: ContestTypeId; effect: number; combosInto?: string[] }
export interface MoveContests {
  contest?: ContestBlock;
  superContest?: ContestBlock;
  contestSpectacular?: ContestBlock;
  superContestShow?: { effect: number; hype?: number };
}

export const CONTEST_SYSTEMS: Readonly<Record<ContestSystem, { versionGroups: string[] }>> = {
  contest: { versionGroups: ['ruby-sapphire', 'emerald'] },
  superContest: { versionGroups: ['diamond-pearl', 'platinum'] },
  contestSpectacular: { versionGroups: ['omega-ruby-alpha-sapphire'] },
  superContestShow: { versionGroups: ['brilliant-diamond-shining-pearl'] },
};

/** The wiki's type names, "Beautiful" and "Clever" being Omega Ruby and Alpha Sapphire's. */
const TYPE_NAMES: Readonly<Record<string, ContestTypeId>> = { cool: 'cool', beauty: 'beauty', beautiful: 'beauty', cute: 'cute', smart: 'smart', clever: 'smart', tough: 'tough' };
const SPECTACULAR_NAMES: Partial<Record<ContestTypeId, string>> = { beauty: 'Beautiful', smart: 'Clever' };

function contestType(name: string, where: string): ContestTypeId {
  const type = TYPE_NAMES[name.toLowerCase()];
  if (!type) throw new Error(`contests: ${where} has the unknown contest type ${name}`);
  return type;
}

/** pkdex's own wording for a Super Contest Show effect. */
export function showLabel({ kind, seconds, percent, hypeBonus, groove }: SuperContestShowEffect): string {
  switch (kind) {
    case 'none': return 'No extra effect';
    case 'notes-not-judged': return `Missed notes are not judged for ${seconds} seconds`;
    case 'groove-held': return `Groove does not drop for ${seconds} seconds`;
    case 'dance-points-up': return `Dance points are ${percent}% higher for ${seconds} seconds`;
    case 'hype-up': return `Hype is ${hypeBonus} higher while groove is ${groove}`;
    case 'hype-from-groove': return 'Hype is 3 plus the groove level';
  }
}

export interface ContestInput {
  /** Move records, of which only the two ids are read. */
  moves: readonly { id: string; sourceIds: { pokeapi?: string } }[];
  moveContests: readonly (RawMoveContest & { id: number })[];
  types: readonly (RawContestType & { id: number })[];
  effects: readonly (RawContestEffect & { id: number })[];
  superEffects: readonly (RawSuperContestEffect & { id: number })[];
  combos: readonly RawContestCombo[];
  superCombos: readonly RawContestCombo[];
  spectacularMove: (moveId: string) => SpectacularMoveExtract | undefined;
  spectacularCombos: readonly SpectacularCombo[];
  show: readonly SuperContestShowRow[];
  spectacular?: readonly SpectacularEffectRow[];
}

function only<T>(values: readonly T[], where: string): T {
  if (values.length !== 1) throw new Error(`contests: ${where} has ${values.length} English texts`);
  return values[0]!;
}

/** The contest blocks of every move, and the tables of `contests.json`. */
export function buildContests(input: ContestInput) {
  const spectacular = input.spectacular ?? table;
  const byPokeapi = new Map(input.moves.flatMap(m => (m.sourceIds.pokeapi ? [[m.sourceIds.pokeapi, m.id] as const] : [])));
  const byName = new Map(input.moves.map(m => [squash(m.id), m.id]));
  const moveNamed = (name: string) => {
    const id = byName.get(squash(name));
    if (!id) throw new Error(`contests: ${name} is not a move`);
    return id;
  };

  const types = Object.fromEntries(input.types.map(t => {
    const id = contestType(t.name, `PokeAPI type ${t.id}`);
    const { name, flavor, color } = only(t.contesttypenames, t.name);
    return [id, { name, flavor: flavor.toLowerCase(), color: color.toLowerCase(), ...(SPECTACULAR_NAMES[id] ? { spectacularName: SPECTACULAR_NAMES[id] } : {}) }];
  }));
  const typeById = new Map(input.types.map(t => [t.id, contestType(t.name, `PokeAPI type ${t.id}`)]));

  const out: Record<string, MoveContests> = {};
  const moveByRow = new Map<number, string>();
  const entry = (id: string) => (out[id] ??= {});
  for (const row of input.moveContests) {
    const id = byPokeapi.get(row.name);
    if (!id) continue;
    moveByRow.set(row.id, id);
    const type = typeById.get(row.contest_type_id);
    if (!type) throw new Error(`contests: ${id} has contest type ${row.contest_type_id}`);
    if (row.contest_effect_id !== null) entry(id).contest = { type, effect: row.contest_effect_id };
    if (row.super_contest_effect_id !== null) entry(id).superContest = { type, effect: row.super_contest_effect_id };
  }
  for (const { id } of input.moves) {
    const page = input.spectacularMove(id);
    if (page) entry(id).contestSpectacular = { type: contestType(page.type, id), effect: spectacularEffect(page, spectacular) };
  }
  input.show.forEach((row, index) => {
    const hyped = row.effect.kind !== 'hype-from-groove';
    row.moves.forEach((names, hype) => {
      for (const name of names) {
        const block = entry(moveNamed(name));
        if (block.superContestShow) throw new Error(`contests: ${name} has two Super Contest Show effects`);
        block.superContestShow = { effect: index + 1, ...(hyped ? { hype: hype + 1 } : {}) };
      }
    });
  });

  addCombos(out, 'contest', input.combos.map(c => [moveByRow.get(c.first_move_id), moveByRow.get(c.second_move_id)]));
  addCombos(out, 'superContest', input.superCombos.map(c => [moveByRow.get(c.first_move_id), moveByRow.get(c.second_move_id)]));
  addCombos(out, 'contestSpectacular', input.spectacularCombos.flatMap(c => c.follows.map(f => [moveNamed(c.lead), moveNamed(f)])));

  const file = {
    systems: CONTEST_SYSTEMS,
    types,
    contestEffects: Object.fromEntries(input.effects.map(e => [e.id, {
      appeal: e.appeal, jam: e.jam,
      text: only(e.contesteffectflavortexts, `effect ${e.id}`).flavor_text,
      effect: only(e.contesteffecteffecttexts, `effect ${e.id}`).effect,
    }])),
    superContestEffects: Object.fromEntries(input.superEffects.map(e => [e.id, { appeal: e.appeal, text: only(e.supercontesteffectflavortexts, `super effect ${e.id}`).flavor_text }])),
    contestSpectacularEffects: Object.fromEntries(spectacular.map((r, i) => [i + 1, { appeal: r.appeal, jam: r.jam, text: r.spellings[0]! }])),
    superContestShowEffects: Object.fromEntries(input.show.map((r, i) => [i + 1, { ...r.effect, label: showLabel(r.effect) }])),
  };
  return { moves: out, file };
}

/** Puts each pair on the lead move's block. A move of a pair that lacks the block fails the build. */
function addCombos(moves: Record<string, MoveContests>, system: 'contest' | 'superContest' | 'contestSpectacular', pairs: readonly (readonly (string | undefined)[])[]) {
  const follows = new Map<string, Set<string>>();
  for (const [first, second] of pairs) {
    for (const id of [first, second]) {
      if (!id || !moves[id]?.[system]) throw new Error(`contests: ${String(id)} is in a ${system} combo and has no ${system} block`);
    }
    follows.set(first!, (follows.get(first!) ?? new Set()).add(second!));
  }
  for (const [id, set] of follows) moves[id]![system]!.combosInto = [...set].sort();
}
