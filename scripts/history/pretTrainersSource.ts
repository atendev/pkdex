/**
 * pret's trainer tables for Generations 1 to 4 (ADR 0005, the trainer tables update). Numbers and join keys only: a trainer's name and speech are never read.
 * The join keys are the decompilation's constants for classes, species, moves and items.
 */

import { execFile } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { dateOf, sortKeys, sourceAdapter, type Fetched } from '../pipeline/adapter';
import type { SourceCache } from '../pipeline/cache';
import { sha256 } from '../pipeline/hash';

const execFileAsync = promisify(execFile);

export const PRET_TRAINER_REPOS = ['pokered', 'pokeyellow', 'pokegold', 'pokecrystal', 'pokeruby', 'pokeemerald', 'pokefirered', 'pokediamond', 'pokeplatinum', 'pokeheartgold'] as const;
export type PretTrainerRepo = (typeof PRET_TRAINER_REPOS)[number];

export const PRET_TRAINER_GAMES: Readonly<Record<PretTrainerRepo, readonly string[]>> = {
  pokered: ['red', 'blue'], pokeyellow: ['yellow'], pokegold: ['gold', 'silver'], pokecrystal: ['crystal'], pokeruby: ['ruby', 'sapphire'],
  pokeemerald: ['emerald'], pokefirered: ['firered', 'leafgreen'], pokediamond: ['diamond', 'pearl'], pokeplatinum: ['platinum'], pokeheartgold: ['heartgold', 'soulsilver'],
};

export const PRET_TRAINER_PINS: Readonly<Record<PretTrainerRepo, string>> = {
  pokered: 'fb444ff0ae97dd6f020243b053e8ac42eb5878a5',
  pokeyellow: '30b5c7d30456ec4af493b3a4b5d1bb870472b1fa',
  pokegold: 'd82abcc4064b6b6718eb6f6cd9b837217815adc3',
  pokecrystal: 'cd787f948bdf0d9b3ecf63912e98511fe5c96d66',
  pokeruby: '5784633ce4ef7ade1a7f2d2d0c288e3d5e6cdd7f',
  pokeemerald: 'd2e25d26edb99e4341377c8c42af1c41e452a635',
  pokefirered: 'ce6406d8c2eaf46d543c8a2606de0c3cb1951982',
  pokediamond: 'b623abef1b4dfe204ca50aab42447ac00c134290',
  pokeplatinum: 'e57ce1b02786345c7f8f21adde44befb5820a96d',
  pokeheartgold: '8b64f1e27998b3fd16611f1b8a2c31e0fc5796fa',
};

const RB_PATHS = ['/data/trainers/parties.asm', '/constants/battle_constants.asm'];
const GS_PATHS = ['/data/trainers/parties.asm', '/data/trainers/party_pointers.asm', '/data/trainers/dvs.asm', '/data/trainers/attributes.asm'];
const GEN3_PATHS = ['/src/data/trainers.h', '/src/data/trainer_parties.h'];

export const PRET_TRAINER_PATHS: Readonly<Record<PretTrainerRepo, readonly string[]>> = {
  pokered: RB_PATHS,
  pokeyellow: RB_PATHS,
  pokegold: GS_PATHS,
  pokecrystal: GS_PATHS,
  pokeruby: ['/src/data/trainers_en.h', '/src/data/trainer_parties.h'],
  pokeemerald: GEN3_PATHS,
  pokefirered: GEN3_PATHS,
  pokediamond: ['/files/poketool/trainer/trdata.json'],
  pokeplatinum: ['/res/trainers/data/*.json'],
  pokeheartgold: ['/files/poketool/trainer/trainers.json'],
};

export interface PretMon {
  /** The species constant without its prefix, such as `NIDORAN_F`. */
  species: string;
  form?: number;
  level: number;
  item?: string;
  /** Absent where the game picks the moves from the level. */
  moves?: string[];
  /** One value for all six stats, 0 to 31. Generations 3 and 4. */
  iv?: number;
  /** Generations 1 and 2, 0 to 15. */
  dvs?: { atk: number; def: number; spe: number; spc: number };
}

export interface PretTrainer {
  /** The trainer's constant, or its place in the table. It only names the row in a report. */
  id: string;
  class: string;
  /** Absent where the table has no flag. */
  double?: boolean;
  items: string[];
  /** pkdex's words for the AI flags the engine names. */
  ai: string[];
  party: PretMon[];
}

export type PretTrainerData = Record<PretTrainerRepo, { filesSha256: string; trainers: PretTrainer[] }>;

type Files = Readonly<Record<string, string>>;

const fail = (where: string, why: string): never => { throw new Error(`pret trainers ${where}: ${why}`); };
const file = (files: Files, path: string): string => files[path] ?? fail(path, 'is missing');
const code = (line: string): string => line.split(';')[0]!.trim();
const bare = (constant: string, prefix: string): string => constant.trim().replace(new RegExp(`^${prefix}_`), '');
const named = (constants: readonly string[], prefix: string): string[] => constants.map(c => bare(c, prefix)).filter(c => c !== 'NONE' && c !== 'NO_ITEM' && c !== 'NO_MOVE' && c !== '0' && c !== '');

const number = (text: string, where: string): number => (/^\d+$/.test(text.trim()) ? Number(text) : fail(where, `${JSON.stringify(text)} is not a number`));

/** Red, Blue and Yellow. Every trainer has the same DVs, which the party code sets. */
export function decodeGen1(files: Files): PretTrainer[] {
  const constants = file(files, 'constants/battle_constants.asm');
  const equ = (name: string) => {
    const hex = new RegExp(`DEF ${name}\\s+EQU \\$([0-9A-Fa-f]{2})`).exec(constants)?.[1];
    return hex ? Number.parseInt(hex, 16) : fail('constants/battle_constants.asm', `has no ${name}`);
  };
  const [attackDefense, speedSpecial] = [equ('ATKDEFDV_TRAINER'), equ('SPDSPCDV_TRAINER')];
  const dvs = { atk: attackDefense >> 4, def: attackDefense & 15, spe: speedSpecial >> 4, spc: speedSpecial & 15 };
  const out: PretTrainer[] = [];
  let group: string | undefined;
  let row = 0;
  for (const raw of file(files, 'data/trainers/parties.asm').split('\n')) {
    const line = code(raw);
    const label = /^(\w+)Data:$/.exec(line);
    if (label) {
      group = label[1]!;
      row = 0;
      continue;
    }
    const data = /^db\s+(.+)$/.exec(line);
    if (!data || !group) continue;
    const values = data[1]!.split(',').map(v => v.trim());
    if (values.pop() !== '0') fail(`${group}Data`, 'has a row without an end');
    const party: PretMon[] = [];
    if (values[0] === '$FF') {
      for (let i = 1; i < values.length; i += 2) party.push({ species: values[i + 1]!, level: number(values[i]!, group), dvs });
    } else {
      const level = number(values[0]!, group);
      party.push(...values.slice(1).map(species => ({ species, level, dvs })));
    }
    out.push({ id: `${group}-${++row}`, class: group, items: [], ai: [], party });
  }
  return out;
}

const GEN2_AI: Readonly<Record<string, string>> = {
  AI_BASIC: 'basic', AI_SETUP: 'setup-first-turn', AI_TYPES: 'type-matchup', AI_OFFENSIVE: 'offensive', AI_SMART: 'smart', AI_OPPORTUNIST: 'opportunist', AI_AGGRESSIVE: 'aggressive', AI_CAUTIOUS: 'cautious', AI_STATUS: 'status', AI_RISKY: 'risky',
};

/** Gold, Silver and Crystal. DVs, used items and AI flags belong to the class, in the order of the party pointers. */
export function decodeGen2(files: Files): PretTrainer[] {
  const classes = [...file(files, 'data/trainers/party_pointers.asm').matchAll(/^\s*dw (\w+)Group$/gm)].map(m => m[1]!);
  const dvs = file(files, 'data/trainers/dvs.asm').split('\n').flatMap(raw => {
    const m = /^\s*dn\s+(\d+),\s*(\d+),\s*(\d+),\s*(\d+)/.exec(raw);
    return m ? [{ atk: Number(m[1]), def: Number(m[2]), spe: Number(m[3]), spc: Number(m[4]) }] : [];
  });
  const attributes = file(files, 'data/trainers/attributes.asm').split('\n').map(code);
  const items = attributes.flatMap(line => /^db\s+(\w+),\s*(\w+) ; items$/.test(line) ? [] : /^db\s+([A-Z_0-9]+),\s*([A-Z_0-9]+)$/.exec(line)?.slice(1) ? [named(line.replace(/^db\s+/, '').split(','), 'ITEM')] : []);
  const ai = attributes.filter(line => /^dw\s+.*\bAI_/.test(line) || /^dw\s+NO_AI\b/.test(line)).map(line => line.replace(/^dw\s+/, '').split('|').map(f => f.trim()).filter(f => f !== 'NO_AI').map(f => GEN2_AI[f] ?? fail('attributes.asm', `unknown AI flag ${f}`)));
  for (const [what, rows] of [['dvs', dvs], ['items', items], ['AI flags', ai]] as const) if (rows.length !== classes.length) fail('data/trainers', `has ${rows.length} rows of ${what} for ${classes.length} classes`);
  const out: PretTrainer[] = [];
  let at = -1;
  let type: string | undefined;
  let party: PretMon[] = [];
  let row = 0;
  for (const raw of file(files, 'data/trainers/parties.asm').split('\n')) {
    const line = code(raw.replace(/"[^"]*"/, '""'));
    const label = /^(\w+)Group:$/.exec(line);
    if (label) {
      at = classes.indexOf(label[1]!);
      if (at < 0) fail('parties.asm', `${label[1]} is no class of the pointers`);
      row = 0;
      continue;
    }
    if (at < 0) continue;
    const head = /^db\s+""\s*,\s*TRAINERTYPE_(\w+)$/.exec(line);
    if (head) {
      type = head[1]!;
      party = [];
      continue;
    }
    if (!type) continue;
    if (/^db\s+-1$/.test(line)) {
      out.push({ id: `${classes[at]}-${++row}`, class: classes[at]!, items: items[at]!, ai: ai[at]!, party });
      type = undefined;
      continue;
    }
    const data = /^db\s+(.+)$/.exec(line);
    if (!data) continue;
    const values = data[1]!.split(',').map(v => v.trim());
    const level = number(values[0]!, classes[at]!);
    const held = type.startsWith('ITEM') && values[2] !== 'NO_ITEM' ? values[2] : undefined;
    const moves = type === 'MOVES' ? values.slice(2) : type === 'ITEM_MOVES' ? values.slice(3) : undefined;
    party.push({ species: values[1]!, level, ...(held && { item: held }), ...(moves && { moves: named(moves, 'MOVE') }), dvs: dvs[at]! });
  }
  return out;
}

/** The AI bits of Generation 3, the lowest first. */
const GEN3_AI = ['check-bad-move', 'try-to-faint', 'check-viability', 'setup-first-turn', 'risky', 'prefer-power-extremes', 'prefer-baton-pass', 'double-battle', 'hp-aware', 'try-sunny-day-start'];
const GEN3_AI_NAMES: Readonly<Record<string, string>> = {
  CHECK_BAD_MOVE: 'check-bad-move', TRY_TO_FAINT: 'try-to-faint', CHECK_VIABILITY: 'check-viability', SETUP_FIRST_TURN: 'setup-first-turn', RISKY: 'risky', PREFER_POWER_EXTREMES: 'prefer-power-extremes',
  PREFER_BATON_PASS: 'prefer-baton-pass', DOUBLE_BATTLE: 'double-battle', HP_AWARE: 'hp-aware', TRY_SUNNY_DAY_START: 'try-sunny-day-start',
};
const bits = (value: number, names: readonly string[], where: string): string[] => {
  if (value >= 2 ** names.length) return fail(where, `AI flags ${value} set a bit with no name`);
  return names.filter((_, i) => value & (1 << i));
};

const gen3Ai = (text: string, where: string): string[] => {
  const trimmed = text.trim();
  if (/^(0x[0-9a-fA-F]+|\d+)$/.test(trimmed)) return bits(Number(trimmed), GEN3_AI, where);
  return trimmed.split('|').map(t => GEN3_AI_NAMES[bare(t, 'AI_SCRIPT')] ?? fail(where, `unknown AI flag ${t}`));
};

/** `{...}` blocks and their fields, one level of braces inside. pokeruby lists a member's moves without braces. */
const initializers = (text: string): Map<string, string>[] =>
  [...text.matchAll(/\{((?:[^{}]|\{[^{}]*\})*)\}/g)].map(m => new Map([...m[1]!.matchAll(/\.(\w+)\s*=\s*(\{[^{}]*\}|MOVE_\w+(?:[ \t]*,[ \t]*MOVE_\w+)*|[^,\n]+)/g)].map(f => [f[1]!, f[2]!.trim()])));

const list = (text: string | undefined): string[] => (text ?? '').replace(/^\{|\}$/g, '').split(',').map(s => s.trim()).filter(Boolean);

/** Ruby, Sapphire, Emerald, FireRed and LeafGreen. The game gives each stat `iv * 31 / 255`. */
export function decodeGen3(trainers: string, parties: string): PretTrainer[] {
  const stripped = parties.replace(/\/\/.*$/gm, '');
  const byName = new Map(stripped.split(/(?=\b(?:static )?const struct )/).flatMap(chunk => {
    const name = /struct \w+ (\w+)\[\]\s*=/.exec(chunk)?.[1];
    return name ? [[name, initializers(chunk.slice(chunk.indexOf('=') + 1).trim().replace(/^\{/, '').replace(/\};\s*$/, ''))] as const] : [];
  }));
  const parts = trainers.replace(/\/\/.*$/gm, '').split(/\n\s*\[(TRAINER_\w+)\]\s*=/);
  const out: PretTrainer[] = [];
  // pokeruby lists its trainers without their constants.
  const entries: [string, string][] = parts.length > 1
    ? Array.from({ length: (parts.length - 1) / 2 }, (_, i) => [parts[2 * i + 1]!, parts[2 * i + 2]!])
    : trainers.replace(/\/\/.*$/gm, '').split(/(?=\.trainerClass\s*=)/).slice(1).map((block, i) => [`#${i + 1}`, block]);
  for (const [id, block] of entries) {
    const cls = /\.trainerClass\s*=\s*TRAINER_CLASS_(\w+)/.exec(block)?.[1];
    const partyName = /\b((?:sParty|gTrainerParty)_\w+)/.exec(block)?.[1];
    if (!cls || !partyName) continue;
    const members = byName.get(partyName) ?? fail(id, `has no party ${partyName}`);
    const party = members.map((m): PretMon => {
      const species = m.get('species') ?? fail(partyName, 'a member has no species');
      const item = m.get('heldItem') && named([m.get('heldItem')!], 'ITEM')[0];
      const moves = m.has('moves') ? named(list(m.get('moves')), 'MOVE') : undefined;
      return { species: bare(species, 'SPECIES'), level: number(m.get('lvl') ?? m.get('level') ?? '', partyName), ...(item && { item }), ...(moves && { moves }), iv: Math.floor((number(m.get('iv') ?? '0', partyName) * 31) / 255) };
    });
    out.push({
      id: id.replace(/^TRAINER_/, ''),
      class: cls,
      double: /\.doubleBattle\s*=\s*TRUE/.test(block),
      items: named(list(/\.items\s*=\s*(\{[^}]*\})/.exec(block)?.[1]), 'ITEM'),
      ai: gen3Ai(/\.aiFlags\s*=\s*([^\n]+?),?\s*\n/.exec(block)?.[1] ?? '0', id),
      party,
    });
  }
  return out;
}

/** The AI bits of Generation 4, the lowest first. */
const GEN4_AI = ['basic', 'evaluate-attack', 'expert', 'setup-first-turn', 'risky', 'prefer-power-extremes', 'prefer-baton-pass', 'tag-strategy', 'check-hp', 'weather', 'harassment'];
const GEN4_AI_NAMES: Readonly<Record<string, string>> = {
  BASIC: 'basic', EVAL_ATTACK: 'evaluate-attack', EXPERT: 'expert', SETUP_FIRST_TURN: 'setup-first-turn', RISKY: 'risky', PRIORITIZE_EXTREMES: 'prefer-power-extremes', DAMAGE_PRIORITY: 'prefer-power-extremes', BATON_PASS: 'prefer-baton-pass',
  TAG_STRATEGY: 'tag-strategy', CHECK_HP: 'check-hp', WEATHER: 'weather', HARRASSMENT: 'harassment',
};

interface Gen4Member { species: string; form?: number; level: number; item?: string | null; moves?: (string | null)[]; iv_scale?: number; difficulty?: number }
interface Gen4Trainer { index?: number; class: string; items?: (string | null)[]; ai_flags?: number | string[]; double_battle?: boolean | number; doubleBattle?: number; double?: number; party: Gen4Member[] }

/** Diamond, Pearl, Platinum, HeartGold and SoulSilver. The game gives each stat `difficulty * 31 / 255`. */
export function decodeGen4(rows: readonly (readonly [id: string, row: Gen4Trainer])[]): PretTrainer[] {
  return rows.filter(([, row]) => row.party.length > 0).map(([id, row]): PretTrainer => ({
    id,
    class: row.class.replace(/^TRAINER_?CLASS_/, ''),
    double: Boolean(row.double_battle ?? row.doubleBattle ?? row.double),
    items: named((row.items ?? []).filter(i => i !== null), 'ITEM'),
    ai: typeof row.ai_flags === 'number' ? bits(row.ai_flags, GEN4_AI, id) : (row.ai_flags ?? []).map(f => GEN4_AI_NAMES[bare(f, 'AI_FLAG')] ?? fail(id, `unknown AI flag ${f}`)),
    party: row.party.map((m): PretMon => {
      const item = m.item && named([m.item], 'ITEM')[0];
      const moves = m.moves && named(m.moves.filter(x => x !== null), 'MOVE');
      const scale = m.iv_scale ?? m.difficulty ?? fail(id, 'a member has no IV scale');
      return { species: bare(m.species, 'SPECIES'), ...(m.form && { form: m.form }), level: m.level, ...(item && { item }), ...(moves?.length && { moves }), iv: Math.floor((scale * 31) / 255) };
    }),
  }));
}

/** The rows of a `trdata.json` or `trainers.json`: an array, or an object holding one. */
const rowsOf = (text: string, where: string): (readonly [string, Gen4Trainer])[] => {
  const json = JSON.parse(text) as unknown;
  const rows = Array.isArray(json) ? json : Object.values(json as object).find(Array.isArray) ?? fail(where, 'holds no list');
  return (rows as Gen4Trainer[]).map((row, i) => [`#${row.index ?? i}`, row] as const);
};

export function decodeRepo(repo: PretTrainerRepo, files: Files): PretTrainer[] {
  switch (repo) {
    case 'pokered':
    case 'pokeyellow': return decodeGen1(files);
    case 'pokegold':
    case 'pokecrystal': return decodeGen2(files);
    case 'pokeruby': return decodeGen3(file(files, 'src/data/trainers_en.h'), file(files, 'src/data/trainer_parties.h'));
    case 'pokeemerald':
    case 'pokefirered': return decodeGen3(file(files, 'src/data/trainers.h'), file(files, 'src/data/trainer_parties.h'));
    case 'pokediamond': return decodeGen4(rowsOf(file(files, 'files/poketool/trainer/trdata.json'), repo));
    case 'pokeheartgold': return decodeGen4(rowsOf(file(files, 'files/poketool/trainer/trainers.json'), repo));
    case 'pokeplatinum': return decodeGen4(Object.keys(files).sort().map(path => [path.replace(/^.*\/|\.json$/g, ''), JSON.parse(files[path]!) as Gen4Trainer] as const));
  }
}

async function walk(dir: string, base = ''): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(join(dir, base), { withFileTypes: true })) {
    if (entry.name === '.git') continue;
    const rel = base ? `${base}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...(await walk(dir, rel)));
    else if (entry.isFile()) out.push(rel);
  }
  return out;
}

async function cloneRepo(repo: PretTrainerRepo): Promise<PretTrainerData[PretTrainerRepo]> {
  const dir = await mkdtemp(join(tmpdir(), `pkdex-pret-trainers-${repo}-`));
  try {
    const git = async (...args: string[]) => (await execFileAsync('git', ['-C', dir, ...args], { maxBuffer: 256 * 1024 * 1024 })).stdout;
    await git('init', '--quiet');
    await git('remote', 'add', 'origin', `https://github.com/pret/${repo}.git`);
    await git('sparse-checkout', 'set', '--no-cone', ...PRET_TRAINER_PATHS[repo]);
    await git('fetch', '--quiet', '--depth', '1', '--filter=blob:none', 'origin', PRET_TRAINER_PINS[repo]);
    await git('checkout', '--quiet', '--detach', PRET_TRAINER_PINS[repo]);
    const files: Record<string, string> = {};
    for (const rel of (await walk(dir)).sort()) files[rel] = await readFile(join(dir, rel), 'utf8');
    return { filesSha256: sha256(Object.entries(files).map(([path, text]) => `${path}\t${sha256(text)}`).join('\n')), trainers: decodeRepo(repo, files) };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export async function clonePretTrainers(): Promise<PretTrainerData> {
  return Object.fromEntries(await Promise.all(PRET_TRAINER_REPOS.map(async repo => [repo, await cloneRepo(repo)] as const))) as PretTrainerData;
}

const CACHE_KEY = `git sparse ${PRET_TRAINER_REPOS.map(repo => `${repo}@${PRET_TRAINER_PINS[repo]}`).join(' ')} v2`;

export async function fetchPretTrainers(deps: { cache: SourceCache; fetch?: () => Promise<PretTrainerData> }): Promise<{ value: PretTrainerData; fetchedAt: string }> {
  const entry = await deps.cache.get('prettrainers', 'extract', CACHE_KEY, null, async () => JSON.stringify(await (deps.fetch ?? clonePretTrainers)()));
  return { value: JSON.parse(entry.body) as PretTrainerData, fetchedAt: entry.fetchedAt };
}

export const pretTrainersAdapter = sourceAdapter({
  refresh: 'prettrainers',
  seed: 'rawPretTrainers',
  fixture: 'prettrainers',
  fetch: cache => fetchPretTrainers({ cache }),
  check(value: PretTrainerData) {
    for (const repo of PRET_TRAINER_REPOS) if (!value[repo]?.trainers.length) throw new Error(`pret trainers cache holds no ${repo} rows`);
  },
  record: ({ value, fetchedAt }: Fetched<PretTrainerData>) => ({
    fetched: dateOf(fetchedAt),
    license: { spdx: 'none', note: 'No licence file in the root of any of the ten repositories at the pins. Only numeric facts and join keys are read.' },
    repos: sortKeys(Object.fromEntries(PRET_TRAINER_REPOS.map(repo => [repo, { repo: `https://github.com/pret/${repo}.git`, commit: PRET_TRAINER_PINS[repo], filesSha256: value[repo].filesSha256 }]))),
  }),
});
