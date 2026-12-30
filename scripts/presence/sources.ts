import { Dex, type ModdedDex } from '@pkmn/dex';
import { PKMN_MODS, type ModTable } from '../history/mods';
import { SHADOW_GROUPS } from '../history/chart';
import type { ShadowLists } from '../history/xdCode';
import type { ZaMod } from '../history/zaMod';
import type { PresenceEntity, PresenceGroup, PresenceKind, Roster, Verdict } from './rosters';

type DexGeneration = Parameters<typeof Dex.forGen>[0];

interface Listed {
  exists?: boolean;
  isNonstandard?: string | null;
}

/**
 * One source's `isNonstandard` as presence. `Unobtainable` is present and marked. `Gmax` is present only in Generation 8,
 * where G-Max moves exist, and every other value (`Past`, `Future`, `LGPE`, `Legends`, `CAP`, `Custom`) is absent.
 */
export function verdictOf(entry: Listed | undefined, generation: number): Verdict {
  if (!entry || entry.exists === false) return 'absent';
  const ns = entry.isNonstandard;
  if (ns === null || ns === undefined) return 'present';
  if (ns === 'Unobtainable') return 'unobtainable';
  return ns === 'Gmax' && generation === 8 ? 'present' : 'absent';
}

/** A battle-only forme is reached only from the formes `battleOnly` names, so it is absent where all of them are. It only demotes. */
export function demoteBattleOnly(own: Verdict, battleOnly: string | readonly string[] | undefined, read: (name: string) => Verdict): Verdict {
  if (!battleOnly || (own !== 'present' && own !== 'unobtainable')) return own;
  return [battleOnly].flat().every(name => read(name) === 'absent') ? 'absent' : own;
}

const KIND_TABLE: Readonly<Record<PresenceKind, 'species' | 'moves' | 'abilities' | 'items'>> = { formes: 'species', moves: 'moves', abilities: 'abilities', items: 'items' };
const FORMATS_DATA = 'FormatsData';

/** Groups whose moves are those their mod's learnsets hold: neither mod marks the moves its game lacks. */
const LEARNSET_MOVES = new Set(['lets-go-pikachu-lets-go-eevee', 'legends-arceus']);
/** Groups whose Dex comes from `Dex.mod`. Let's Go and Legends: Arceus do not work through it and read their tables directly. */
const DEX_MOD_FORMES_AND_MOVES = new Set(['red-green-japan', 'ruby-sapphire', 'firered-leafgreen', 'platinum', 'black-white', 'x-y', 'sun-moon', 'champions', 'brilliant-diamond-shining-pearl']);
const DEX_MOD_ITEMS = new Set(['ruby-sapphire', 'firered-leafgreen', 'black-white', 'x-y', 'sun-moon', 'champions', 'brilliant-diamond-shining-pearl']);
const DEX_MOD_ABILITIES = new Set(['champions', 'brilliant-diamond-shining-pearl']);
const BDSP = 'brilliant-diamond-shining-pearl';
const ZA_GROUPS = new Set(['legends-za', 'mega-dimension']);

const table = (group: string, name: string): ModTable => (PKMN_MODS[group]?.data as Record<string, ModTable | undefined> | undefined)?.[name] ?? {};

export { SHADOW_GROUPS };

const setsPresence = (rows: ModTable): boolean => Object.values(rows).some(row => 'isNonstandard' in row);

/** A group's `abilities` mechanic row. An `absent` one a mod sets is a statement of the game, not of its generation. */
export interface AbilitiesMechanic {
  state: string;
  source?: string | undefined;
}

/** A group whose mod gives every Pokémon no ability lists none as present, even where the game's data stores them. */
export const noAbilityInPlay = (abilities?: { state: string; source?: string }) =>
  abilities?.source === '@pkmn/mods' && (abilities.state === 'absent' || abilities.state === 'stored');

/** Whether a source of the group's own, not its generation's, decides cells of the kind. It mirrors the branches of `createVerdict`. */
export function hasOwnPresenceSource(group: string, kind: PresenceKind, za: ZaMod, abilities?: AbilitiesMechanic): boolean {
  if (kind === 'moves' && SHADOW_GROUPS.includes(group)) return true;
  if (ZA_GROUPS.has(group) && (kind === 'formes' || kind === 'moves')) return za[kind].size > 0;
  if (kind === 'formes') return setsPresence(table(group, FORMATS_DATA));
  if (kind === 'moves' && LEARNSET_MOVES.has(group)) return Object.keys(table(group, 'Learnsets')).length > 0;
  if (kind === 'moves') return setsPresence(table(group, 'Moves'));
  if (kind === 'abilities' && noAbilityInPlay(abilities)) return true;
  if (kind === 'abilities') return DEX_MOD_ABILITIES.has(group) && setsPresence(table(group, 'Abilities'));
  return DEX_MOD_ITEMS.has(group) && setsPresence(table(group, 'Items'));
}

export interface SourceContext {
  za: ZaMod;
  /** The Shadow moves of each game, by version group. */
  shadowMoves: ShadowLists;
}

/** Presence per entity, group and kind, from the sources spec section 6 names. Entities no source lists are absent. */
/** `Dex.mod` merges the parent into `inherit` rows in place, so it gets copies: the history reads a mod's rows as its own overrides. */
const copyRows = (data: object) => Object.fromEntries(Object.entries(data as Record<string, ModTable>).map(([name, rows]) =>
  [name, Object.fromEntries(Object.entries(rows).map(([id, row]) => [id, typeof row === 'object' && row ? { ...row } : row]))]));

const buildModDex = (group: string): ModdedDex => {
  const mod = PKMN_MODS[group];
  if (!mod) throw new Error(`no @pkmn mod for ${group}`);
  return Dex.mod(mod.id as never, copyRows(mod.data) as never);
};

export function createVerdict(ctx: SourceContext): (group: PresenceGroup, kind: PresenceKind, entity: PresenceEntity) => Verdict {
  const generationDex = new Map<number, ModdedDex>();
  const modDex = new Map<string, ModdedDex>();
  const forGen = (generation: number): ModdedDex => {
    let dex = generationDex.get(generation);
    if (!dex) generationDex.set(generation, (dex = Dex.forGen(generation as DexGeneration)));
    return dex;
  };
  const forMod = (group: string): ModdedDex => {
    let dex = modDex.get(group);
    if (!dex) modDex.set(group, (dex = buildModDex(group)));
    return dex;
  };
  const get = (dex: ModdedDex, kind: PresenceKind, id: string): Listed | undefined => (dex as never as Record<string, { get(id: string): Listed }>)[KIND_TABLE[kind]]!.get(id as never);

  const learned = new Map<string, Set<string>>();
  const learnsetMoves = (group: string): Set<string> => {
    let moves = learned.get(group);
    if (!moves) learned.set(group, (moves = new Set(Object.values(table(group, 'Learnsets')).flatMap(entry => Object.keys((entry as { learnset?: Record<string, unknown> }).learnset ?? {})))));
    return moves;
  };

  // The Champions mod rows a base forme and not its battle formes, which then inherit Generation 9. Pokémon Showdown never
  // meets this, since it validates a battle-only forme as the forme it battles from.
  const championsForme = (group: PresenceGroup, id: string): Verdict => {
    const dex = forMod(group.id);
    const species = dex.species.get(id);
    const own = verdictOf(species, group.generation);
    if (id in table(group.id, FORMATS_DATA)) return own;
    return demoteBattleOnly(own, species.battleOnly, name => championsForme(group, dex.species.get(name).id));
  };

  // The mod marks only three formes Past, so reading the marks alone leaves every species the games lack present from the
  // generation. The mod's learnset and FormatsData rows together are the games' list: a battle forme the games have
  // (Giratina-Origin, Arceus's types) has a FormatsData row and no learnset row, a Galar or Crown species has neither.
  // A cosmetic or battle-only forme (Gastrodon-East, Cherrim-Sunshine) has no row of its own and follows its base species, so a
  // forme without a row reads absent unless it is one of those and the generation does not mark it.
  const bdspForme = (group: PresenceGroup, id: string): Verdict => {
    const learnsets = table(group.id, 'Learnsets');
    const formats = table(group.id, FORMATS_DATA);
    const generation = forMod(group.id);
    if (id in formats) return verdictOf(formats[id] as Listed, group.generation);
    const read = verdictOf(get(generation, 'formes', id), group.generation);
    if (id in learnsets) return read;
    const species = generation.species.get(id) as unknown as { isCosmeticForme?: boolean; battleOnly?: unknown; baseSpecies: string };
    const base = generation.species.get(species.baseSpecies).id as string;
    return (species.isCosmeticForme || species.battleOnly) && (base in learnsets || base in formats) ? read : 'absent';
  };

  return (group, kind, entity) => {
    if (kind === 'moves' && entity.type === 'shadow') return ctx.shadowMoves[group.id]?.has(entity.id) ? 'present' : 'absent';
    const id = entity.showdown;
    if (id === undefined) {
      return kind === 'items' && entity.gameGenerations?.length ? (entity.gameGenerations.includes(group.generation) ? 'present' : 'absent') : 'unlisted';
    }
    const g = group.id;
    if (ZA_GROUPS.has(g) && (kind === 'formes' || kind === 'moves')) {
      if (kind === 'formes') return ctx.za.formes.get(id) === true ? 'present' : ctx.za.formes.has(id) ? 'absent' : 'unlisted';
      return ctx.za.moves.has(id) ? 'present' : 'absent';
    }
    if (kind === 'moves' && LEARNSET_MOVES.has(g)) return learnsetMoves(g).has(id) ? 'present' : 'absent';
    if (kind === 'formes' && LEARNSET_MOVES.has(g)) {
      const entry = table(g, FORMATS_DATA)[id] as Listed | undefined;
      return entry ? verdictOf(entry, group.generation) : 'unlisted';
    }
    if (kind === 'formes' && g === 'champions') return championsForme(group, id);
    if (kind === 'formes' && g === BDSP) return bdspForme(group, id);
    if ((kind === 'formes' || kind === 'moves') && DEX_MOD_FORMES_AND_MOVES.has(g)) return verdictOf(get(forMod(g), kind, id), group.generation);
    if (kind === 'items' && DEX_MOD_ITEMS.has(g)) return verdictOf(get(forMod(g), kind, id), group.generation);
    if (kind === 'abilities' && g === 'champions') {
      // The mod marks `Unobtainable` the abilities no Pokémon there can have, which is absence and not a mark on a present one.
      const read = verdictOf(get(forMod(g), kind, id), group.generation);
      return read === 'unobtainable' ? 'absent' : read;
    }
    if (kind === 'abilities' && DEX_MOD_ABILITIES.has(g)) return verdictOf(get(forMod(g), kind, id), group.generation);
    return verdictOf(get(forGen(group.generation), kind, id), group.generation);
  };
}

export interface ScopeContext {
  /** The forme entities, to find a roster id's `@pkmn` forme. */
  formes: readonly PresenceEntity[];
  /** Mod ability rows by group. A group without an entry reads its mod's own `Abilities` table. Tests pass a fixture. */
  abilityRows?: Readonly<Partial<Record<CarrierGroup, Readonly<Record<string, Listed>>>>>;
  /** The items on PKHeX's Legends: Arceus bag lists, by pkdex id. */
  arceusBag?: ReadonlySet<string>;
}

/** Groups whose abilities are scoped by the abilities their forme roster carries. */
export const CARRIER_GROUPS = ['champions', BDSP] as const;
export type CarrierGroup = (typeof CARRIER_GROUPS)[number];
const isCarrierGroup = (group: string): group is CarrierGroup => (CARRIER_GROUPS as readonly string[]).includes(group);

/**
 * The carrier scope of one group: the abilities a present or unobtainable forme of its roster carries through the group's
 * mod dex, plus any ability whose row in the mod's own `Abilities` table has a non-null `isNonstandard`.
 * It follows the forme roster, so it only bounds where the ability source is trusted and never reads an ability present or absent.
 */
function createCarrierScope(group: CarrierGroup, formes: readonly PresenceEntity[], abilityRows: Readonly<Record<string, Listed>>): (entity: PresenceEntity, roster?: Roster) => boolean {
  const showdownOf = new Map(formes.map(f => [f.id, f.showdown]));
  let dex: ModdedDex | undefined;
  const carried = new WeakMap<Roster, Set<string>>();
  const carriedBy = (roster: Roster): Set<string> => {
    let set = carried.get(roster);
    if (!set) {
      const modDex = (dex ??= buildModDex(group));
      set = new Set<string>();
      for (const id of roster.formes?.present ?? []) {
        const showdown = showdownOf.get(id);
        if (showdown === undefined) continue;
        for (const name of Object.values(modDex.species.get(showdown).abilities)) if (name) set.add(modDex.abilities.get(name).id as string);
      }
      carried.set(roster, set);
    }
    return set;
  };
  return (entity, roster) => {
    if (!roster?.formes) throw new Error(`the ${group} abilities scope needs the group's forme roster`);
    if (entity.showdown === undefined) return false;
    const marked = abilityRows[entity.showdown]?.isNonstandard;
    return marked !== null && marked !== undefined || carriedBy(roster).has(entity.showdown);
  };
}

/**
 * The scope of each partial cell: Shadow moves in Colosseum and XD, battle items (the mod's own item table) in BDSP, and in
 * Champions and BDSP the abilities their carrier scope covers. Legends: Arceus items are the ones on the bag lists.
 */
export function createScope(ctx: ScopeContext = { formes: [] }): (group: PresenceGroup, kind: PresenceKind, entity: PresenceEntity, roster?: Roster) => boolean {
  const bdspItems = table(BDSP, 'Items');
  const carriers = new Map(CARRIER_GROUPS.map(group => [group, createCarrierScope(group, ctx.formes, ctx.abilityRows?.[group] ?? table(group, 'Abilities') as Record<string, Listed>)] as const));
  return (group, kind, entity, roster) => {
    if (kind === 'moves' && (SHADOW_GROUPS.includes(group.id))) return entity.type === 'shadow';
    if (kind === 'items' && group.id === BDSP) return entity.showdown !== undefined && entity.showdown in bdspItems;
    if (kind === 'items' && group.id === 'legends-arceus') return ctx.arceusBag?.has(entity.id) ?? false;
    if (kind === 'abilities' && isCarrierGroup(group.id)) return carriers.get(group.id)!(entity, roster);
    throw new Error(`${group.id} has no partial scope for ${kind}`);
  };
}
