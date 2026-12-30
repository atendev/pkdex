/**
 * Decodes PKHeX's Tera raid, Max Raid den, Max Lair and event outbreak files, with the few numbers its code holds (ticket 020, ADR 0005): pool totals, den places, den level
 * caps and the Crystal dens. Only numbers, flags and enum values are kept, and nothing is read from a comment. A value or field the decoder does not know fails.
 * An event index and the running minimums of the weights are read past and never stored.
 */
import type { RaidKind } from '../../src/records';
import { toId } from '../ids/toId';

export type RaidStat = 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe';
export interface PkhexRaidRow {
  /** pkdex game id. */
  game: string;
  kind: RaidKind;
  species: number;
  form: number;
  map?: 'paldea' | 'kitakami' | 'blueberry';
  /** PKHeX location numbers. */
  locations?: number[];
  minStars?: number;
  maxStars?: number;
  minLevel: number;
  maxLevel: number;
  teraType?: string;
  gender?: 'M' | 'F' | 'N';
  nature?: string;
  abilitySlot?: '0' | '1' | 'H';
  moves?: number[];
  ivs?: { perfect: number } | Partial<Record<RaidStat, number>>;
  shiny?: 'never' | 'always';
  scale?: { min: number; max: number };
  dynamaxLevel?: number;
  gigantamax?: true;
  weights?: { stage?: number; weight: number; total: number }[];
}

export interface PkhexOutbreakRow {
  species: number;
  form: number;
  minLevel: number;
  maxLevel: number;
  locations: number[];
  gender?: 'M' | 'F' | 'N';
  ribbon?: string;
  weather?: string[];
  shiny?: 'always';
  scale?: { min: number; max: number };
}

export const PKHEX_RAID_PKL = [
  'Gen8/encounter_sw_nest', 'Gen8/encounter_sh_nest', 'Gen8/encounter_sw_dist', 'Gen8/encounter_sh_dist', 'Gen8/encounter_swsh_underground',
  'Gen9/encounter_gem_paldea', 'Gen9/encounter_gem_kitakami', 'Gen9/encounter_gem_blueberry', 'Gen9/encounter_dist_paldea', 'Gen9/encounter_might_paldea',
  'Gen9/encounter_outbreak_paldea',
].map(name => `PKHeX.Core/Resources/legality/wild/${name}.pkl`);
export const PKHEX_RAID_CODE = [
  'PKHeX.Core/Legality/Encounters/Data/Gen8/Encounters8Nest.cs',
  'PKHeX.Core/Legality/Encounters/Templates/Gen8/EncounterStatic8N.cs',
  'PKHeX.Core/Legality/Encounters/Templates/Gen8/EncounterStatic8U.cs',
  'PKHeX.Core/Legality/Encounters/Templates/Gen9/EncounterTera9.cs',
  'PKHeX.Core/Ribbons/RibbonIndex.cs',
];

const NATURES = ['hardy', 'lonely', 'brave', 'adamant', 'naughty', 'bold', 'docile', 'relaxed', 'impish', 'lax', 'timid', 'hasty', 'serious', 'jolly', 'naive', 'modest', 'mild', 'quiet', 'bashful', 'rash', 'calm', 'gentle', 'sassy', 'careful', 'quirky'];
/** `GemType` from 2 up. */
const TERA_TYPES = ['normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel', 'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark', 'fairy'];
const TERA_RANDOM = 1;
const TERA_STELLAR = 101;
/** `AreaWeather9` by bit. */
const WEATHER = ['normal', 'overcast', 'raining', 'thunderstorm', 'mist', 'snowing', 'snowstorm', 'sandstorm'];
/** `IndividualValueSet`'s order: Speed comes fourth. -1 leaves a stat random. */
const IV_ORDER: readonly RaidStat[] = ['hp', 'atk', 'def', 'spe', 'spa', 'spd'];
/** `SizeType9` XS to XL as ranges. 0 is random and 6 the fixed value. */
const SIZES: Readonly<Record<number, [number, number]>> = { 1: [0, 15], 2: [16, 47], 3: [48, 207], 4: [208, 239], 5: [240, 255] };
const SWSH = ['sword', 'shield'];
const SV = ['scarlet', 'violet'];
const NO_RIBBON = 255;

const fail = (where: string, why: string): never => { throw new Error(`PKHeX raid ${where}: ${why}`); };

/** Source code without comments. */
const bare = (source: string): string => source.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
const found = (source: string, pattern: RegExp, where: string): RegExpMatchArray => bare(source).match(pattern) ?? fail(where, 'is not where it was');
const numbers = (list: string): number[] => list.split(',').map(s => s.trim()).filter(Boolean).map(s => (/^-?\d+$/.test(s) ? Number(s) : fail('list', `holds "${s}"`)));

function switchArms(body: string, arm: RegExp, where: string): RegExpMatchArray[] {
  const out: RegExpMatchArray[] = [];
  for (const line of body.split('\n').map(s => s.trim()).filter(Boolean)) {
    if (/^_ => (\[\]|0),$/.test(line)) continue;
    out.push(line.match(arm) ?? fail(where, `has the arm "${line}"`));
  }
  return out.length > 0 ? out : fail(where, 'has no arms');
}

/** Den number to the location numbers of its den. */
function nestLocations(source: string): Map<number, number[]> {
  const [, body] = found(source, /GetNestLocations\(byte nestIndex\) => nestIndex switch\s*\{([\s\S]*?)\};/, 'GetNestLocations');
  return new Map(switchArms(body!, /^(\d+) => \[([\d,\s]*)\],$/, 'GetNestLocations').map(m => [Number(m[1]), numbers(m[2]!)]));
}

/** Pool total by star. */
function rateTotals(source: string, name: string): Map<number, number> {
  const [, body] = found(source, new RegExp(`short ${name}\\(int star\\) => star switch\\s*\\{([\\s\\S]*?)\\};`), name);
  return new Map(switchArms(body!, /^(\d+) => (\d+),$/, name).map(m => [Number(m[1]), Number(m[2])]));
}

function ribbonIds(source: string): string[] {
  const [, body] = found(source, /enum RibbonIndex : byte\s*\{([\s\S]*?)\}/, 'RibbonIndex');
  return body!.split(',').map(s => s.trim()).filter(Boolean).map(name => {
    if (!/^[A-Za-z0-9_]+$/.test(name)) fail('RibbonIndex', `has the member "${name}"`);
    const words = toId(name.replace(/(?<=[a-z0-9])(?=[A-Z])/g, ' '));
    return words.startsWith('mark-') ? `${words.slice(5)}-mark` : `${words}-ribbon`;
  });
}

interface Bytes {
  at(i: number): number;
  u16(i: number): number;
  data: Uint8Array;
  where: string;
}

function records(data: Uint8Array, size: number, file: string): Bytes[] {
  if (data.length === 0 || data.length % size !== 0) return fail(file, `is ${data.length} bytes, not rows of ${size}`);
  return Array.from({ length: data.length / size }, (_, n) => {
    const row = data.subarray(n * size, (n + 1) * size);
    return { data: row, where: `${file}[${n}]`, at: (i: number) => row[i]!, u16: (i: number) => row[i]! | (row[i + 1]! << 8) };
  });
}

function species(b: Bytes): { species: number; form: number } {
  const num = b.u16(0);
  if (num < 1 || num > 1025) return fail(b.where, `names species ${num}`);
  return { species: num, form: b.at(2) };
}

/** 0 male, 1 female, 2 genderless, 255 random. */
function gender(value: number, where: string): { gender?: 'M' | 'F' | 'N' } {
  if (value === 255) return {};
  return { gender: (['M', 'F', 'N'] as const)[value] ?? fail(where, `has gender ${value}`) };
}

/** `AbilityPermission`: -1 any with the hidden one and 0 any regular one leave the slot open. */
function ability(value: number, where: string, codes: Readonly<Record<number, '0' | '1' | 'H' | null>>): { abilitySlot?: '0' | '1' | 'H' } {
  const slot = Object.hasOwn(codes, value) ? codes[value]! : fail(where, `has ability ${value}`);
  return slot ? { abilitySlot: slot } : {};
}
const SWSH_ABILITY = { 255: null, 0: null, 1: '0', 2: '1', 4: 'H' } as const;
const SV_ABILITY = { 0: null, 1: null, 2: '0', 3: '1', 4: 'H' } as const;

const moves = (b: Bytes, from: number): { moves?: number[] } => {
  const list = [0, 2, 4, 6].map(i => b.u16(from + i)).filter(m => m !== 0);
  return list.length > 0 ? { moves: list } : {};
};
const perfect = (count: number): { ivs?: { perfect: number } } => (count > 0 ? { ivs: { perfect: count } } : {});
const gigantamax = (value: number): { gigantamax?: true } => (value ? { gigantamax: true } : {});
const shiny = (value: number, where: string): { shiny?: 'never' | 'always' } => {
  if (value === 0) return {};
  return { shiny: (['never', 'always'] as const)[value - 1] ?? fail(where, `has shiny ${value}`) };
};
const fixedIvs = (values: readonly number[], where: string): Partial<Record<RaidStat, number>> => {
  if (values.some(v => v < -1 || v > 31)) fail(where, `has IVs ${values.join(',')}`);
  return Object.fromEntries(IV_ORDER.flatMap((stat, i) => (values[i] === -1 ? [] : [[stat, values[i]!]])));
};

function teraType(value: number, where: string): { teraType?: string } {
  if (value === TERA_RANDOM) return {};
  if (value === TERA_STELLAR) return { teraType: 'stellar' };
  return { teraType: TERA_TYPES[value - 2] ?? fail(where, `has Tera type ${value}`) };
}

function dens(data: Uint8Array, file: string, game: string, places: Map<number, number[]>, caps: number[]): PkhexRaidRow[] {
  return records(data, 10, file).map(b => {
    const [nest, min, max] = [b.at(6), b.at(7), b.at(8)];
    const locations = places.get(nest) ?? [];
    if (min > max || caps[max * 2 + 1] === undefined) fail(b.where, `has ranks ${min} to ${max}`);
    return {
      game, kind: 'max-raid', ...species(b), ...(locations.length > 0 ? { locations: [...locations] } : {}), minStars: min + 1, maxStars: max + 1,
      minLevel: caps[min * 2]!, maxLevel: caps[max * 2 + 1]!, ...gender(b.at(3), b.where), ...ability(b.at(4), b.where, SWSH_ABILITY), ...gigantamax(b.at(5)), ...perfect(b.at(9)),
    };
  });
}

function denEvents(data: Uint8Array, file: string, game: string): PkhexRaidRow[] {
  return records(data, 16, file).map(b => ({
    game, kind: 'max-raid-event', ...species(b), minLevel: b.at(12), maxLevel: b.at(12), ...ability(b.at(3), b.where, SWSH_ABILITY), ...moves(b, 4),
    ...perfect(b.at(14) & 0xf), ...shiny(b.at(14) >> 4, b.where), dynamaxLevel: b.at(13) & 0x7f, ...gigantamax(b.at(13) >> 7),
  }));
}

function maxLair(data: Uint8Array, file: string, code: string, location: number): PkhexRaidRow[] {
  const [, dynamax, flawless] = found(code, /DynamaxLevel = (\d+);\s*FlawlessIVCount = (\d+);/, 'EncounterStatic8U');
  return records(data, 14, file).flatMap(b => SWSH.map((game): PkhexRaidRow => ({
    game, kind: 'dynamax-adventure', ...species(b), locations: [location], minLevel: b.at(3), maxLevel: b.at(3), ...ability(b.at(12), b.where, SWSH_ABILITY), ...moves(b, 4),
    ...perfect(Number(flawless)), dynamaxLevel: Number(dynamax), ...gigantamax(b.at(13)),
  })));
}

function crystalDens(source: string, location: number): PkhexRaidRow[] {
  const [, body] = found(source, /Crystal_SWSH =\s*\[([\s\S]*?)\];/, 'Crystal_SWSH');
  const abilities: Readonly<Record<string, '0' | 'H' | null>> = { A0: '0', A2: 'H', A3: null };
  return body!.split('\n').map(s => s.trim()).filter(Boolean).flatMap(line => {
    const where = `Crystal den "${line}"`;
    const [, version, props] = line.match(/^new\(\s*(SWSH|SW|SH)\s*\)\s*\{(.*)\},$/) ?? fail(where, 'is no entry');
    const fields = new Map<string, string>();
    const unread = props!.replace(/(\w+) = (new\([^)]*\)|\w+)\s*(?:,|$)/g, (_, name: string, value: string) => { fields.set(name, value); return ''; }).trim();
    if (unread) fail(where, `holds "${unread}"`);
    for (const name of fields.keys()) if (!['Species', 'Level', 'Ability', 'IVs', 'DynamaxLevel', 'Moves', 'CanGigantamax'].includes(name)) fail(where, `sets ${name}`);
    const num = (name: string) => numbers(fields.get(name) ?? fail(where, `has no ${name}`))[0]!;
    const list = (name: string) => numbers((fields.get(name) ?? fail(where, `has no ${name}`)).slice(4, -1));
    const slot = abilities[fields.get('Ability') ?? ''];
    if (slot === undefined) fail(where, 'has an unknown Ability');
    const games = version === 'SWSH' ? SWSH : [version === 'SW' ? 'sword' : 'shield'];
    return games.map((game): PkhexRaidRow => ({
      game, kind: 'crystal-den', species: num('Species'), form: 0, locations: [location], minLevel: num('Level'), maxLevel: num('Level'),
      ...(slot ? { abilitySlot: slot } : {}), moves: list('Moves'), ivs: fixedIvs(list('IVs'), where), dynamaxLevel: num('DynamaxLevel'), ...gigantamax(fields.get('CanGigantamax') === 'true' ? 1 : 0),
    }));
  });
}

function teraRaids(data: Uint8Array, file: string, map: 'paldea' | 'kitakami' | 'blueberry', code: string): PkhexRaidRow[] {
  const name = { paldea: 'Base', kitakami: 'Kitakami', blueberry: 'Blueberry' }[map];
  const totals = SV.map((_, i) => rateTotals(code, map === 'blueberry' ? 'GetRateTotalBlueberry' : `GetRateTotal${name}${i === 0 ? 'SL' : 'VL'}`));
  return records(data, 24, file).flatMap(b => {
    const stars = b.at(18);
    if (b.at(17) !== 0) fail(b.where, 'is an event raid in a permanent file');
    const row = {
      kind: 'tera', ...species(b), map, minStars: stars, maxStars: stars, minLevel: b.at(7), maxLevel: b.at(7), ...teraType(b.at(16), b.where), ...gender((b.at(3) + 255) % 256, b.where),
      ...ability(b.at(4), b.where, SV_ABILITY), ...moves(b, 8), ...perfect(b.at(5)), ...shiny(b.at(6), b.where),
    } as const;
    return SV.flatMap((game, i): PkhexRaidRow[] => {
      if (b.u16(20 + i * 2) === 0xffff) return [];
      return [{ game, ...row, weights: [{ weight: b.at(19), total: totals[i]!.get(stars) ?? fail(b.where, `has no total for ${stars} stars`) }] }];
    });
  });
}

function eventTeraRaids(data: Uint8Array, file: string, kind: 'tera-event' | 'tera-seven-star'): PkhexRaidRow[] {
  return records(data, 62, file).flatMap(b => {
    const stars = b.at(18);
    const signed = (i: number) => (b.at(i) << 24) >> 24;
    const nature = b.at(0x34) === NATURES.length ? undefined : NATURES[b.at(0x34)] ?? fail(b.where, `has nature ${b.at(0x34)}`);
    const ivType = b.at(0x3b);
    if (ivType > 1) fail(b.where, `has IV type ${ivType}`);
    if (ivType === 1 && b.at(5) !== 0) fail(b.where, 'fixes both IVs and a perfect count');
    const [sizeType, size] = [b.at(0x3c), b.at(0x3d)];
    const scale = sizeType === 0 ? undefined : sizeType === 6 ? [size, size] : SIZES[sizeType] ?? fail(b.where, `has size type ${sizeType}`);
    const row = {
      kind, ...species(b), minStars: stars, maxStars: stars, minLevel: b.at(7), maxLevel: b.at(7), ...teraType(b.at(16), b.where), ...gender((b.at(3) + 255) % 256, b.where),
      ...(nature ? { nature } : {}), ...ability(b.at(4), b.where, SV_ABILITY), ...moves(b, 8),
      ...(ivType === 1 ? { ivs: fixedIvs([0, 1, 2, 3, 4, 5].map(i => signed(0x35 + i)), b.where) } : perfect(b.at(5))),
      ...shiny(b.at(6), b.where), ...(scale ? { scale: { min: scale[0]!, max: scale[1]! } } : {}),
    };
    // Per stage from 0x14: two running minimums, then the totals of Scarlet and Violet.
    return SV.flatMap((game, i): PkhexRaidRow[] => {
      const weights = [0, 1, 2, 3].flatMap(stage => {
        const total = b.u16(0x14 + stage * 8 + 4 + i * 2);
        return total === 0 ? [] : [{ stage, weight: b.at(19), total }];
      });
      return weights.length > 0 ? [{ game, ...row, weights }] : [];
    });
  });
}

function outbreaks(data: Uint8Array, file: string, ribbons: readonly string[]): PkhexOutbreakRow[] {
  const rows = new Map<string, PkhexOutbreakRow>();
  for (const b of records(data, 28, file)) {
    const base = b.at(12);
    const locations: number[] = [];
    for (let bit = 0; bit < 120; bit++) if (b.at(13 + (bit >> 3)) & (1 << (bit & 7))) locations.push(base + bit);
    if (locations.length === 0) fail(b.where, 'names no place');
    const ribbon = b.at(6) === NO_RIBBON ? undefined : ribbons[b.at(6)] ?? fail(b.where, `has ribbon ${b.at(6)}`);
    const weather = WEATHER.filter((_, i) => b.at(7) & (1 << i));
    const row: PkhexOutbreakRow = {
      ...species(b), minLevel: b.at(4), maxLevel: b.at(5), locations, ...gender(b.at(3), b.where), ...(ribbon ? { ribbon } : {}), ...(weather.length > 0 ? { weather } : {}),
      ...(b.at(11) ? { shiny: 'always' as const } : {}), ...(b.at(8) ? { scale: { min: b.at(9), max: b.at(10) } } : {}),
    };
    rows.set(JSON.stringify(row), row);
  }
  return [...rows.values()];
}

/** `files` holds every file of `PKHEX_RAID_PKL` and `PKHEX_RAID_CODE` by path. */
export function decodeRaids(files: Readonly<Record<string, Uint8Array>>): { raids: PkhexRaidRow[]; outbreaks: PkhexOutbreakRow[] } {
  const file = (paths: readonly string[], name: string): Uint8Array => files[paths.find(p => p.endsWith(`/${name}`)) ?? ''] ?? fail(name, 'is missing');
  const pkl = (name: string) => file(PKHEX_RAID_PKL, `encounter_${name}.pkl`);
  const code = (name: string) => new TextDecoder().decode(file(PKHEX_RAID_CODE, `${name}.cs`));
  const nest = code('Encounters8Nest');
  const constant = (name: string) => Number(found(nest, new RegExp(`const int ${name} = (\\d+);`), name)[1]);
  const places = nestLocations(nest);
  const caps = numbers(found(code('EncounterStatic8N'), /LevelCaps =>\s*\[([\d,\s]*)\]/, 'LevelCaps')[1]!);
  const tera = code('EncounterTera9');
  return {
    raids: [
      ...dens(pkl('sw_nest'), 'sw_nest', 'sword', places, caps),
      ...dens(pkl('sh_nest'), 'sh_nest', 'shield', places, caps),
      ...denEvents(pkl('sw_dist'), 'sw_dist', 'sword'),
      ...denEvents(pkl('sh_dist'), 'sh_dist', 'shield'),
      ...maxLair(pkl('swsh_underground'), 'swsh_underground', code('EncounterStatic8U'), constant('MaxLair')),
      ...crystalDens(nest, constant('Watchtower')),
      ...teraRaids(pkl('gem_paldea'), 'gem_paldea', 'paldea', tera),
      ...teraRaids(pkl('gem_kitakami'), 'gem_kitakami', 'kitakami', tera),
      ...teraRaids(pkl('gem_blueberry'), 'gem_blueberry', 'blueberry', tera),
      ...eventTeraRaids(pkl('dist_paldea'), 'dist_paldea', 'tera-event'),
      ...eventTeraRaids(pkl('might_paldea'), 'might_paldea', 'tera-seven-star'),
    ],
    outbreaks: outbreaks(pkl('outbreak_paldea'), 'outbreak_paldea', ribbonIds(code('RibbonIndex'))),
  };
}
