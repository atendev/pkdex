import { Dex } from '@pkmn/dex';
import { toId } from '../ids/toId.ts';
import { availabilityOf } from './lib/availability.ts';
import type { ExceptionSet } from '../pipeline/exceptions';
import { resolveFormRow, resolveRow, type Crosswalk, type KnownAppearances, type Resolution } from '../ids/crosswalk.ts';
import type { Finding } from '../pipeline/report';
import type { RawFlavorText, RawGameVersion, RawPokemonForm, RawPokemonSupplement, RawSpeciesTraits } from '../pipeline/rawTypes';
import { checkDroppedPokemonRows, checkHeldItemRows, gameOrder, sortHeldItems, type HeldItemRow } from './heldItems.ts';
import { FORME_KINDS, FormeSchema, SpeciesSchema, TRIGGER_CONDITIONS, type Appearance, type Forme, type FormeEvent, type PokeathlonStats, type SimulatorEncounter, type Species, type Trigger } from '../schema/species.ts';
import { simulatorTagsOf } from './lib/simulatorTags.ts';
import { sourceIds } from '../ids/sourceIds.ts';
import { marker } from '../history/markers.ts';
import { FILLED_GAMES, type Pret } from '../history/pret.ts';
import type { Almars } from '../history/almars.ts';
import { ALMARS_GROUPS } from '../history/almars.ts';
import type { Serebii } from '../history/serebii.ts';
import { SEREBII_HELD_GAMES } from '../history/serebii.ts';
import { squash } from '../history/almarsSource.ts';
import type { ShadowSpecies } from './shadowPokemon.ts';
import { unwrap } from './lib/gameText';
import type { TextRedactions } from '../pipeline/redactions';

type DexSpecies = ReturnType<typeof Dex.species.get>;
type FormeKind = (typeof FORME_KINDS)[number];
type TriggerCondition = (typeof TRIGGER_CONDITIONS)[number];

/** One forme of the kind table (`tables/forme-kinds.json`), keyed by the @pkmn forme name (spec 4.4). */
export interface KindEntry {
  kind: FormeKind;
  region?: string;
  /** @pkmn names. Used where @pkmn has no `battleOnly` or `changesFrom` (Eternatus-Eternamax). */
  revertsTo?: string[];
  /** The forme takes its species' learnset where it has no rows of its own (spec 7.4). */
  baseLearnset?: boolean;
}
export type KindTable = Readonly<Record<string, KindEntry>>;
/** The checked-in trigger table (`tables/forme-triggers.json`), keyed by forme ID, for formes @pkmn leaves blank (spec 6.3). */
export type TriggerTable = Readonly<Record<string, Trigger>>;

export interface Absence {
  entity: 'species' | 'forme';
  id: string;
  field: string;
}

export interface SpeciesBuildInput {
  /** PokeAPI `pokemon` rows (the `rawSpecies` seed). */
  pokemonRows: readonly RawPokemonSupplement[];
  /** PokeAPI's English Pokédex entries. */
  flavorTextRows?: readonly RawFlavorText[];
  redactions?: TextRedactions;
  /** PokeAPI `pokemon-species` rows: the habitat and the gender differences. */
  traitRows: readonly RawSpeciesTraits[];
  /** PokeAPI `pokemon-form` rows, each with its numeric id. */
  formRows: readonly (RawPokemonForm)[];
  /** Pokéathlon stats by PokeAPI `pokemon-form` id. */
  pokeathlon?: ReadonlyMap<number, PokeathlonStats>;
  /** Forme ID → the reason its looks can be switched (`tables/switchable-appearances.json`). */
  switchable?: Readonly<Record<string, string>>;
  /** PokeAPI item names, to resolve held items. */
  itemNames: readonly string[];
  /** PokeAPI versions, to sort held items by game order and to check their games. */
  rawGames: readonly RawGameVersion[];
  /** The pret tables. Their wild held items fill the games PokeAPI has none for (Generation 2). */
  pret?: Pret;
  /** Almar's lists of Colosseum and XD. The held items of their Shadow Pokémon fill the rows PokeAPI lacks (ticket 105). */
  almars?: Almars;
  /** Shadow Pokémon by national number. Each goes on the species' base forme. */
  shadowPokemon?: ReadonlyMap<number, ShadowSpecies>;
  /** Serebii's wild held item lists for Brilliant Diamond, Shining Pearl, Scarlet and Violet, which PokeAPI has no rows for (ticket 107). */
  serebii?: Serebii;
  crosswalk: Crosswalk;
  kinds: KindTable;
  triggers: TriggerTable;
  /** Exceptions for the `forme-fixed-gender` check (spec 12.4): key `<formeId>`. A listed forme keeps its @pkmn `fixedGender` although the PokeAPI ratio forbids it. */
  fixedGenderExceptions?: Pick<ExceptionSet, 'allows'>;
  /** Defaults to the real @pkmn Dex. */
  dex?: typeof Dex;
}

/** How the `pokemon-form` rows resolved (spec 5.5, ticket 040). Counts are asserted by the checks module. */
export interface FormResolutionCounts {
  default: { exact: number; entry: number; inherited: number; drop: number };
  nonDefault: { exact: number; entry: number; inherited: number; drop: number };
}

export interface SpeciesBuildResult {
  formResolution: FormResolutionCounts;
  species: Record<string, Species>;
  formes: Record<string, Forme>;
  /** Optional or required fields with no source value, left absent. The checks module matches them against the exceptions file. */
  absences: Absence[];
  /** Report-only notes (spec 6.2 egg-group cross-check, dropped duplicate appearances). */
  notes: string[];
  /** Held item checks 71 to 73 (spec 8) and the report counts for mapped items and dropped PokeAPI Pokémon rows. */
  heldItemFindings: Finding[];
  /** Every `pokemon-form` row's crosswalk resolution by row name, for the evolution step (spec 8.2). */
  formResolutions: Record<string, Resolution>;
  /** Formes with no `pokemon` row, mapped to the non-default `pokemon-form` row they match exactly and that row's `pokemon` row (spec 9.2, ticket 046). */
  formeSpriteRows: Record<string, FormeSpriteRow>;
  /** Formes whose default look comes from the crosswalk → that look's `pokemon-form` row, whose sprites are the forme's own. */
  defaultLookRows: Record<string, string>;
}

export interface FormeSpriteRow {
  /** The `pokemon-form` row the forme reads sprites from. */
  row: string;
  /** The `pokemon` row that form row belongs to. Check 11 compares against it. */
  parent: string;
}

const STAT_KEYS: Record<string, 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe'> = {
  hp: 'hp', attack: 'atk', defense: 'def', 'special-attack': 'spa', 'special-defense': 'spd', speed: 'spe',
};
const REGION_ID = /^[a-z0-9]+$/;

const alphabetical = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const compact = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

const isIncluded = (s: DexSpecies) => s.num > 0 && s.isNonstandard !== 'CAP' && s.isNonstandard !== 'Custom';

/** The @pkmn Dex species that become formes: everything but cosmetic formes, CAP and Custom entries (spec 4.3). */
function formeSpecies(dex: typeof Dex): DexSpecies[] {
  return dex.species.all().filter(s => isIncluded(s) && !s.isCosmeticForme);
}

type Learnset = Awaited<ReturnType<typeof Dex.learnsets.get>>;
type Distribution = NonNullable<Learnset['eventData']>[number];

/** @pkmn's `source` names the game of an event that is not in the generation's main games. */
const EVENT_VERSION_GROUPS: Record<string, string> = {
  gen8bdsp: 'brilliant-diamond-shining-pearl', gen8legends: 'legends-arceus', gen9legends: 'legends-za',
};

/** What an event and a simulator encounter share. */
function distributionOf(dex: typeof Dex, e: Omit<Distribution, 'moves'>, where: string) {
  if (e.level === undefined) throw new Error(`${where}: an event or encounter has no level`);
  return {
    generation: e.generation,
    level: e.level,
    shiny: e.shiny === true ? 'always' as const : e.shiny === 1 ? 'possible' as const : undefined,
    gender: e.gender === 'M' || e.gender === 'F' ? e.gender : undefined,
    nature: e.nature ? toId(e.nature) : undefined,
    abilities: e.abilities?.length ? e.abilities.map(a => toId(dex.abilities.get(a).name)) : undefined,
    hiddenAbility: e.isHidden ? true as const : undefined,
    ivs: e.ivs && Object.keys(e.ivs).length ? e.ivs : undefined,
    ball: e.pokeball ? toId(dex.items.get(e.pokeball).name) : undefined,
  };
}

export function eventsOf(dex: typeof Dex, learnset: Learnset, where: string): FormeEvent[] | undefined {
  const out = (learnset.eventData ?? []).map(e => {
    const versionGroup = e.source === undefined ? undefined : EVENT_VERSION_GROUPS[e.source];
    if (e.source !== undefined && versionGroup === undefined) throw new Error(`${where}: unknown event source ${e.source}`);
    return compact<FormeEvent>({
      ...distributionOf(dex, e, where),
      moves: (e.moves ?? []).map(m => toId(dex.moves.get(m).name)),
      perfectIvs: e.perfectIVs,
      versionGroup,
      emeraldEgg: e.emeraldEventEgg ? true : undefined,
    });
  });
  return out.length ? out : undefined;
}

/** The event facts of one @pkmn entry, for its forme or appearance. */
function simulatorFactsOf(dex: typeof Dex, learnset: Learnset, where: string) {
  const encounters = (learnset.encounters ?? []).map(e => compact<SimulatorEncounter>({ ...distributionOf(dex, e, where), maxEggMoves: e.maxEggMoves }));
  return compact({
    events: eventsOf(dex, learnset, where),
    eventOnly: learnset.eventOnly ? true as const : undefined,
    simulatorEncounters: encounters.length ? encounters : undefined,
  });
}

function pkmnTrigger(s: DexSpecies): Trigger | undefined {
  const items = s.requiredItems?.length ? s.requiredItems : s.requiredItem ? [s.requiredItem] : undefined;
  const trigger = compact<Trigger>({
    items: items?.map(toId),
    ability: s.requiredAbility ? toId(s.requiredAbility) : undefined,
    move: s.requiredMove ? toId(s.requiredMove) : undefined,
    teraType: s.requiredTeraType ? toId(s.requiredTeraType) : undefined,
  });
  return Object.keys(trigger).length ? trigger : undefined;
}

const speciesIdOf = (s: DexSpecies) => toId(s.baseSpecies);
const idOfName = (dex: typeof Dex, name: string) => toId(dex.species.get(name).name);

/** Builds the species and forme records (spec 4, 6.2, 6.3). Throws on any source that cannot be resolved, never writes a placeholder (spec 6.1). */
export async function buildSpecies(input: SpeciesBuildInput): Promise<SpeciesBuildResult> {
  const dex = input.dex ?? Dex;
  const { crosswalk: cw } = input;
  const absences: Absence[] = [];
  const notes: string[] = [];
  const errors: string[] = [];

  // A crosswalk appearance entry whose `${forme}-${appearance}` is a non-cosmetic @pkmn species turns that species into an appearance of the forme (the Vivillon Poke Ball pattern).
  const promoted = new Map<string, { forme: string; appearance: string }>();
  for (const e of cw.entries) {
    if (e.resource !== 'pokemon-form' || e.kind !== 'appearance') continue;
    const sp = dex.species.get(`${e.forme}-${e.appearance}`);
    if (isIncluded(sp) && !sp.isCosmeticForme && toId(sp.name) === `${e.forme}-${e.appearance}`) promoted.set(toId(sp.name), { forme: e.forme, appearance: e.appearance });
  }
  const all = formeSpecies(dex).filter(s => !promoted.has(toId(s.name)));
  const byFormeId = new Map<string, DexSpecies>();
  for (const s of all) {
    const id = toId(s.name);
    if (byFormeId.has(id)) throw new Error(`two @pkmn species share the forme ID ${id}`);
    byFormeId.set(id, s);
    const owner = speciesIdOf(s);
    if (id !== owner && !id.startsWith(`${owner}-`)) throw new Error(`forme ${id} is not its species ID ${owner} or prefixed by it (spec 5.3)`);
  }
  const defaults = new Map<string, DexSpecies>();
  for (const s of all) if (s.baseSpecies === s.name) defaults.set(speciesIdOf(s), s);
  for (const s of all) if (!defaults.has(speciesIdOf(s))) throw new Error(`species ${speciesIdOf(s)} has no default forme`);
  const knownFormes: ReadonlySet<string> = new Set(byFormeId.keys());
  const speciesIds: ReadonlySet<string> = new Set(defaults.keys());

  for (const name of Object.keys(input.kinds)) {
    if (!byFormeId.has(toId(name))) errors.push(`forme kind table: "${name}" matches no forme`);
  }
  for (const id of Object.keys(input.triggers)) {
    if (!byFormeId.has(id)) errors.push(`forme trigger table: "${id}" matches no forme`);
  }

  // PokeAPI `pokemon` rows → formes (primary rows carry the data).
  const pokemonRes = new Map<string, Resolution>();
  const formeRow = new Map<string, RawPokemonSupplement>();
  for (const row of input.pokemonRows) {
    const r = resolveRow(cw, 'pokemon', { name: row.name, id: row.id }, knownFormes);
    pokemonRes.set(row.name, r);
    if (r.kind === 'unresolved') errors.push(`crosswalk: pokemon row ${row.name} has no match and no entry`);
    else if (r.kind === 'id') {
      if (!knownFormes.has(r.id)) errors.push(`crosswalk: pokemon row ${row.name} targets ${r.id}, which is not a forme`);
      else if (r.primary) {
        if (formeRow.has(r.id)) errors.push(`crosswalk: forme ${r.id} would take two PokeAPI pokemon rows (${formeRow.get(r.id)!.name}, ${row.name})`);
        formeRow.set(r.id, row);
      }
    }
  }

  // Appearances from @pkmn. Default appearances need an entry, so exact names cover the others only (spec 5.5).
  const appearancesOf = new Map<string, { appearance: Appearance; defaultLook: boolean }[]>();
  const formRowsByName = new Map(input.formRows.map(r => [r.name, r]));
  const lookEntries = cw.entries.flatMap(e => (e.resource === 'pokemon-form' && e.kind === 'appearance' ? [e] : []));
  // A forme with a `default` entry takes all its looks from the crosswalk, because @pkmn does not model them.
  const listed = new Set(lookEntries.filter(e => e.default).map(e => e.forme));
  const knownAppearances = new Map<string, { forme: string; appearance: string }>();
  for (const [speciesId, d] of defaults) {
    const owned = (d.cosmeticFormes ?? []).filter(n => isIncluded(dex.species.get(n)));
    if (!owned.length || listed.has(toId(d.name))) continue;
    if (!d.baseForme) throw new Error(`forme ${speciesId} has appearances and an empty baseForme (spec 5.3)`);
    const formeId = toId(d.name);
    const baseId = toId(d.baseForme);
    const list: { appearance: Appearance; defaultLook: boolean }[] = [
      { appearance: { id: baseId, name: d.baseForme, sourceIds: sourceIds(d.id) }, defaultLook: true },
    ];
    for (const full of owned) {
      const cos = dex.species.get(full);
      const name = full.slice(d.baseSpecies.length + 1);
      const id = toId(name);
      if (id === baseId) {
        notes.push(`appearance ${full} dropped: it duplicates the default appearance of ${formeId}`);
        continue;
      }
      if (list.some(a => a.appearance.id === id)) throw new Error(`forme ${formeId}: duplicate appearance ${id}`);
      list.push({ appearance: { id, name, sourceIds: sourceIds(cos.id) }, defaultLook: false });
      knownAppearances.set(`${formeId}-${id}`, { forme: formeId, appearance: id });
    }
    appearancesOf.set(formeId, list);
  }
  for (const formeId of listed) {
    const s = byFormeId.get(formeId);
    // A wrong forme ID fails below, where its form rows name an appearance that does not exist.
    if (!s) continue;
    const entries = lookEntries.filter(e => e.forme === formeId).sort((a, b) => Number(b.default ?? false) - Number(a.default ?? false));
    if (entries.filter(e => e.default).length !== 1) throw new Error(`forme ${formeId}: more than one default appearance entry`);
    const list = entries.map(e => {
      const isBase = !!e.default && !!s.baseForme && toId(s.baseForme) === e.appearance;
      const sp = dex.species.get(`${formeId}-${e.appearance}`);
      const own = isBase ? s : sp.exists && toId(sp.name) === `${formeId}-${e.appearance}` ? sp : undefined;
      const row = formRowsByName.get(String(e.row));
      const name = isBase ? s.baseForme : own ? own.name.slice(own.baseSpecies.length + 1) : row?.pokemonformnames[0]?.name;
      if (!name) errors.push(`forme ${formeId}: appearance ${e.appearance} has no English name`);
      return { appearance: { id: e.appearance, name: name ?? e.appearance, sourceIds: sourceIds(own?.id) }, defaultLook: !!e.default };
    });
    appearancesOf.set(formeId, list);
  }
  for (const [full, { forme, appearance }] of promoted) {
    const sp = dex.species.get(full);
    const list = appearancesOf.get(forme);
    if (!list) { errors.push(`crosswalk: appearance entry ${forme}/${appearance} names a forme with no appearances`); continue; }
    if (list.some(a => a.appearance.id === appearance)) continue;
    list.push({ appearance: { id: appearance, name: sp.name.slice(sp.baseSpecies.length + 1), sourceIds: sourceIds(sp.id) }, defaultLook: false });
    knownAppearances.set(full, { forme, appearance });
  }
  const appearancePokeapi = new Map<string, string>();
  const formResolution: FormResolutionCounts = {
    default: { exact: 0, entry: 0, inherited: 0, drop: 0 },
    nonDefault: { exact: 0, entry: 0, inherited: 0, drop: 0 },
  };
  const formResolutions: Record<string, Resolution> = {};
  const pokemonByName = new Map(input.pokemonRows.map(r => [r.name, r]));
  /** Formes with no `pokemon` row of their own (the Arceus and Silvally types) take their numbers from the pokemon their form row belongs to. */
  const formRowParent = new Map<string, RawPokemonSupplement>();
  const formRowName = new Map<string, string>();
  /** Forme ID, or `forme/appearance`, → its primary `pokemon-form` row. */
  const primaryFormRow = new Map<string, RawPokemonForm>();
  for (const row of input.formRows) {
    if (!row.pokemon) { errors.push(`pokemon-form row ${row.name} has no pokemon row`); continue; }
    const parent = pokemonRes.get(row.pokemon.name) ?? { kind: 'unresolved' as const };
    const r = resolveFormRow(cw, { name: row.name, isDefault: row.is_default, pokemonName: row.pokemon.name }, knownFormes, knownAppearances as KnownAppearances, parent);
    formResolutions[row.name] = r;
    if (r.kind === 'unresolved') errors.push(`crosswalk: pokemon-form row ${row.name} has no match and no entry`);
    else {
      const bucket = formResolution[row.is_default ? 'default' : 'nonDefault'];
      if (r.kind === 'drop') bucket[r.from !== undefined ? 'inherited' : 'drop']++;
      else if (r.kind !== 'split') bucket[r.via === 'exact' ? 'exact' : r.via === 'inherit' ? 'inherited' : 'entry']++;
    }
    if (r.kind === 'unresolved') continue;
    if (r.kind === 'appearance') {
      if (!appearancesOf.get(r.forme)?.some(a => a.appearance.id === r.appearance)) errors.push(`crosswalk: pokemon-form row ${row.name} targets ${r.forme}/${r.appearance}, which is not an appearance`);
      else if (r.primary) {
        appearancePokeapi.set(`${r.forme}/${r.appearance}`, row.name);
        primaryFormRow.set(`${r.forme}/${r.appearance}`, row);
      }
    } else if (r.kind === 'id') {
      if (r.primary) primaryFormRow.set(r.id, row);
      if (!knownFormes.has(r.id)) errors.push(`crosswalk: pokemon-form row ${row.name} targets ${r.id}, which is not a forme`);
      else if (r.primary && r.via === 'exact' && !row.is_default) {
        const owner = pokemonByName.get(row.pokemon.name);
        if (owner) {
          formRowParent.set(r.id, owner);
          formRowName.set(r.id, row.name);
        }
      }
    }
  }

  // Egg groups: @pkmn names are the IDs (spec 5.2).
  const eggGroupIds = new Set<string>();
  for (const s of all) for (const g of s.eggGroups) eggGroupIds.add(toId(g));

  // Held items resolve through the item crosswalk.
  const pkmnItemIds = new Set(dex.items.all().map(i => toId(i.name)));
  const itemEntries = cw.byRow.get('item');
  const knownItems = new Set([...pkmnItemIds, ...input.itemNames.filter(n => !itemEntries?.has(n))]);

  const order = gameOrder(input.rawGames);
  const gameNames: ReadonlySet<string> = new Set(order.keys());
  const heldItemFindings: Finding[] = [];
  const itemNameByKey = new Map(input.itemNames.map(name => [squash(name), name] as const));
  const mappedItems = new Map<string, number>();
  /** Check 72: an item that resolves to a drop or to nothing fails the build. A mapped item is counted in the report. */
  const resolveHeldItem = (name: string, where: string): string | undefined => {
    const r = resolveRow(cw, 'item', { name }, knownItems);
    if (r.kind === 'id') {
      if (r.via !== 'exact') mappedItems.set(`${name} to ${r.id}`, (mappedItems.get(`${name} to ${r.id}`) ?? 0) + 1);
      return r.id;
    }
    heldItemFindings.push({ severity: 'error', check: 'held-item-resolution', message: `${where}: held item ${name} resolves to ${r.kind}` });
    return undefined;
  };

  const speciesRow = (speciesId: string): RawPokemonSupplement | undefined => {
    const rows = [...formeRow].filter(([formeId]) => speciesIdOf(byFormeId.get(formeId)!) === speciesId).map(([, row]) => row);
    return formeRow.get(speciesId) ?? rows.find(r => r.is_default && r.pokemonspecy) ?? rows.find(r => r.pokemonspecy);
  };

  /**
   * PokeAPI can give a species with a male and a female forme the share of one forme (Oinkologne, ticket 164). Evolution keeps
   * the gender, so the species' own ratio is its pre-evolution's. `undefined` when the rate stands or no pre-evolution has one.
   */
  const genderSplitRate = (d: DexSpecies, speciesId: string, rate: number | null): number | undefined => {
    if ((rate !== 0 && rate !== 8) || !d.prevo) return undefined;
    const fixed = new Set(all.filter(s => speciesIdOf(s) === speciesId).map(s => s.gender));
    if (!fixed.has('M') || !fixed.has('F')) return undefined;
    return speciesRow(speciesIdOf(dex.species.get(d.prevo)))?.pokemonspecy?.gender_rate ?? undefined;
  };

  const versionOrder = gameOrder(input.rawGames);
  const flavorText = new Map<string, NonNullable<Species['flavorText']>>();
  for (const { pokemonspecy, version, flavor_text } of input.flavorTextRows ?? []) {
    if (!versionOrder.has(version.name)) { errors.push(`flavor text of ${pokemonspecy.name}: ${version.name} is not a game`); continue; }
    const entries = flavorText.get(pokemonspecy.name) ?? [];
    flavorText.set(pokemonspecy.name, entries);
    entries.push({ game: version.name, text: unwrap(flavor_text) });
  }
  for (const entries of flavorText.values()) entries.sort((a, b) => versionOrder.get(a.game)! - versionOrder.get(b.game)!);
  input.redactions?.removeFlavorText('species', flavorText);
  const traitsByName = new Map(input.traitRows.map(r => [r.name, r]));
  const species: Record<string, Species> = {};
  const formes: Record<string, Forme> = {};

  const appearanceFacts = new Map<string, ReturnType<typeof simulatorFactsOf>>();
  for (const [full, { forme, appearance }] of knownAppearances) {
    const learnset = await dex.learnsets.get(dex.species.get(full).id);
    appearanceFacts.set(`${forme}/${appearance}`, simulatorFactsOf(dex, learnset, `appearance ${forme}/${appearance}`));
  }

  const orderedSpecies = [...defaults.values()].sort((a, b) => a.num - b.num || alphabetical(a.id, b.id));
  for (const d of orderedSpecies) {
    const speciesId = speciesIdOf(d);
    const row = speciesRow(speciesId);
    const src = row?.pokemonspecy ?? undefined;
    if (!src) { errors.push(`species ${speciesId}: no PokeAPI pokemon row carries its species data`); continue; }
    const need = <T>(value: T | null | undefined, field: string): T | undefined => {
      if (value === null || value === undefined) { errors.push(`species ${speciesId}: ${field} has no source value`); return undefined; }
      return value;
    };
    const resolved = resolveRow(cw, 'pokemon-species', { name: src.name }, speciesIds);
    if (resolved.kind !== 'id' || resolved.id !== speciesId) errors.push(`species ${speciesId}: PokeAPI species ${src.name} resolves to ${JSON.stringify(resolved)}`);
    const eggGroups: string[] = [];
    for (const g of src.pokemonegggroups) {
      const r = resolveRow(cw, 'egg-group', { name: g.egggroup.name }, eggGroupIds);
      if (r.kind === 'id') eggGroups.push(r.id);
      else errors.push(`species ${speciesId}: egg group ${g.egggroup.name} resolves to ${r.kind}`);
    }
    const pkmnGroups = d.eggGroups.map(toId);
    if (eggGroups.join() !== pkmnGroups.join() && [...eggGroups].sort().join() !== [...pkmnGroups].sort().join()) {
      notes.push(`egg groups of ${speciesId}: PokeAPI ${eggGroups.join('/')} vs @pkmn ${pkmnGroups.join('/')}`);
    }
    const splitRate = genderSplitRate(d, speciesId, src.gender_rate);
    if (splitRate !== undefined) notes.push(`species ${speciesId}: genderRatio ${splitRate} is ${d.prevo}'s, PokeAPI's ${src.gender_rate} is one gender forme's share`);
    const rate = splitRate ?? need(src.gender_rate, 'genderRatio');
    const order = (d.formeOrder ?? [d.name]).filter(n => byFormeId.has(toId(n)) && speciesIdOf(dex.species.get(n)) === speciesId);
    /** @pkmn's `formeOrder` repeats names (Zygarde, Minior), so the list is deduplicated in first-seen order. */
    const formeIds = [...new Set(order.map(toId))];
    for (const s of all) if (speciesIdOf(s) === speciesId && !formeIds.includes(toId(s.name))) formeIds.push(toId(s.name));
    const traits = traitsByName.get(src.name);
    if (!traits) errors.push(`species ${speciesId}: no PokeAPI species trait row`);
    const record = compact<Species>({
      id: speciesId,
      name: d.name,
      sourceIds: sourceIds(d.id, src.name),
      introducedIn: d.gen,
      num: d.num,
      category: need(src.pokemonspeciesnames[0]?.genus, 'category'),
      catchRate: need(src.capture_rate, 'catchRate'),
      baseFriendship: need(src.base_happiness, 'baseFriendship'),
      growthRate: need(src.growthrate?.name, 'growthRate'),
      eggGroups,
      hatchCycles: need(src.hatch_counter, 'hatchCycles'),
      canHatch: d.canHatch || undefined,
      genderRatio: rate === undefined ? undefined : rate === -1 ? 'genderless' : { female: rate },
      color: need(src.pokemoncolor?.name, 'color'),
      shape: need(src.pokemonshape?.name, 'shape'),
      habitat: traits?.pokemonhabitat?.name,
      genderDifferences: traits?.has_gender_differences ? true : undefined,
      flavorText: flavorText.get(src.name),
      formes: formeIds,
    } as Species);
    species[speciesId] = record;
  }

  for (const s of all.sort((a, b) => a.num - b.num || alphabetical(toId(a.name), toId(b.name)))) {
    const id = toId(s.name);
    const speciesId = speciesIdOf(s);
    const isDefault = s.baseSpecies === s.name;
    const ownRow = formeRow.get(id);
    const row = ownRow ?? formRowParent.get(id);
    const parent = species[speciesId];
    const kindEntry: KindEntry | undefined = isDefault ? { kind: 'default' } : input.kinds[s.name];
    if (!kindEntry) { errors.push(`forme ${id}: "${s.name}" is not in the forme kind table`); continue; }
    if (kindEntry.region !== undefined && !REGION_ID.test(kindEntry.region)) errors.push(`forme ${id}: bad region ${kindEntry.region}`);

    const changesFrom = s.changesFrom ? idOfName(dex, s.changesFrom) : undefined;
    const battleOnly = s.battleOnly ? (Array.isArray(s.battleOnly) ? s.battleOnly : [s.battleOnly]).map(n => idOfName(dex, n)) : undefined;
    const tableRevert = kindEntry.revertsTo?.map(n => idOfName(dex, n));
    let revertsTo = battleOnly ?? tableRevert;
    if (battleOnly && tableRevert) errors.push(`forme ${id}: the kind table gives revertsTo but @pkmn has battleOnly`);
    if (!revertsTo && kindEntry.kind === 'gmax' && changesFrom) revertsTo = [changesFrom];
    if (['mega', 'primal', 'gmax'].includes(kindEntry.kind) && !revertsTo) errors.push(`forme ${id}: kind ${kindEntry.kind} is battle-only but has no revert target`);

    let trigger: Trigger | undefined;
    const fromPkmn = pkmnTrigger(s);
    const fromTable = input.triggers[id];
    if (changesFrom || revertsTo) {
      if (fromPkmn && fromTable) errors.push(`forme ${id}: the trigger table entry is stale, @pkmn has a trigger`);
      trigger = fromPkmn ?? fromTable;
      if (!trigger) errors.push(`forme ${id}: linked forme has no trigger (spec 6.3)`);
    } else if ((fromPkmn && !isDefault) || fromTable) {
      errors.push(`forme ${id}: has a trigger but no changesFrom or revertsTo`);
    }
    if (trigger?.condition && !(TRIGGER_CONDITIONS as readonly string[]).includes(trigger.condition as TriggerCondition)) errors.push(`forme ${id}: unknown trigger condition ${trigger.condition}`);

    const ratio = parent?.genderRatio;
    let fixedGender: 'M' | 'F' | undefined = s.gender === 'M' || s.gender === 'F' ? s.gender : undefined;
    if (fixedGender && ratio !== undefined) {
      if (ratio === 'genderless' || (fixedGender === 'F' && ratio.female === 0) || (fixedGender === 'M' && ratio.female === 8)) {
        if (input.fixedGenderExceptions?.allows(id)) notes.push(`forme ${id}: fixedGender ${fixedGender} kept by exception although the species ratio forbids it`);
        else {
          errors.push(`forme ${id}: fixedGender ${fixedGender} is not allowed by its species ratio`);
          fixedGender = undefined;
        }
      }
    }

    const efforts: Partial<Record<'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe', number>> = {};
    for (const st of row?.pokemonstats ?? []) {
      const key = STAT_KEYS[st.stat.name];
      if (key && st.effort > 0) efforts[key] = st.effort;
    }
    const evYield = Object.keys(efforts).length ? efforts : undefined;
    const baseExperience = row?.base_experience ?? undefined;
    const weight = s.weightkg > 0 ? s.weightkg : undefined;
    if (weight !== undefined && ownRow?.weight != null && Math.abs(ownRow.weight / 10 - weight) > 0.05) {
      notes.push(`weight of ${id}: @pkmn ${weight} kg vs PokeAPI ${ownRow.weight / 10} kg`);
    }
    const height = row?.height != null ? row.height / 10 : undefined;
    if (evYield === undefined) absences.push({ entity: 'forme', id, field: 'evYield' });
    if (baseExperience === undefined) absences.push({ entity: 'forme', id, field: 'baseExperience' });
    if (weight === undefined) absences.push({ entity: 'forme', id, field: 'weight' });
    if (height === undefined) absences.push({ entity: 'forme', id, field: 'height' });
    /** A known hole holds a `no-source` marker (spec 3.1). A Gigantamax weight does not apply, so it stays left out. */
    const noSource = marker('no-source');
    const heldWeight = weight ?? (kindEntry.kind === 'gmax' ? undefined : noSource);

    const rawHeld = (row?.pokemonitems ?? []).flatMap(h => {
      const item = resolveHeldItem(h.item.name, `forme ${id}`);
      return item === undefined ? [] : [{ item, game: h.version.name, rarity: h.rarity }];
    });
    const pretHeld = input.pret ? FILLED_GAMES.flatMap(game => input.pret!.heldItems(id, game)) : [];
    // A Shadow Pokémon of Colosseum or XD always holds its item. PokeAPI's rows win, and the lists add only the (item, game) pairs it lacks.
    const almarsHeld: HeldItemRow[] = input.almars ? ALMARS_GROUPS.flatMap(game => input.almars!.heldItems(id, game).flatMap(h => {
      const name = itemNameByKey.get(h.item);
      const item = name === undefined ? undefined : resolveHeldItem(name, `forme ${id}`);
      return item === undefined || rawHeld.some(r => r.item === item && r.game === game) ? [] : [{ item, game, rarity: h.rarity }];
    })) : [];
    // The lists name species, so only the species' base forme takes a row. PokeAPI's rows win, and a list adds only the (item, game) pairs it lacks.
    const serebiiHeld: HeldItemRow[] = input.serebii ? SEREBII_HELD_GAMES.flatMap(game => input.serebii!.heldItems(id, s.num, game).flatMap(h => {
      const name = input.serebii!.itemName(h.item) ?? itemNameByKey.get(h.item);
      if (name === undefined) { heldItemFindings.push({ severity: 'error', check: 'held-item-resolution', message: `forme ${id}: the Serebii held item ${h.item} is no PokeAPI item and has no entry in tables/serebii-names.json` }); return []; }
      const item = resolveHeldItem(name, `forme ${id}`);
      return item === undefined || rawHeld.some(r => r.item === item && r.game === game) ? [] : [{ item, game, rarity: h.rarity }];
    })) : [];
    const heldItems: HeldItemRow[] = sortHeldItems([...rawHeld, ...pretHeld, ...almarsHeld, ...serebiiHeld], order);
    heldItemFindings.push(...checkHeldItemRows(id, heldItems, gameNames));

    const apps = appearancesOf.get(id);
    const learnset = await dex.learnsets.get(s.id);
    const abilities = compact({
      '0': toId(s.abilities['0']),
      '1': s.abilities['1'] ? toId(s.abilities['1']) : undefined,
      H: s.abilities.H ? toId(s.abilities.H) : undefined,
      S: s.abilities.S ? toId(s.abilities.S) : undefined,
    });
    // A forme with looks has its default look's form row, which need not resolve to the forme itself.
    const statsRow = primaryFormRow.get(apps ? `${id}/${apps[0]!.appearance.id}` : id) ?? primaryFormRow.get(id);
    const pokeathlon = statsRow && input.pokeathlon?.get(statsRow.id);
    const record = compact<Forme>({
      id,
      name: s.name,
      sourceIds: sourceIds(s.id, ownRow?.name),
      introducedIn: s.gen,
      species: speciesId,
      formeName: isDefault ? s.baseForme : s.forme,
      simulatorTags: simulatorTagsOf(s),
      kind: kindEntry.kind,
      region: kindEntry.region,
      types: s.types.map(toId),
      baseStats: s.baseStats,
      abilities,
      weight: heldWeight,
      height: height ?? noSource,
      evYield: evYield ?? noSource,
      baseExperience: baseExperience ?? noSource,
      availability: availabilityOf(s.isNonstandard),
      changesFrom,
      revertsTo,
      fixedGender,
      trigger,
      fixedMaxHp: s.maxHP,
      ...simulatorFactsOf(dex, learnset, `forme ${id}`),
      mother: s.mother ? idOfName(dex, s.mother) : undefined,
      cannotDynamax: s.cannotDynamax ? true : undefined,
      heldItems: heldItems.length ? heldItems : undefined,
      shadowPokemon: isDefault ? input.shadowPokemon?.get(s.num)?.records : undefined,
      pokeathlon,
      switchableAppearances: input.switchable?.[id] === undefined ? undefined : true,
      appearances: apps?.map(a => {
        const key = `${id}/${a.appearance.id}`;
        const look = primaryFormRow.get(key);
        const lookHeight = look?.pokemon ? pokemonByName.get(look.pokemon.name)?.height : undefined;
        const lookStats = look && input.pokeathlon?.get(look.id);
        return compact<Appearance>({
          ...a.appearance,
          sourceIds: sourceIds(a.appearance.sourceIds.showdown, appearancePokeapi.get(key)),
          height: lookHeight != null && lookHeight / 10 !== height ? lookHeight / 10 : undefined,
          pokeathlon: lookStats && JSON.stringify(lookStats) !== JSON.stringify(pokeathlon) ? lookStats : undefined,
          ...appearanceFacts.get(key),
        });
      }),
      defaultAppearance: apps?.[0]!.appearance.id,
    } as Forme);
    formes[id] = record;
  }

  for (const [num, shadow] of input.shadowPokemon ?? []) {
    const id = Object.keys(species).find(key => species[key]!.num === num);
    if (id === undefined || squash(id) !== shadow.species) errors.push(`Shadow Pokémon #${num} ${shadow.species} is no species of that number`);
  }

  for (const id of Object.keys(input.switchable ?? {})) {
    if (!formes[id]) errors.push(`switchable appearance table: "${id}" matches no forme`);
  }

  for (const [id, f] of Object.entries(formes)) {
    for (const target of [f.changesFrom, ...(f.revertsTo ?? [])]) if (target && !formes[target]) errors.push(`forme ${id}: link target ${target} is not a forme`);
  }
  const keptRows = new Set(formeRow.values());
  const keptBySpecies = new Map<string, HeldItemRow[]>();
  for (const f of Object.values(formes)) keptBySpecies.set(f.species, [...(keptBySpecies.get(f.species) ?? []), ...(f.heldItems ?? [])]);
  const droppedPokemon = checkDroppedPokemonRows(
    input.pokemonRows.filter(r => !keptRows.has(r) && r.pokemonitems.length > 0).map(r => ({
      name: r.name,
      species: r.pokemonspecy ? toId(r.pokemonspecy.name) : undefined,
      rows: r.pokemonitems.map(h => ({ item: h.item.name, game: h.version.name, rarity: h.rarity })),
    })),
    keptBySpecies,
    name => {
      const r = resolveRow(cw, 'item', { name }, knownItems);
      return r.kind === 'id' ? r.id : undefined;
    },
  );
  heldItemFindings.push(...droppedPokemon.findings);
  for (const [mapping, count] of [...mappedItems].sort(([x], [y]) => alphabetical(x, y))) {
    heldItemFindings.push({ severity: 'report', check: 'held-item-mapped', message: `held item ${mapping}: ${count} rows` });
  }
  if (droppedPokemon.pokemon.length > 0) {
    heldItemFindings.push({ severity: 'report', check: 'held-item-dropped-pokemon', message: `${droppedPokemon.carried} held item rows on ${droppedPokemon.pokemon.length} dropped PokeAPI Pokémon (${droppedPokemon.pokemon.join(', ')}) are carried by kept formes` });
  }
  if (errors.length) throw new Error(`species build failed with ${errors.length} problem(s):\n  ${errors.slice(0, 40).join('\n  ')}${errors.length > 40 ? `\n  … ${errors.length - 40} more` : ''}`);

  for (const s of Object.values(species)) SpeciesSchema.parse(s);
  for (const f of Object.values(formes)) FormeSchema.parse(f);
  const formeSpriteRows: Record<string, FormeSpriteRow> = {};
  for (const [id, row] of [...formRowName].sort(([a], [b]) => alphabetical(a, b))) {
    if (!formeRow.has(id) && formes[id]) formeSpriteRows[id] = { row, parent: formRowParent.get(id)!.name };
  }
  const defaultLookRows: Record<string, string> = {};
  for (const e of lookEntries) if (e.default) defaultLookRows[e.forme] = String(e.row);
  return { species, formes, absences, notes, heldItemFindings, formResolution, formResolutions, formeSpriteRows, defaultLookRows };
}
