import type { Ability, Forme, Species, Move, Item, Nature, PokemonType, EvolutionChain, LearnsetRecords, Pokedex, LocationArea, Location, Game, VersionGroup, Condition } from '../schema/index.ts';

export interface Dataset {
  species: readonly Species[];
  formes: readonly Forme[];
  moves: readonly Move[];
  abilities: readonly Ability[];
  items: readonly Item[];
  types: readonly PokemonType[];
  natures: readonly Nature[];
  learnsets: readonly LearnsetRecords[];
  chains: readonly EvolutionChain[];
  pokedexes: readonly Pokedex[];
  locations: readonly Location[];
  locationAreas: readonly LocationArea[];
  games: readonly Game[];
  versionGroups: readonly VersionGroup[];
  machines?: Readonly<Record<string, Readonly<Record<string, string>>>>;
}

const ids = (rows: readonly { id: string }[]) => new Set(rows.map(r => r.id));

/**
 * Referential-integrity pass (spec 5.6). Checks every reference field against its target table
 * and reports every failure at once. Rows dropped on purpose never reach it.
 */
export function checkIntegrity(d: Dataset): string[] {
  const errors: string[] = [];
  const speciesIds = ids(d.species);
  const formeIds = ids(d.formes);
  const moveIds = ids(d.moves);
  const abilityIds = ids(d.abilities);
  const itemIds = ids(d.items);
  const typeIds = ids(d.types);
  const natureIds = ids(d.natures);
  const locationIds = ids(d.locations);
  const areaIds = ids(d.locationAreas);
  const versionIds = ids(d.games);
  const groupIds = ids(d.versionGroups);
  const appearances = new Map(d.formes.map(f => [f.id, new Set(f.appearances?.map(a => a.id) ?? [])]));

  const must = (table: ReadonlySet<string>, kind: string, value: string | undefined, where: string) => {
    if (value !== undefined && !table.has(value)) errors.push(`${where}: ${kind} ${value} does not exist`);
  };
  const mustAll = (table: ReadonlySet<string>, kind: string, values: readonly string[] | undefined, where: string) => {
    for (const v of values ?? []) must(table, kind, v, where);
  };
  const pair = (forme: string, appearance: string | undefined, where: string) => {
    must(formeIds, 'forme', forme, where);
    if (appearance !== undefined && formeIds.has(forme) && !appearances.get(forme)?.has(appearance)) errors.push(`${where}: ${forme} has no appearance ${appearance}`);
  };

  for (const s of d.species) {
    mustAll(formeIds, 'forme', s.formes, `species ${s.id}`);
    if (!s.formes.includes(s.id)) errors.push(`species ${s.id}: the default forme ${s.id} is not listed`);
  }
  for (const f of d.formes) {
    const where = `forme ${f.id}`;
    must(speciesIds, 'species', f.species, where);
    if (f.id !== f.species && !f.id.startsWith(`${f.species}-`)) errors.push(`${where}: ID is neither its species ID nor starts with ${f.species}-`);
    must(formeIds, 'forme', f.changesFrom, where);
    mustAll(formeIds, 'forme', f.revertsTo, where);
    mustAll(formeIds, 'forme', f.learnsetFrom, where);
    mustAll(typeIds, 'type', f.types, where);
    mustAll(abilityIds, 'ability', Object.values(f.abilities), where);
    mustAll(itemIds, 'item', f.trigger?.items, where);
    must(abilityIds, 'ability', f.trigger?.ability, where);
    must(moveIds, 'move', f.trigger?.move, where);
    must(typeIds, 'type', f.trigger?.teraType, where);
    must(speciesIds, 'species', f.trigger?.partner, where);
    for (const h of f.heldItems ?? []) { must(itemIds, 'item', h.item, where); must(versionIds, 'game', h.game, where); }
    for (const e of f.events ?? []) { mustAll(moveIds, 'move', e.moves, where); must(itemIds, 'item', e.ball, where); must(natureIds, 'nature', e.nature, where); mustAll(abilityIds, 'ability', e.abilities, where); }
    const owned = appearances.get(f.id)!;
    if (f.defaultAppearance !== undefined && !owned.has(f.defaultAppearance)) errors.push(`${where}: defaultAppearance ${f.defaultAppearance} is not an appearance`);
  }
  for (const m of d.moves) {
    must(typeIds, 'type', m.type, `move ${m.id}`);
    must(moveIds, 'move', m.maxMove?.move, `move ${m.id}`);
    must(itemIds, 'item', m.zCrystal, `move ${m.id}`);
    must(formeIds, 'forme', m.gmaxForme, `move ${m.id}`);
  }
  for (const i of d.items) {
    const where = `item ${i.id}`;
    must(typeIds, 'type', i.type, where);
    if (i.naturalGift && !('missing' in i.naturalGift)) must(typeIds, 'type', i.naturalGift.type, where);
    mustAll(formeIds, 'forme', i.users, where);
  }
  for (const l of d.learnsets) {
    const where = `learnset ${l.forme}`;
    must(formeIds, 'forme', l.forme, where);
    mustAll(formeIds, 'forme', l.borrowedFrom, where);
    for (const r of l.learns) { must(moveIds, 'move', r.move, where); must(groupIds, 'version group', r.versionGroup, where); }
  }
  for (const c of d.chains) {
    const where = `chain ${c.id}`;
    must(speciesIds, 'species', c.id, where);
    mustAll(speciesIds, 'species', c.species, where);
    must(itemIds, 'item', c.babyTriggerItem, where);
    for (const e of c.evolutions) {
      pair(e.from.forme, e.from.appearance, `${where} from`);
      pair(e.to.forme, e.to.appearance, `${where} to`);
      mustAll(groupIds, 'version group', e.absentIn, `${where} absentIn`);
      for (const m of e.methods) {
        mustAll(groupIds, 'version group', m.recordedIn, where);
        for (const cond of m.conditions) checkCondition(cond, where);
      }
    }
  }
  function checkCondition(c: Condition, where: string) {
    switch (c.kind) {
      case 'heldItem': case 'useItem': case 'itemCount': must(itemIds, 'item', c.item, where); break;
      case 'knowsMove': case 'moveUsed': must(moveIds, 'move', c.move, where); break;
      case 'knowsMoveType': case 'partyType': must(typeIds, 'type', c.type, where); break;
      case 'location': must(locationIds, 'location', c.location, where); break;
      case 'partySpecies': case 'tradePartner': case 'defeatedLeaders': case 'candy': must(speciesIds, 'species', c.species, where); break;
      case 'nature': mustAll(natureIds, 'nature', c.values, where); break;
      case 'ability': must(abilityIds, 'ability', c.ability, where); break;
      default: break;
    }
  }
  for (const p of d.pokedexes) {
    mustAll(groupIds, 'version group', p.versionGroups, `pokedex ${p.id}`);
    for (const e of p.entries) must(speciesIds, 'species', e.species, `pokedex ${p.id}`);
  }
  for (const l of d.locations) mustAll(areaIds, 'location area', l.areas, `location ${l.id}`);
  for (const a of d.locationAreas) {
    must(locationIds, 'location', a.location, `area ${a.id}`);
    for (const e of a.encounters) { pair(e.forme, e.appearance, `area ${a.id}`); must(versionIds, 'game', e.version, `area ${a.id}`); }
  }
  for (const g of d.versionGroups) if (g.expansionOf) must(groupIds, 'version group', g.expansionOf, `version group ${g.id}`);
  for (const g of d.games) must(groupIds, 'version group', g.versionGroup, `game ${g.id}`);
  for (const [group, byMove] of Object.entries(d.machines ?? {})) {
    must(groupIds, 'version group', group, 'machines');
    for (const [move, item] of Object.entries(byMove)) { must(moveIds, 'move', move, `machines ${group}`); must(itemIds, 'item', item, `machines ${group}`); }
  }
  return errors;
}
