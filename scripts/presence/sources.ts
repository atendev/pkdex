import { Dex, type ModdedDex } from '@pkmn/dex';
import { PKMN_MODS, type ModTable } from '../history/mods';
import { SHADOW_GROUPS } from '../history/chart';
import type { ZaMod } from '../history/zaMod';
import type { PresenceEntity, PresenceGroup, PresenceKind, Verdict } from './rosters';

type DexGeneration = Parameters<typeof Dex.forGen>[0];

interface Listed {
  exists?: boolean;
  isNonstandard?: string | null;
}

/**
 * One source's `isNonstandard` as presence. `Unobtainable` is present and marked. `Gmax` is present only in Generation 8,
 * where G-Max moves exist, and every other value (`Past`, `Future`, `LGPE`, `Legends`, `CAP`, `Custom`) is absent.
 */
export function verdictOf(entry: Listed | undefined, generation: number, allow: readonly string[] = []): Verdict {
  if (!entry || entry.exists === false) return 'absent';
  const ns = entry.isNonstandard;
  if (ns === null || ns === undefined) return 'present';
  if (ns === 'Unobtainable') return 'unobtainable';
  if (ns === 'Gmax' && generation === 8) return 'present';
  return allow.includes(ns) ? 'present' : 'absent';
}

const KIND_TABLE: Readonly<Record<PresenceKind, 'species' | 'moves' | 'abilities' | 'items'>> = { formes: 'species', moves: 'moves', abilities: 'abilities', items: 'items' };
const FORMATS_DATA = 'FormatsData';

/** Groups whose Dex comes from `Dex.mod`. Let's Go and Legends: Arceus do not work through it and read their tables directly. */
const DEX_MOD_FORMES_AND_MOVES = new Set(['red-green-japan', 'ruby-sapphire', 'firered-leafgreen', 'platinum', 'black-white', 'x-y', 'sun-moon', 'champions', 'brilliant-diamond-shining-pearl']);
const DEX_MOD_ITEMS = new Set(['champions', 'brilliant-diamond-shining-pearl']);
const ZA_GROUPS = new Set(['legends-za', 'mega-dimension']);

const table = (group: string, name: string): ModTable => (PKMN_MODS[group]?.data as Record<string, ModTable | undefined> | undefined)?.[name] ?? {};

export { SHADOW_GROUPS };

const setsPresence = (rows: ModTable): boolean => Object.values(rows).some(row => 'isNonstandard' in row);

/** Whether a source of the group's own, not its generation's, decides cells of the kind. It mirrors the branches of `createVerdict`. */
export function hasOwnPresenceSource(group: string, kind: PresenceKind, za: ZaMod): boolean {
  if (kind === 'moves' && SHADOW_GROUPS.includes(group)) return true;
  if (ZA_GROUPS.has(group) && (kind === 'formes' || kind === 'moves')) return za[kind].size > 0;
  if (kind === 'formes') return setsPresence(table(group, FORMATS_DATA));
  if (group === 'legends-arceus' && kind === 'moves') return Object.keys(table(group, 'Learnsets')).length > 0;
  if (kind === 'moves') return setsPresence(table(group, 'Moves'));
  return kind === 'items' && DEX_MOD_ITEMS.has(group) && setsPresence(table(group, 'Items'));
}

export interface SourceContext {
  za: ZaMod;
}

/** Presence per entity, group and kind, from the sources spec section 6 names. Entities no source lists are absent. */
/** `Dex.mod` merges the parent into `inherit` rows in place, so it gets copies: the history reads a mod's rows as its own overrides. */
const copyRows = (data: object) => Object.fromEntries(Object.entries(data as Record<string, ModTable>).map(([name, rows]) =>
  [name, Object.fromEntries(Object.entries(rows).map(([id, row]) => [id, typeof row === 'object' && row ? { ...row } : row]))]));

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
    if (!dex) {
      const mod = PKMN_MODS[group];
      if (!mod) throw new Error(`no @pkmn mod for ${group}`);
      modDex.set(group, (dex = Dex.mod(mod.id as never, copyRows(mod.data) as never)));
    }
    return dex;
  };
  const get = (dex: ModdedDex, kind: PresenceKind, id: string): Listed | undefined => (dex as never as Record<string, { get(id: string): Listed }>)[KIND_TABLE[kind]]!.get(id as never);

  let arceus: Set<string> | undefined;
  /** Legends: Arceus has no move table of its own, so a move is present when a learnset in its mod holds it. */
  const arceusMoves = (): Set<string> => {
    if (!arceus) {
      arceus = new Set();
      for (const entry of Object.values(table('legends-arceus', 'Learnsets'))) for (const move of Object.keys((entry as { learnset?: Record<string, unknown> }).learnset ?? {})) arceus.add(move);
    }
    return arceus;
  };

  return (group, kind, entity) => {
    if (kind === 'moves' && entity.type === 'shadow') return SHADOW_GROUPS.includes(group.id) ? 'present' : 'absent';
    const id = entity.showdown;
    if (id === undefined) {
      return kind === 'items' && entity.gameGenerations?.length ? (entity.gameGenerations.includes(group.generation) ? 'present' : 'absent') : 'unlisted';
    }
    const g = group.id;
    if (ZA_GROUPS.has(g) && (kind === 'formes' || kind === 'moves')) {
      if (kind === 'formes') return ctx.za.formes.get(id) === true ? 'present' : ctx.za.formes.has(id) ? 'absent' : 'unlisted';
      return ctx.za.moves.has(id) ? 'present' : 'absent';
    }
    if (g === 'legends-arceus' && kind === 'formes') {
      const entry = table(g, FORMATS_DATA)[id] as Listed | undefined;
      return entry ? verdictOf(entry, group.generation) : 'unlisted';
    }
    if (g === 'legends-arceus' && kind === 'moves') return arceusMoves().has(id) ? 'present' : 'absent';
    if (g === 'lets-go-pikachu-lets-go-eevee') {
      if (kind === 'formes') {
        const entry = table(g, FORMATS_DATA)[id] as Listed | undefined;
        return entry ? verdictOf(entry, group.generation) : 'unlisted';
      }
      if (kind === 'moves') {
        const override = table(g, 'Moves')[id] as Listed | undefined;
        const base = get(forGen(7), 'moves', id);
        return verdictOf(override && 'isNonstandard' in override ? { ...base, isNonstandard: override.isNonstandard } : base, 7, ['LGPE']);
      }
    }
    if ((kind === 'formes' || kind === 'moves') && DEX_MOD_FORMES_AND_MOVES.has(g)) return verdictOf(get(forMod(g), kind, id), group.generation);
    if (kind === 'items' && DEX_MOD_ITEMS.has(g)) return verdictOf(get(forMod(g), kind, id), group.generation);
    return verdictOf(get(forGen(group.generation), kind, id), group.generation);
  };
}

/** The scope of each partial cell: Shadow moves in Colosseum and XD, battle items (the mod's own item table) in BDSP. */
export function createScope(): (group: PresenceGroup, kind: PresenceKind, entity: PresenceEntity) => boolean {
  const bdspItems = table('brilliant-diamond-shining-pearl', 'Items');
  return (group, kind, entity) => {
    if (kind === 'moves' && (SHADOW_GROUPS.includes(group.id))) return entity.type === 'shadow';
    if (kind === 'items' && group.id === 'brilliant-diamond-shining-pearl') return entity.showdown !== undefined && entity.showdown in bdspItems;
    throw new Error(`${group.id} has no partial scope for ${kind}`);
  };
}
