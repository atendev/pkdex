import { Dex, toID } from '@pkmn/dex';
import type { CompetitiveRuleset, CompetitiveTier, RandomBattleFile } from '../../src/records.ts';
import { parseShowdownTable, readShowdownEntries, readShowdownObject } from '../history/showdownData';
import { COMPETITIVE_MODS, GAME_MODS, GENERATION_MODS, IGNORED_TIER_MODS, type ShowdownCompetitive } from '../history/showdownCompetitiveSource';
import type { Finding } from '../pipeline/report';
import { COMPETITIVE_TIERS, type AbilityRatingsFile, type CapTiersFile, type FormatsFile, type TierFile, type TierSlots } from '../schema/competitive';

export interface Competitive {
  tiers: Record<string, TierFile>;
  formats: FormatsFile;
  abilityRatings: AbilityRatingsFile;
  capTiers: CapTiersFile;
  /** By `{ruleset}/{kind}`, from `buildRandomBattles`. */
  randomBattles: Record<string, RandomBattleFile>;
  capRandomBattles: Record<string, RandomBattleFile>;
}

/** A record that Showdown names, ordinary or CAP. */
interface Named { sourceIds: { showdown?: string } }
/** A forme also matches the names of its appearances, which share its tiers. */
interface NamedForme extends Named { appearances?: readonly { sourceIds?: { showdown?: string } }[] }
export interface CompetitiveInput {
  source: ShowdownCompetitive;
  formes: Readonly<Record<string, NamedForme>>;
  abilities: Readonly<Record<string, Named & { introducedIn: number }>>;
  cap: { formes: Readonly<Record<string, Named>>; abilities: Readonly<Record<string, Named>> };
  special: Readonly<Record<string, Named>>;
}

const SLOTS = [['singles', 'tier'], ['doubles', 'doublesTier'], ['nationalDex', 'natDexTier']] as const;
const FIELDS = ['tier', 'doublesTier', 'natDexTier', 'isNonstandard'] as const;
type Field = (typeof FIELDS)[number];
/** A merged row, with the generation of the file that stated each value. */
type Row = Partial<Record<Field, { value: string; generation: number }>>;

const byKey = <T>(record: Record<string, T>): Record<string, T> => Object.fromEntries(Object.entries(record).sort(([a], [b]) => (a < b ? -1 : 1)));

/** Each read mod's parent and generation. Showdown's own main data, `base`, is Generation 9. */
function modTree(files: ShowdownCompetitive['files']) {
  const mods = new Map<string, { parent: string; generation: number }>();
  for (const mod of COMPETITIVE_MODS) {
    const path = `data/mods/${mod}/scripts.ts`;
    if (!files[path]) throw new Error(`showdown has no ${path}`);
    const { inherit, gen } = readShowdownObject(path, files[path], 'Scripts', ['inherit', 'gen']);
    const parent = typeof inherit === 'string' && inherit !== 'gen9' ? inherit : 'base';
    if (parent !== 'base' && !COMPETITIVE_MODS.includes(parent)) throw new Error(`mod ${mod} inherits ${parent}, which is not read`);
    mods.set(mod, { parent, generation: typeof gen === 'number' ? gen : NaN });
  }
  const generationOf = (mod: string): number => {
    if (mod === 'base') return 9;
    const { parent, generation } = mods.get(mod)!;
    return Number.isNaN(generation) ? generationOf(parent) : generation;
  };
  return { parentOf: (mod: string) => mods.get(mod)!.parent, generationOf };
}

/** A mod's table over its parents', as Showdown merges them: `null` removes an entry and `inherit` keeps the parent's other values. */
function inheritance<E>(parentOf: (mod: string) => string, own: (mod: string) => Map<string, { entry: E | null; inherit: boolean }>, merge: (parent: E, child: E) => E) {
  const resolved = new Map<string, Map<string, E>>();
  const resolve = (mod: string): Map<string, E> => {
    const known = resolved.get(mod);
    if (known) return known;
    const table = new Map(mod === 'base' ? [] : resolve(parentOf(mod)));
    for (const [key, { entry, inherit }] of own(mod)) {
      const parent = table.get(key);
      if (entry === null) table.delete(key);
      else table.set(key, inherit && parent !== undefined ? merge(parent, entry) : entry);
    }
    resolved.set(mod, table);
    return table;
  };
  return resolve;
}

/** A name the last release matched to a forme that matches none now. */
export function lostMatches(previous: readonly string[], unmatched: readonly string[]): Finding[] {
  const now = new Set(unmatched);
  return previous.filter(name => now.has(name))
    .map(name => ({ severity: 'error', check: 'competitive-lost-match', message: `Showdown's "${name}" matched a forme in the last release and matches none now` }));
}

export function buildCompetitive(input: CompetitiveInput): { competitive: Omit<Competitive, 'randomBattles' | 'capRandomBattles'>; matched: string[]; unmatched: string[]; findings: Finding[] } {
  const { files, asOf } = input.source;
  const findings: Finding[] = [];
  const error = (check: string, message: string) => findings.push({ severity: 'error', check, message });
  const warn = (check: string, message: string) => findings.push({ severity: 'warn', check, message });
  const { parentOf, generationOf } = modTree(files);
  const pathOf = (mod: string, file: string) => (mod === 'base' ? `data/${file}.ts` : `data/mods/${mod}/${file}.ts`);

  const rows = inheritance<Row>(parentOf, mod => {
    const path = pathOf(mod, 'formats-data');
    const source = files[path];
    const table = source ? parseShowdownTable(path, source, 'FormatsData') : {};
    return new Map(Object.entries(table).map(([key, value]): [string, { entry: Row | null; inherit: boolean }] => {
      if (value === null) return [key, { entry: null, inherit: false }];
      const data = value as Record<string, unknown>;
      const entry: Row = {};
      for (const field of FIELDS) if (typeof data[field] === 'string') entry[field] = { value: data[field], generation: generationOf(mod) };
      return [key, { entry, inherit: data.inherit === true }];
    }));
  }, (parent, child) => ({ ...parent, ...child }));

  // A mod may date a forme earlier than Showdown's main data does.
  const debuts = inheritance<number | undefined>(parentOf, mod => {
    const path = pathOf(mod, 'pokedex');
    // The main Pokédex states what `@pkmn` already holds.
    const source = mod === 'base' ? undefined : files[path];
    const entries = source ? readShowdownEntries(path, source, 'Pokedex', ['gen', 'inherit']) : [];
    return new Map(entries.map(({ key, fields }) => [key!, { entry: fields === null ? null : (fields.gen as number | undefined), inherit: fields?.inherit === true }]));
  }, (parent, child) => child ?? parent);

  const formes = [...Object.entries(input.formes).map(([id, r]) => ({ id, sd: r.sourceIds.showdown, cap: false })), ...Object.entries(input.cap.formes).map(([id, r]) => ({ id, sd: r.sourceIds.showdown, cap: true }))]
    .flatMap(f => (f.sd === undefined ? [] : [{ ...f, sd: f.sd }]));
  const appearances = Object.values(input.formes).flatMap(f => (f.appearances ?? []).flatMap(a => a.sourceIds?.showdown ?? []));
  const known = new Set([...formes.map(f => f.sd), ...appearances]);
  const special = new Set(Object.values(input.special).flatMap(r => r.sourceIds.showdown ?? []));

  /** The row Showdown's code reads for a species with no tier of its own. */
  const rowOf = (table: Map<string, Row>, species: ReturnType<typeof Dex.species.get>): Row => {
    const own = table.get(species.id) ?? {};
    if (own.tier || own.doublesTier || own.natDexTier || species.baseSpecies === species.name) return own;
    const lender = species.baseSpecies === 'Mimikyu' ? 'mimikyu'
      : species.id.endsWith('totem') ? species.id.slice(0, -5)
      : species.battleOnly ? (typeof species.battleOnly === 'string' ? toID(species.battleOnly) : '')
      : toID(species.baseSpecies);
    const { tier, doublesTier, natDexTier } = table.get(lender) ?? {};
    return { ...own, ...(tier ? { tier } : {}), ...(doublesTier ? { doublesTier } : {}), ...(natDexTier ? { natDexTier } : {}) };
  };

  const unmatched = new Set<string>();
  const matched = new Set<string>();
  const tiers: Record<string, TierFile> = {};
  const capRulesets: CapTiersFile['rulesets'] = {};
  const badTiers = new Set<string>();
  const rulesets = [['9', 'base'], ...GENERATION_MODS.map(mod => [mod.slice(3), mod]), ...GAME_MODS.map(mod => [mod, mod])] as [CompetitiveRuleset, string][];
  for (const [ruleset, mod] of rulesets) {
    const table = rows(mod);
    const generation = generationOf(mod);
    const debut = debuts(mod);
    const file: Record<string, TierSlots> = {};
    const ofCap: Record<string, TierSlots> = {};
    for (const forme of formes) {
      const species = Dex.species.get(forme.sd);
      const gen = debut.get(species.id) ?? species.gen;
      if (!species.exists || gen > generation) continue;
      const row = rowOf(table, species);
      // Showdown's code, not its data, keeps later species out of Brilliant Diamond and Shining Pearl.
      if (mod === 'gen8bdsp' && (!row.isNonstandard || row.isNonstandard.value === 'CAP') && (gen > 4 || (species.num < 1 && !forme.cap) || species.id === 'pichuspikyeared')) continue;
      const slots: TierSlots = {};
      for (const [slot, field] of SLOTS) {
        const stated = row[field];
        // Only the singles tier carries over from a newer generation's row.
        if (!stated || stated.value === 'Illegal' || (field !== 'tier' && stated.generation !== generation)) continue;
        slots[slot] = stated.value as CompetitiveTier;
      }
      if (Object.keys(slots).length === 0) continue;
      (forme.cap ? ofCap : file)[forme.id] = slots;
    }
    if (generation <= 2) {
      for (const [id, slots] of Object.entries(file)) if (slots.doubles || slots.nationalDex) error('competitive-old-slot', `Generation ${generation} tiers hold a doubles or National Dex tier for ${id}`);
    }
    const left = new Set<string>();
    for (const [key, row] of table) {
      if (!row.tier && !row.doublesTier && !row.natDexTier) continue;
      // Every row, so that a new string fails even on a name that matches nothing.
      for (const [, field] of SLOTS) {
        const value = row[field]?.value;
        if (value !== undefined && value !== 'Illegal' && !(COMPETITIVE_TIERS as readonly string[]).includes(value)) badTiers.add(value);
      }
      if (known.has(key)) { matched.add(key); continue; }
      const species = Dex.species.get(key);
      if (species.exists && species.id === key) {
        if (species.isNonstandard !== 'Custom' && !special.has(key)) error('competitive-unmatched', `@pkmn knows "${key}", which has a tier in ruleset ${ruleset}, but no forme matches it`);
        continue;
      }
      left.add(key);
      unmatched.add(key);
    }
    tiers[ruleset] = { asOf, ruleset, ...(left.size > 0 ? { unmatched: [...left].sort() } : {}), formes: byKey(file) };
    if (Object.keys(ofCap).length > 0) capRulesets[ruleset] = byKey(ofCap);
  }
  if (badTiers.size > 0) error('competitive-tier', `unknown tier strings: ${[...badTiers].sort().join(', ')}`);
  if (unmatched.size > 0) warn('competitive-unmatched-unknown', `Showdown has tiers for names @pkmn does not know: ${[...unmatched].sort().join(', ')}`);
  const newMods = input.source.tierMods.filter(mod => !COMPETITIVE_MODS.includes(mod) && !IGNORED_TIER_MODS.includes(mod));
  if (newMods.length > 0) warn('competitive-new-mod', `mods with tiers that are not read: ${newMods.join(', ')}`);

  const ratings = inheritance<number | undefined>(parentOf, mod => {
    const path = pathOf(mod, 'abilities');
    const source = files[path];
    const entries = source ? readShowdownEntries(path, source, 'Abilities', ['rating', 'inherit']) : [];
    return new Map(entries.map(({ key, fields }) => [
      key!,
      { entry: fields === null ? null : (fields.rating as number | undefined), inherit: fields?.inherit === true },
    ]));
  }, (parent, child) => child ?? parent);
  const byGeneration = (entries: readonly { id: string; sd: string | undefined; introducedIn: number }[]) => Object.fromEntries(
    [3, 4, 5, 6, 7, 8, 9].map(generation => {
      const table = ratings(generation === 9 ? 'base' : `gen${generation}`);
      return [String(generation), byKey(Object.fromEntries(entries.flatMap(a => {
        const rating = a.sd === undefined || a.introducedIn > generation ? undefined : table.get(a.sd);
        return rating === undefined ? [] : [[a.id, rating]];
      })))] as const;
    }).filter(([, list]) => Object.keys(list).length > 0),
  );

  const rulesPath = 'data/rulesets.ts';
  const rules = Object.fromEntries(readShowdownEntries(rulesPath, files[rulesPath]!, 'Rulesets', ['name', 'desc', 'ruleset', 'banlist']).map(({ key, fields }) => [
    key!,
    {
      name: fields!.name as string,
      description: fields!.desc as string,
      ...(fields!.ruleset ? { rules: fields!.ruleset as string[] } : {}),
      ...(fields!.banlist ? { bans: fields!.banlist as string[] } : {}),
    },
  ]));
  const formats: FormatsFile['formats'] = {};
  const formatsPath = 'config/formats.ts';
  const listed = readShowdownEntries(formatsPath, files[formatsPath]!, 'Formats', ['name', 'mod', 'gameType', 'desc', 'team', 'ruleset', 'banlist', 'unbanlist', 'restricted']);
  for (const { fields, hasCode } of listed) {
    if (fields?.name === undefined) continue; // a section heading
    const name = fields.name as string;
    const id = toID(name);
    if (Object.hasOwn(formats, id)) error('competitive-format', `two formats have the ID ${id}`);
    const list = (key: string) => (fields[key] ?? []) as string[];
    formats[id] = {
      name,
      mod: (fields.mod ?? 'gen9') as string,
      ...(fields.gameType ? { gameType: fields.gameType as string } : {}),
      ...(fields.desc ? { description: fields.desc as string } : {}),
      ...(fields.team ? { team: fields.team as string } : {}),
      rules: list('ruleset'),
      bans: list('banlist'),
      unbans: list('unbanlist'),
      restricted: list('restricted'),
      ...(hasCode ? { hasCodeRules: true as const } : {}),
    };
  }

  return {
    competitive: {
      tiers,
      formats: { asOf, formats: byKey(formats), rules: byKey(rules) },
      abilityRatings: {
        asOf,
        byGeneration: byGeneration(Object.entries(input.abilities).map(([id, a]) => ({ id, sd: a.sourceIds.showdown, introducedIn: a.introducedIn }))),
      },
      capTiers: {
        asOf,
        rulesets: capRulesets,
        abilityRatings: byGeneration(Object.entries(input.cap.abilities).map(([id, a]) => ({ id, sd: a.sourceIds.showdown, introducedIn: Dex.abilities.get(a.sourceIds.showdown ?? id).gen }))),
      },
    },
    matched: [...matched].sort(),
    unmatched: [...unmatched].sort(),
    findings,
  };
}
