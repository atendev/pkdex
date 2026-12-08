import { badArgument, PkdexError } from './errors.js';
import type { Core } from './core.js';
import type { CallOptions, Dex, ViewEvolution, ViewEvolutionNamespace } from './dex.js';
import { speciesOfForme } from './entities.js';
import { evolutionAt, type FormePresence } from './evolutionStatus.js';
import { deepFreeze } from './loader.js';
import type { Evolution, EvolutionChain, FormeRef, VersionGroup } from './records.js';

/** The chain file of a species, or `undefined` for an unknown species. Every species sits in a chain. */
export async function chainOfSpecies(core: Core, speciesId: string, signal?: AbortSignal): Promise<EvolutionChain | undefined> {
  const current = await core.resolveId('species', 'species', speciesId, signal);
  if (current === undefined) return undefined;
  const roots = await core.shared(signal, 'species-chain', () => core.loader.need<Record<string, string>>('indexes/species-chain.json'));
  const root = roots[current];
  if (root === undefined) throw new PkdexError('bad-data', `indexes/species-chain.json has no entry for ${current}`, { path: 'indexes/species-chain.json' });
  return core.loader.need<EvolutionChain>(`evolution-chains/${root}.json`, signal);
}

function normalise(forme: string | FormeRef): { forme: string; appearance?: string } {
  if (typeof forme === 'string') return { forme };
  if (typeof forme !== 'object' || forme === null || typeof forme.forme !== 'string') throw badArgument('evolution: expected a forme ID or a { forme, appearance } pair');
  if (forme.appearance !== undefined && typeof forme.appearance !== 'string') throw badArgument('evolution: appearance must be a string');
  return forme.appearance === undefined ? { forme: forme.forme } : { forme: forme.forme, appearance: forme.appearance };
}

/** An edge end matches a request by forme. A request that names an appearance also needs an end that names no appearance or the same one. */
const matches = (end: { forme: string; appearance?: string }, want: { forme: string; appearance?: string }): boolean =>
  end.forme === want.forme && (want.appearance === undefined || end.appearance === undefined || end.appearance === want.appearance);

/** Edges of the chain that end at `formeId`, whatever the appearance, for the prevo egg walk. */
export async function edgesInto(core: Core, formeId: string, signal?: AbortSignal): Promise<readonly Evolution[]> {
  const species = await speciesOfForme(core, formeId, signal);
  if (species === undefined) return [];
  const chain = await chainOfSpecies(core, species, signal);
  return chain === undefined ? [] : chain.evolutions.filter(e => e.to.forme === formeId);
}

type PresenceOfFormes = (formes: readonly string[], signal?: AbortSignal) => Promise<readonly FormePresence[]>;

/** The evolution reads as of one group. `chain` keeps absent edges, `evolvesInto` and `evolvesFrom` skip them. */
export function buildViewEvolution(plain: Dex['evolution'], group: VersionGroup, presenceOf: PresenceOfFormes): ViewEvolutionNamespace {
  const inGroup = async (edges: readonly Evolution[], signal?: AbortSignal): Promise<ViewEvolution[]> => {
    const ids = [...new Set(edges.flatMap(e => [e.from.forme, e.to.forme]))];
    const found = await presenceOf(ids, signal);
    const presence = new Map(ids.map((id, i) => [id, found[i]!]));
    return edges.map(edge => {
      const { from, to } = edge;
      const at = evolutionAt(edge, { mechanic: group.mechanics.evolution, from: presence.get(from.forme)!, to: presence.get(to.forme)!, group: group.id });
      return { from, to, status: at.status, methods: at.methods.map(({ method: { recordedIn: _, ...method }, recorded }) => ({ ...method, recorded })) };
    });
  };

  const edges = (side: 'evolvesInto' | 'evolvesFrom') => async (forme: string | FormeRef, options?: CallOptions) => {
    const found = (await plain[side](forme as never, options)) as readonly Evolution[] | undefined;
    return found === undefined ? undefined : deepFreeze((await inGroup(found, options?.signal)).filter(e => e.status !== 'absent'));
  };

  return {
    async chain(speciesId, options) {
      const chain = (await plain.chain(speciesId, options)) as EvolutionChain | undefined;
      return chain === undefined ? undefined : (deepFreeze({ ...chain, evolutions: await inGroup(chain.evolutions, options?.signal) }) as never);
    },
    evolvesInto: edges('evolvesInto') as never,
    evolvesFrom: edges('evolvesFrom') as never,
  };
}

export function buildEvolution(core: Core): Dex['evolution'] {
  const edges = async (forme: string | FormeRef, side: 'from' | 'to', options?: CallOptions) => {
    const want = normalise(forme);
    const current = await core.resolveId('formes', 'formes', want.forme, options?.signal);
    if (current === undefined) return undefined;
    const species = (await speciesOfForme(core, current, options?.signal))!;
    const chain = await chainOfSpecies(core, species, options?.signal);
    const target = { ...want, forme: current };
    return (chain?.evolutions ?? []).filter(e => matches(e[side], target));
  };
  return {
    chain: async (speciesId, options) => (await chainOfSpecies(core, speciesId, options?.signal)) as never,
    evolvesInto: async (forme, options) => (await edges(forme, 'from', options)) as never,
    evolvesFrom: async (forme, options) => (await edges(forme, 'to', options)) as never,
  };
}
