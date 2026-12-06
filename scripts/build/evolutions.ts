import { resolveRow, type Crosswalk, type Resolution, type Resource } from '../ids/crosswalk.ts';
import { toId } from '../ids/toId.ts';
import { EVOLUTION_EVENTS, EvolutionChainSchema, type Condition, type EvolutionChain, type EvolutionMethod, type Forme, type Species } from '../schema/index.ts';
import type { RawEvolutionChain, RawEvolutionRow } from '../pipeline/rawTypes';
import { parseConditionExpression } from './evolutionExpression.ts';
import { modDropsEdge, type ModEdges } from './evolutionMods.ts';

export interface ImpliedEntry { condition: Condition; source: string }
export interface RockEntry { rock: 'moss' | 'ice'; source: string }

export interface EvolutionInputs {
  rows: readonly RawEvolutionRow[];
  chains: readonly RawEvolutionChain[];
  /** PokeAPI nature rows, ordered by id. The row's `nature_bitmask` bit k is the nature with PokeAPI id k+1. */
  natures: readonly { id: number; name: string }[];
  crosswalk: Crosswalk;
  /** Every `pokemon-form` row's resolution by row name (spec 8.2). */
  formResolutions: Readonly<Record<string, Resolution>>;
  species: Readonly<Record<string, Species>>;
  formes: Readonly<Record<string, Forme>>;
  items: ReadonlySet<string>;
  moves: ReadonlySet<string>;
  types: ReadonlySet<string>;
  natureIds: ReadonlySet<string>;
  abilities: ReadonlySet<string>;
  /** PokeAPI location names as IDs. Every location ships (spec 11), so an evolution location always resolves. */
  locations: ReadonlySet<string>;
  /** PokeAPI region names as IDs (spec 5.5, region vocabulary). */
  regions: ReadonlySet<string>;
  /** Event → conditions PokeAPI doesn't carry (spec 8.3). */
  implied: Readonly<Record<string, readonly ImpliedEntry[]>>;
  /** Evolved forme → rock, for `near_special_rock`. */
  rocks: Readonly<Record<string, RockEntry>>;
  /** PokeAPI-only required form row → the condition it becomes (Rockruff Own Tempo). */
  formConditions: Readonly<Record<string, ImpliedEntry>>;
  /**
   * `exceptions/evolution-source-errors.json`: PokeAPI rows known to be wrong (spec 7). A listed row is removed, never replaced, and
   * `allows` is called once per row so a listed row that vanishes upstream is stale. Key `<from>><to>|<event>|<conditions JSON>|<version group>`.
   */
  sourceErrors?: { allows(key: string): boolean };
  /** What the Let's Go, BDSP and Legends: Arceus mods say about edges, by version group. See `loadModPruning`. */
  modPruning?: Readonly<Record<string, ModEdges>>;
  /** Version group → its place in game order, for sorting `absentIn`. */
  groupOrder?: Readonly<Record<string, number>>;
}

/** The key of a PokeAPI evolution row in `exceptions/evolution-source-errors.json`. */
export function sourceErrorKey(from: Endpoint, to: Endpoint, event: string, conditions: readonly Condition[], group: string): string {
  const end = (e: Endpoint) => (e.appearance ? `${e.forme}/${e.appearance}` : e.forme);
  return `${end(from)}>${end(to)}|${event}|${JSON.stringify(conditions)}|${group}`;
}

export interface EvolutionBuild {
  chains: Record<string, EvolutionChain>;
  notes: string[];
}

/** The order conditions are listed in a method, the order of the catalogue in spec 8.3. */
const CONDITION_ORDER: readonly Condition['kind'][] = [
  'level', 'friendship', 'affection', 'beauty', 'timeOfDay', 'fullMoon', 'gender', 'heldItem', 'useItem', 'knowsMove', 'knowsMoveType',
  'location', 'nearRock', 'region', 'partySpecies', 'partyType', 'tradePartner', 'relativeStats', 'overworldRain', 'upsideDown', 'multiplayer',
  'moveUsed', 'steps', 'damageTaken', 'criticalHits', 'defeatedLeaders', 'itemCount', 'candy', 'nature', 'ability', 'individualChance', 'spin',
];

type Endpoint = { forme: string; appearance?: string };
const EVENTS: ReadonlySet<string> = new Set(EVOLUTION_EVENTS);
const RELATIVE_STATS: Record<number, 'atk>def' | 'atk=def' | 'atk<def'> = { 1: 'atk>def', 0: 'atk=def', [-1]: 'atk<def' };

/**
 * Builds the evolution chains (spec 8). Throws on any row it cannot resolve, and never writes a placeholder.
 */
export function buildEvolutions(input: EvolutionInputs): EvolutionBuild {
  const errors: string[] = [];
  const notes: string[] = [];
  const speciesIds: ReadonlySet<string> = new Set(Object.keys(input.species));

  const rawById = new Map<number, { name: string; from: number | null; chain: RawEvolutionChain }>();
  const rawByName = new Map<string, number>();
  for (const chain of input.chains) {
    for (const s of chain.pokemonspecies) {
      rawById.set(s.id, { name: s.name, from: s.evolves_from_species_id, chain });
      rawByName.set(s.name, s.id);
    }
  }
  const rootOf = (id: number): number => {
    let at = id;
    for (let hops = 0; hops < 20; hops += 1) {
      const from = rawById.get(at)?.from;
      if (from === null || from === undefined) return at;
      at = from;
    }
    throw new Error(`species ${id} has a cyclic evolves_from chain`);
  };
  const speciesOf = (name: string): string | undefined => {
    const r = resolveRow(input.crosswalk, 'pokemon-species', { name }, speciesIds);
    if (r.kind === 'id' && speciesIds.has(r.id)) return r.id;
    errors.push(`PokeAPI species ${name} resolves to ${r.kind}${r.kind === 'id' ? ` ${r.id}` : ''}, not a species`);
    return undefined;
  };

  const ref = (resource: Resource, name: string, known: ReadonlySet<string>, id: number | undefined, where: string): string | undefined => {
    const r = resolveRow(input.crosswalk, resource, id === undefined ? { name } : { name, id }, known);
    if (r.kind === 'id' && known.has(r.id)) return r.id;
    if (r.kind === 'unresolved' && known.has(name)) return name;
    errors.push(`${where}: ${resource} ${name} resolves to ${r.kind}${r.kind === 'id' ? ` ${r.id}, which does not exist` : ''}`);
    return undefined;
  };

  const natureNames = new Map(input.natures.map(n => [n.id, n.name]));
  const usedRocks = new Set<string>();
  const usedFormConditions = new Set<string>();

  interface Edge { from: Endpoint; to: Endpoint; methods: Map<string, EvolutionMethod & { rank: number[] }> }
  const edgesByChain = new Map<number, Map<string, Edge>>();

  for (const row of input.rows) {
    const where = `evolution row ${row.id} (${row.pokemonspecy.name})`;
    const evolvedRaw = rawByName.get(row.pokemonspecy.name);
    const evolved = evolvedRaw === undefined ? undefined : rawById.get(evolvedRaw);
    if (!evolved || evolved.from === null) { errors.push(`${where}: species is not an evolved member of a chain`); continue; }
    const fromRaw = rawById.get(evolved.from);
    const evolvedSpecies = speciesOf(row.pokemonspecy.name);
    const fromSpecies = fromRaw ? speciesOf(fromRaw.name) : undefined;
    if (!evolvedSpecies || !fromSpecies) continue;

    const defaultForme = (speciesId: string) => input.species[speciesId]!.formes[0]!;
    const formCondition = row.required_pokemon_form ? input.formConditions[row.required_pokemon_form.name] : undefined;
    if (formCondition) usedFormConditions.add(row.required_pokemon_form!.name);

    const endpoint = (form: { name: string } | null, fallbackSpecies: string, side: string): Endpoint | 'drop' | undefined => {
      if (!form || (side === 'from' && formCondition)) return { forme: defaultForme(fallbackSpecies) };
      const r = input.formResolutions[form.name];
      if (!r) { errors.push(`${where}: ${side} form row ${form.name} is not a PokeAPI pokemon-form row`); return undefined; }
      if (r.kind === 'drop') return 'drop';
      if (r.kind === 'id') return { forme: r.id };
      if (r.kind === 'appearance') return { forme: r.forme, appearance: r.appearance };
      errors.push(`${where}: ${side} form row ${form.name} resolves to ${r.kind}`);
      return undefined;
    };
    const from = endpoint(row.required_pokemon_form, fromSpecies, 'from');
    const to = endpoint(row.evolved_pokemon_form, evolvedSpecies, 'to');
    if (from === 'drop' || to === 'drop') { notes.push(`${where}: dropped with its form row`); continue; }
    if (!from || !to) continue;

    if (!EVENTS.has(row.evolutiontrigger.name)) { errors.push(`${where}: unknown trigger ${row.evolutiontrigger.name}`); continue; }
    const event = row.evolutiontrigger.name as EvolutionMethod['event'];
    const conditions: Condition[] = [];
    const add = (c: Condition | undefined) => { if (c) conditions.push(c); };

    if (row.min_level !== null) add({ kind: 'level', min: row.min_level });
    if (row.min_happiness !== null) add({ kind: 'friendship', min: row.min_happiness });
    if (row.min_affection !== null) add({ kind: 'affection', min: row.min_affection });
    if (row.min_beauty !== null) add({ kind: 'beauty', min: row.min_beauty });
    if (row.time_of_day === 'full-moon') add({ kind: 'fullMoon' });
    else if (row.time_of_day === 'day' || row.time_of_day === 'night' || row.time_of_day === 'dusk') add({ kind: 'timeOfDay', values: [row.time_of_day] });
    else if (row.time_of_day !== '') errors.push(`${where}: unknown time_of_day ${row.time_of_day}`);
    if (row.gender_id === 1) add({ kind: 'gender', value: 'F' });
    else if (row.gender_id === 2) add({ kind: 'gender', value: 'M' });
    else if (row.gender_id !== null) errors.push(`${where}: unknown gender_id ${row.gender_id}`);
    const item = (r: { id: number; name: string } | null) => (r ? ref('item', r.name, input.items, r.id, where) : undefined);
    const held = item(row.ItemByHeldItemId);
    if (held) add({ kind: 'heldItem', item: held });
    const used = item(row.item);
    if (used) add({ kind: 'useItem', item: used });
    if (row.move) { const m = ref('move', row.move.name, input.moves, row.move.id, where); if (m) add({ kind: 'knowsMove', move: m }); }
    if (row.type) { if (input.types.has(row.type.name)) add({ kind: 'knowsMoveType', type: row.type.name }); else errors.push(`${where}: type ${row.type.name} does not exist`); }
    if (row.location) {
      const id = toId(row.location.name);
      if (input.locations.has(id)) add({ kind: 'location', location: id }); else errors.push(`${where}: location ${row.location.name} is not a PokeAPI location`);
    }
    if (row.near_special_rock) {
      const rock = input.rocks[to.forme];
      if (rock) { usedRocks.add(to.forme); add({ kind: 'nearRock', rock: rock.rock }); } else errors.push(`${where}: near_special_rock has no rock for ${to.forme}`);
    }
    if (row.region) {
      const id = toId(row.region.name);
      if (input.regions.has(id)) add({ kind: 'region', region: id }); else errors.push(`${where}: region ${row.region.name} is not a PokeAPI region`);
    }
    if (row.PokemonspecyByPartySpeciesId) { const s = speciesOf(row.PokemonspecyByPartySpeciesId.name); if (s) add({ kind: 'partySpecies', species: s }); }
    if (row.TypeByPartyTypeId) { if (input.types.has(row.TypeByPartyTypeId.name)) add({ kind: 'partyType', type: row.TypeByPartyTypeId.name }); else errors.push(`${where}: type ${row.TypeByPartyTypeId.name} does not exist`); }
    if (row.PokemonspecyByTradeSpeciesId) { const s = speciesOf(row.PokemonspecyByTradeSpeciesId.name); if (s) add({ kind: 'tradePartner', species: s }); }
    if (row.relative_physical_stats !== null) {
      const value = RELATIVE_STATS[row.relative_physical_stats];
      if (value) add({ kind: 'relativeStats', value }); else errors.push(`${where}: unknown relative_physical_stats ${row.relative_physical_stats}`);
    }
    if (row.needs_overworld_rain) add({ kind: 'overworldRain' });
    if (row.turn_upside_down) add({ kind: 'upsideDown' });
    if (row.needs_multiplayer) add({ kind: 'multiplayer' });
    if (row.usedmove) {
      const m = ref('move', row.usedmove.name, input.moves, row.usedmove.id, where);
      if (m === undefined) { /* reported */ } else if (row.min_move_count === null) errors.push(`${where}: used move ${m} has no min_move_count`);
      else add({ kind: 'moveUsed', move: m, times: row.min_move_count });
    } else if (row.min_move_count !== null) errors.push(`${where}: min_move_count without a used move`);
    if (row.min_steps !== null) add({ kind: 'steps', min: row.min_steps });
    if (row.min_damage_taken !== null) add({ kind: 'damageTaken', min: row.min_damage_taken });
    if (row.nature_bitmask !== null && row.nature_bitmask !== 0) {
      const values: string[] = [];
      for (let k = 0; k < 31; k += 1) {
        if (!(row.nature_bitmask & (1 << k))) continue;
        const name = natureNames.get(k + 1);
        const id = name === undefined ? undefined : ref('nature', name, input.natureIds, k + 1, where);
        if (id) values.push(id); else if (name === undefined) errors.push(`${where}: nature_bitmask bit ${k} names no nature`);
      }
      if (values.length) add({ kind: 'nature', values });
    }
    const parsed = parseConditionExpression(row.condition_expression, row.percentage_chance);
    if ('error' in parsed) errors.push(`${where}: ${parsed.error}`);
    else for (const c of parsed) add(c);

    const implied = input.implied[event];
    if (implied === undefined) errors.push(`${where}: event ${event} has no entry in the implied-conditions table`);
    else for (const i of implied) add(i.condition);
    if (formCondition) add(formCondition.condition);

    if (event === 'spin') {
      const sweet = row.ItemByHeldItemId?.name;
      if (!row.evolved_pokemon_form || !sweet || !row.evolved_pokemon_form.name.endsWith(`-${sweet}`)) {
        errors.push(`${where}: sweet check failed, evolved form ${row.evolved_pokemon_form?.name ?? '(none)'} does not end with -${sweet ?? '(no held item)'}`);
      }
    }

    conditions.sort((a, b) => CONDITION_ORDER.indexOf(a.kind) - CONDITION_ORDER.indexOf(b.kind));
    const group = toId(row.versiongroup.name);
    if (input.sourceErrors?.allows(sourceErrorKey(from, to, event, conditions, group))) {
      notes.push(`${where}: removed as a known PokeAPI source error`);
      continue;
    }
    const root = rootOf(evolvedRaw!);
    const chainEdges = edgesByChain.get(root) ?? new Map<string, Edge>();
    edgesByChain.set(root, chainEdges);
    const edgeKey = `${from.forme}/${from.appearance ?? ''}>${to.forme}/${to.appearance ?? ''}`;
    const edge = chainEdges.get(edgeKey) ?? { from, to, methods: new Map() };
    chainEdges.set(edgeKey, edge);
    const methodKey = JSON.stringify([event, conditions]);
    const method = edge.methods.get(methodKey);
    if (method) {
      if (!method.recordedIn.includes(group)) { method.recordedIn.push(group); method.rank.push(row.versiongroup.id); }
      if (row.is_default) method.isDefault = true;
    } else {
      edge.methods.set(methodKey, { event, conditions, recordedIn: [group], isDefault: row.is_default, rank: [row.versiongroup.id] });
    }
  }

  const checkTable = (c: Condition, where: string) => {
    const has = (set: ReadonlySet<string>, kind: string, id: string) => { if (!set.has(id)) errors.push(`${where}: ${kind} ${id} does not exist`); };
    switch (c.kind) {
      case 'heldItem': case 'useItem': case 'itemCount': has(input.items, 'item', c.item); break;
      case 'candy': case 'defeatedLeaders': case 'partySpecies': case 'tradePartner': has(speciesIds, 'species', c.species); break;
      case 'ability': has(input.abilities, 'ability', c.ability); break;
      case 'knowsMove': case 'moveUsed': has(input.moves, 'move', c.move); break;
      default: break;
    }
  };
  for (const [event, entries] of Object.entries(input.implied)) for (const e of entries) checkTable(e.condition, `implied-conditions table, event ${event}`);
  for (const [key, e] of Object.entries(input.formConditions)) checkTable(e.condition, `form-conditions table, "${key}"`);
  for (const event of EVOLUTION_EVENTS) if (!(event in input.implied)) errors.push(`implied-conditions table: event ${event} has no entry`);
  for (const event of Object.keys(input.implied)) if (!EVENTS.has(event)) errors.push(`implied-conditions table: "${event}" is not an evolution event`);
  for (const key of Object.keys(input.rocks)) if (!usedRocks.has(key)) errors.push(`rocks table: "${key}" matches no near_special_rock row`);
  for (const key of Object.keys(input.formConditions)) if (!usedFormConditions.has(key)) errors.push(`form-conditions table: "${key}" matches no required form`);

  /** The groups whose mod drops the step, in game order. A forme with no Showdown ID makes no claim. */
  const absentGroups = (fromForme: string, toForme: string): string[] => {
    const from = input.formes[fromForme]?.sourceIds.showdown;
    const to = input.formes[toForme]?.sourceIds.showdown;
    if (!from || !to) return [];
    const order = input.groupOrder ?? {};
    return Object.entries(input.modPruning ?? {})
      .filter(([, mod]) => modDropsEdge(mod, from, to))
      .map(([group]) => group)
      .sort((a, b) => (order[a] ?? 0) - (order[b] ?? 0) || (a < b ? -1 : 1));
  };

  /** A PokeAPI chain with two roots (Manaphy and Phione) becomes one chain per root, so every species sits in exactly one chain keyed by its root. */
  const chains: Record<string, EvolutionChain> = {};
  for (const raw of input.chains) {
    const members = raw.pokemonspecies;
    const roots = members.filter(s => s.evolves_from_species_id === null);
    if (roots.length === 0) { errors.push(`chain ${raw.id}: no root species`); continue; }
    if (roots.length > 1) notes.push(`PokeAPI chain ${raw.id} has ${roots.length} roots (${roots.map(r => r.name).join(', ')}) and became one chain per root`);
    const baby = raw.item ? ref('item', raw.item.name, input.items, raw.item.id, `chain ${raw.id}`) : undefined;
    if (baby && roots.length > 1) errors.push(`chain ${raw.id}: babyTriggerItem on a chain with several roots`);
    let covered = 0;
    for (const rootRaw of roots) {
      const rootId = speciesOf(rootRaw.name);
      if (!rootId) continue;
      const ordered: string[] = [];
      const queue = [rootRaw];
      while (queue.length) {
        const s = queue.shift()!;
        const id = speciesOf(s.name);
        if (id) ordered.push(id);
        queue.push(...members.filter(m => m.evolves_from_species_id === s.id));
      }
      covered += ordered.length;
      const evolutions = [...(edgesByChain.get(rootRaw.id)?.values() ?? [])].map(e => ({
        from: e.from,
        to: e.to,
        methods: [...e.methods.values()].map(({ rank, ...m }) => ({ ...m, recordedIn: m.recordedIn.map((g, i) => [g, rank[i]!] as const).sort((a, b) => a[1] - b[1]).map(([g]) => g) })),
        absentIn: absentGroups(e.from.forme, e.to.forme),
      }));
      if (chains[rootId]) { errors.push(`chain key ${rootId} is used by two chains`); continue; }
      chains[rootId] = { id: rootId, species: ordered, ...(baby ? { babyTriggerItem: baby } : {}), evolutions };
    }
    if (covered !== members.length) errors.push(`chain ${raw.id}: members do not form trees from their roots`);
  }

  if (errors.length) throw new Error(`evolution build failed with ${errors.length} problem(s):\n  ${errors.slice(0, 40).join('\n  ')}${errors.length > 40 ? `\n  … ${errors.length - 40} more` : ''}`);
  for (const c of Object.values(chains)) EvolutionChainSchema.parse(c);
  return { chains, notes };
}
