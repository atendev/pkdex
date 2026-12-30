/** The Berry and contest tables of pokeemerald (Generation 3) and pokeplatinum (Generation 4), and the check of what ships against them. */
import { toId } from '../ids/toId';
import type { buildBerries } from '../build/berries';
import type { MoveContests } from '../build/contests';

export interface PretBerry {
  hours: number;
  yield: { min?: number; max: number };
  /** Percent of soil moisture lost each hour. Generation 4 only. */
  drain?: number;
  flavors: Record<string, number>;
  smoothness: number;
}

export interface PretContestMove {
  /** The engine's effect constant. */
  effect: string;
  type: string;
}

export interface PretContestData {
  berries: { e: Record<string, PretBerry>; pt: Record<string, PretBerry> };
  /** Both by move number. */
  contests: { e: Record<string, PretContestMove>; pt: Record<string, PretContestMove> };
}

const fail = (where: string, why: string): never => { throw new Error(`pret ${where}: ${why}`); };
const FLAVORS = ['spicy', 'dry', 'sweet', 'bitter', 'sour'] as const;
const PT_FLAVORS = ['spiciness', 'dryness', 'sweetness', 'bitterness', 'sourness'] as const;
const flavorsOf = (values: readonly number[]) => Object.fromEntries(FLAVORS.flatMap((f, i) => (values[i]! > 0 ? [[f, values[i]!]] : [])));

export function decodeEmeraldBerries(source: string): Record<string, PretBerry> {
  return Object.fromEntries([...source.matchAll(/\[ITEM_(\w+_BERRY) - FIRST_BERRY_INDEX\] =\s*\{(\s*\.name[\s\S]*?)\n {4}\}/g)].map(([, constant, body]) => {
    const num = (field: string) => Number(new RegExp(`\\.${field} = (\\d+)`).exec(body!)?.[1] ?? fail('pokeemerald src/berry.c', `${constant} has no ${field}`));
    return [toId(constant!.replaceAll('_', ' ')), { hours: num('stageDuration') * 4, yield: { min: num('minYield'), max: num('maxYield') }, flavors: flavorsOf(FLAVORS.map(num)), smoothness: num('smoothness') }];
  }));
}

export function decodeEmeraldContests(source: string, moveNumbers: ReadonlyMap<string, number>): Record<string, PretContestMove> {
  return Object.fromEntries([...source.matchAll(/\[(MOVE_\w+)\] =\s*\{\s*\.effect = CONTEST_EFFECT_(\w+),\s*\.contestCategory = CONTEST_CATEGORY_(\w+),/g)]
    .filter(([, move]) => move !== 'MOVE_NONE')
    .map(([, move, effect, type]) => [moveNumbers.get(move!) ?? fail('pokeemerald contest_moves.h', `${move} has no number`), { effect: effect!, type: type!.toLowerCase() }]));
}

/** `files` is every file of the pokeplatinum checkout the extract reads. */
export function decodePlatinum(files: ReadonlyArray<readonly [path: string, text: string]>, moveList: string): { berries: Record<string, PretBerry>; contests: Record<string, PretContestMove> } {
  const berries: Record<string, PretBerry> = {};
  const contests: Record<string, PretContestMove> = {};
  // generated/moves.txt lists the constants in move number order; a move's folder is its constant in lower case.
  const numberOf = new Map(moveList.split('\n').map((constant, n) => [constant.trim().replace('MOVE_', '').toLowerCase(), n]));
  for (const [path, text] of files) {
    const berry = /^res\/items\/data\/(\w+_berry)\.json$/.exec(path)?.[1];
    if (berry) {
      const d = (JSON.parse(text) as { berryData: Record<string, number> }).berryData;
      const num = (field: string): number => d[field] ?? fail(`pokeplatinum ${path}`, `has no ${field}`);
      berries[toId(berry.replaceAll('_', ' '))] = {
        hours: num('stageDuration') * 4, yield: { max: num('baseYield') * 5 }, drain: num('moistureDrainRate'), flavors: flavorsOf(PT_FLAVORS.map(num)), smoothness: num('smoothness'),
      };
      continue;
    }
    const move = /^res\/moves\/(\w+)\/data\.json$/.exec(path)?.[1];
    const contest = move ? (JSON.parse(text) as { contest?: { effect: string; type: string } }).contest : undefined;
    if (contest && move !== 'none') contests[numberOf.get(move!) ?? fail(`pokeplatinum ${path}`, 'is not in generated/moves.txt')] = { effect: contest.effect.replace('CONTEST_EFFECT_', ''), type: contest.type.replace('CONTEST_TYPE_', '').toLowerCase() };
  }
  return { berries, contests };
}

/** pret is the games' own data, so a value that differs from it stops the build. */
export function checkPretBerries(pret: PretContestData, berries: ReturnType<typeof buildBerries>): void {
  for (const [group, table] of [['emerald', pret.berries.e], ['platinum', pret.berries.pt]] as const) {
    for (const [id, expected] of Object.entries(table)) {
      // A fixture build ships only some items.
      if (!berries[id]) continue;
      const growth = berries[id].growth?.find(r => r.versionGroups.includes(group));
      const taste = berries[id].taste?.find(r => r.versionGroups.includes(group));
      const got = {
        hours: growth?.hours,
        yield: expected.yield.min === undefined ? { max: (growth?.yield as { max?: number } | undefined)?.max } : growth?.yield,
        ...(expected.drain === undefined ? {} : { drain: (growth?.soilDrying as { percent?: number } | undefined)?.percent }),
        flavors: taste?.flavors,
        smoothness: taste?.smoothness,
      };
      if (!Bun.deepEquals(got, expected)) fail(`berry check, ${id} in ${group}`, `ships ${JSON.stringify(got)}, the game has ${JSON.stringify(expected)}`);
    }
  }
}

/** Type must agree, and each engine effect constant must stand for exactly one shipped effect number. */
export function checkPretContests(pret: PretContestData, moves: ReadonlyArray<{ id: string; num: number }>, built: Readonly<Record<string, MoveContests>>): void {
  // XD's Shadow moves reuse national numbers and have no contest block.
  const byNum = new Map(moves.filter(m => built[m.id]).map(m => [String(m.num), m.id]));
  const check = (where: string, block: 'contest' | 'superContest', table: Record<string, PretContestMove>, idOf: (key: string) => string | undefined) => {
    const numberOf = new Map<string, number>();
    const constantOf = new Map<number, string>();
    let compared = 0;
    for (const [key, expected] of Object.entries(table)) {
      const id = idOf(key);
      const got = id === undefined ? undefined : built[id]?.[block];
      if (!got) continue;
      compared++;
      if (got.type !== expected.type) fail(where, `${id} ships type ${got.type}, the game has ${expected.type}`);
      if ((numberOf.get(expected.effect) ?? got.effect) !== got.effect || (constantOf.get(got.effect) ?? expected.effect) !== expected.effect) {
        fail(where, `${id} ships effect ${got.effect}, which does not pair one to one with ${expected.effect}`);
      }
      numberOf.set(expected.effect, got.effect);
      constantOf.set(got.effect, expected.effect);
    }
    const shipped = Object.values(built).filter(c => c[block]).length;
    if (compared !== shipped) fail(where, `covers ${compared} of the ${shipped} moves that ship ${block}`);
  };
  check('contest check, Generation 3', 'contest', pret.contests.e, key => byNum.get(key));
  check('contest check, Generation 4', 'superContest', pret.contests.pt, key => byNum.get(key));
}
