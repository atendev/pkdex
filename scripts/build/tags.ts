import { Dex } from '@pkmn/dex';
import { z } from 'zod';
import type { Finding } from '../pipeline/report';
import type { RawPokemonSupplement } from '../pipeline/rawTypes';
import { Id } from '../schema/primitives.ts';
import { SPECIES_TAGS, type Forme, type Species } from '../schema/species.ts';
import type { EvolutionChain } from '../schema/evolution.ts';

export type SpeciesTag = (typeof SPECIES_TAGS)[number];

/** One entry of a curated tag table: the species, why, when it was checked and the official or measured evidence (spec 6.6). */
const TableEntry = z.object({
  id: Id,
  reason: z.string().min(1),
  checked: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  evidence: z.string().min(1),
}).strict();

export const TagTableSchema = z.object({ entries: z.array(TableEntry) }).strict();
export type TagTable = z.infer<typeof TagTableSchema>;

export interface TagInputs {
  species: Readonly<Record<string, Species>>;
  formes: Readonly<Record<string, Forme>>;
  chains: Readonly<Record<string, EvolutionChain>>;
  /** PokeAPI `pokemon` rows (the `rawSpecies` seed), which carry the species flags. */
  rows: readonly RawPokemonSupplement[];
  paradoxAdditions: TagTable;
  starterRoots: TagTable;
  /** The @pkmn tags of a showdown species ID. Defaults to the real Dex. */
  pkmnTags?: (showdownId: string) => readonly string[];
}

export interface TagResult {
  species: Record<string, Species>;
  /** `error` for a table ID that names no species or no chain root, `report` for the table-by-tag notes and the cross-checks. */
  findings: Finding[];
}

const dexTags = (showdownId: string): readonly string[] => Dex.species.get(showdownId).tags ?? [];

/**
 * Report-only exclusion from the paradox genus cross-check; it never feeds a tag.
 * Reason: Koraidon and Miraidon carry the PokeAPI genus "Paradox Pokémon" but are the Loyal Three, tagged `legendary`, not `paradox` (spec 6.6, documented exclusion).
 * Checked 2026-12-02 against the measured `species` seed (is_legendary true, genus "Paradox Pokémon").
 */
const PARADOX_GENUS_EXCLUDED: ReadonlySet<string> = new Set(['koraidon', 'miraidon']);
const PARADOX_GENUS = 'Paradox Pokémon';

/**
 * Derives the species tags (spec 6.6): PokeAPI flags, @pkmn tags and two curated tables, nothing inferred.
 * `starter` expands each root of its table along the stored evolution chain. A species with no tag has no `tags` field.
 */
export function buildTags(input: TagInputs): TagResult {
  const findings: Finding[] = [];
  const error = (message: string) => findings.push({ severity: 'error', check: 'tags', message });
  const report = (check: string, message: string) => findings.push({ severity: 'report', check, message });
  const pkmnTags = input.pkmnTags ?? dexTags;
  const rowByName = new Map(input.rows.map(r => [r.name, r]));

  const table = (name: string, t: TagTable): Set<string> => {
    const ids = new Set<string>();
    for (const entry of t.entries) {
      if (!input.species[entry.id]) error(`${name}: "${entry.id}" is not a species`);
      if (ids.has(entry.id)) error(`${name}: "${entry.id}" is listed twice`);
      ids.add(entry.id);
    }
    return ids;
  };
  const additions = table('paradox-additions', input.paradoxAdditions);
  const roots = table('starter-roots', input.starterRoots);

  const starters = new Set<string>();
  for (const root of roots) {
    const chain = input.chains[root];
    if (!chain) {
      error(`starter-roots: "${root}" is not the root of an evolution chain`);
      continue;
    }
    for (const member of chain.species) starters.add(member);
  }

  const fromTable = { paradox: new Set<string>(), starter: new Set<string>() };
  const covered: string[] = [];
  const crossLegendary: string[] = [];
  const crossMythical: string[] = [];
  const crossParadox: string[] = [];
  const noRow: string[] = [];
  const out: Record<string, Species> = {};

  for (const [id, species] of Object.entries(input.species)) {
    const forme = input.formes[id];
    const pokeapiName = forme?.sourceIds.pokeapi;
    const showdownId = species.sourceIds.showdown ?? forme?.sourceIds.showdown;
    const row = pokeapiName === undefined ? undefined : rowByName.get(pokeapiName);
    const flags = row?.pokemonspecy ?? undefined;
    if (!flags) noRow.push(id);
    const pkmn = showdownId === undefined ? [] : pkmnTags(showdownId);
    const pkmnParadox = pkmn.includes('Paradox');

    const tags = new Set<SpeciesTag>();
    if (flags?.is_legendary) tags.add('legendary');
    if (flags?.is_mythical) tags.add('mythical');
    if (flags?.is_baby) tags.add('baby');
    if (pkmn.includes('Restricted Legendary')) tags.add('restricted-legendary');
    if (pkmn.includes('Sub-Legendary')) tags.add('sub-legendary');
    if (tags.has('restricted-legendary') && tags.has('sub-legendary')) error(`${id}: @pkmn tags it both Restricted Legendary and Sub-Legendary`);
    if (pkmn.includes('Ultra Beast')) tags.add('ultra-beast');
    if (pkmnParadox) tags.add('paradox');
    else if (additions.has(id)) {
      tags.add('paradox');
      fromTable.paradox.add(id);
    }
    if (additions.has(id) && pkmnParadox) covered.push(id);
    if (starters.has(id)) {
      tags.add('starter');
      fromTable.starter.add(id);
    }

    if (flags && (flags.is_legendary !== (tags.has('sub-legendary') || tags.has('restricted-legendary')))) crossLegendary.push(id);
    if (flags && flags.is_mythical !== pkmn.includes('Mythical')) crossMythical.push(id);
    const genus = flags?.pokemonspeciesnames[0]?.genus;
    if (flags && (genus === PARADOX_GENUS && !PARADOX_GENUS_EXCLUDED.has(id)) !== tags.has('paradox')) crossParadox.push(id);

    const ordered = SPECIES_TAGS.filter(t => tags.has(t));
    out[id] = ordered.length > 0 ? { ...species, tags: ordered } : species;
  }

  const countOf = (tag: SpeciesTag) => Object.values(out).filter(s => s.tags?.includes(tag)).length;
  report('tags', `paradox: ${countOf('paradox')} species, ${fromTable.paradox.size} from the paradox-additions table (${[...fromTable.paradox].sort().join(', ') || 'none'}), the rest from @pkmn`);
  report('tags', `starter: ${countOf('starter')} species from ${roots.size} roots in the starter-roots table, expanded along their evolution chains`);
  for (const id of covered.sort()) report('tags', `paradox-additions: "${id}" now carries the @pkmn Paradox tag, so its entry is stale`);
  if (noRow.length > 0) report('tags', `${noRow.length} species have no PokeAPI row and get no PokeAPI flags: ${noRow.sort().slice(0, 10).join(', ')}`);
  const cross = (check: string, label: string, ids: string[]) => {
    if (ids.length > 0) report(check, `${label} disagree on ${ids.length} species: ${ids.sort().join(', ')}`);
  };
  cross('tags:legendary', 'PokeAPI is_legendary and @pkmn Sub-Legendary/Restricted Legendary', crossLegendary);
  cross('tags:mythical', 'PokeAPI is_mythical and @pkmn Mythical', crossMythical);
  cross('tags:paradox', 'the paradox tag and the PokeAPI genus "Paradox Pokémon" (Koraidon and Miraidon excluded)', crossParadox);
  return { species: out, findings };
}
