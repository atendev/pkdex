import { toId } from '../ids/toId';
import type { Finding } from '../pipeline/report';
import { DROP_PAGE, type Serebii } from './serebii';
import { squash } from './serebiiSource';

/** One row of `indexes/forme-drops/{formeId}.json`. */
export interface DropRow {
  version: string;
  forme: string;
  item: string;
  chance: number;
  alpha: boolean;
}

/** One row of `drop-tiers.json`. */
export interface DropTierRow {
  version: string;
  minLevel: number;
  item: string;
  chance: number;
}

export interface DropInput {
  serebii: Serebii;
  /** Every species: its national number and its formes, the base forme first. */
  species: Readonly<Record<string, { num: number; formes: readonly string[] }>>;
  /** The shipped item IDs. */
  itemIds: ReadonlySet<string>;
  /** Each version group's rosters, `presence/{group}.json`. */
  rosters: Readonly<Record<string, { formes?: { present?: readonly string[]; unknown?: readonly string[] } }>>;
}

export interface DropResult {
  /** Forme ID to its rows: the normal Pokémon's slots in page order, then the Alpha's. */
  drops: Record<string, DropRow[]>;
  /** The level tiers, by level then page order. */
  tiers: DropTierRow[];
  counts: { rows: number; formes: number; tiers: number };
  findings: Finding[];
}

const byString = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Builds the drop rows of Legends: Arceus from the items carried page. A row names a forme by its species link, or by its icon's suffix through `dropForms` in
 * `tables/serebii-names.json`, and the national number of the icon is the number of the forme's species. An item joins by its link name, or by `items` of that table.
 * `serebii:drops-rows`: the page has the rows and tiers it had when the check was written. `serebii:drops-names`: every row names a forme of the species with the icon's
 * number, every form entry is used, and no row repeats a forme and column. `serebii:drops-roster`: the forme is on the game's roster. `serebii:drops-items`: every item
 * is a shipped item, or a material of `dropItems` (an item the games have and no item list ships: it has an id and no item file, and an entry for a shipped item fails). `serebii:drops-tiers`: an item's chance never falls as the level rises, and an item of a tier stays in every higher tier, so a table read out of order or
 * with a misread cell fails the build. Only numbers and join keys are kept.
 */
export function buildDrops({ serebii, species, itemIds, rosters }: DropInput): DropResult {
  const findings: Finding[] = [];
  const error = (check: string, message: string) => findings.push({ severity: 'error', check, message });
  const { rows, tiers: pageTiers } = serebii.data.arceus.drops;
  if (rows.length !== DROP_PAGE.rows) error('serebii:drops-rows', `the page has ${rows.length} species rows, not ${DROP_PAGE.rows}`);
  if (pageTiers.length !== DROP_PAGE.tiers) error('serebii:drops-rows', `the page has ${pageTiers.length} level tiers, not ${DROP_PAGE.tiers}`);

  const formeByKey = new Map<string, string>();
  const speciesOfForme = new Map<string, string>();
  for (const [id, s] of Object.entries(species)) for (const f of s.formes) { formeByKey.set(squash(f), f); speciesOfForme.set(f, id); }
  const itemByKey = new Map([...itemIds].map(id => [squash(id), id] as const));
  const missing = new Set<string>();
  const usedItems = new Set<string>();
  const itemOf = (key: string): string | undefined => {
    const material = serebii.names.dropItems[key];
    if (material !== undefined) {
      usedItems.add(key);
      return material.id;
    }
    const name = serebii.itemName(key);
    const id = name !== undefined ? (itemIds.has(toId(name)) ? toId(name) : undefined) : itemByKey.get(key);
    if (id === undefined) missing.add(key);
    return id;
  };

  const version = DROP_PAGE.game;
  const roster = new Set([...(rosters[version]?.formes?.present ?? []), ...(rosters[version]?.formes?.unknown ?? [])]);
  const drops: Record<string, DropRow[]> = {};
  const usedForms = new Set<string>();
  const seen = new Set<string>();
  let count = 0;
  for (const row of rows) {
    let forme: string | undefined;
    if (row.tag === undefined) forme = formeByKey.get(row.key);
    else {
      const formKey = `${row.dex}-${row.tag}`;
      usedForms.add(formKey);
      forme = serebii.names.dropForms[formKey]?.forme;
      if (forme === undefined) { error('serebii:drops-names', `"${row.key}" (#${row.dex}) has the form icon "${row.tag}", which has no entry ${formKey} in dropForms of tables/serebii-names.json`); continue; }
    }
    const num = forme === undefined ? undefined : species[speciesOfForme.get(forme) ?? '']?.num;
    if (forme === undefined || num !== row.dex) { error('serebii:drops-names', `"${row.key}" (#${row.dex}) has no pkdex forme with that name and number${forme === undefined ? '' : `, ${forme} is #${num}`}`); continue; }
    if (!roster.has(forme)) error('serebii:drops-roster', `${forme} is not on the ${version} forme roster`);
    for (const [alpha, slots] of [[false, row.normal], [true, row.alpha]] as const) {
      for (const slot of slots) {
        const item = itemOf(slot.item);
        if (item === undefined) continue;
        const key = `${forme}/${alpha}/${item}`;
        if (seen.has(key)) { error('serebii:drops-names', `${forme} lists ${item} twice in the ${alpha ? 'Alpha' : 'normal'} column`); continue; }
        seen.add(key);
        (drops[forme] ??= []).push({ version, forme, item, chance: slot.chance, alpha });
        count++;
      }
    }
  }
  for (const key of Object.keys(serebii.names.dropForms)) if (!usedForms.has(key)) error('serebii:drops-names', `dropForms has ${key}, which no row of the items carried page uses`);

  const tiers: DropTierRow[] = [];
  const sortedTiers = [...pageTiers].sort((a, b) => a.minLevel - b.minLevel);
  for (const tier of sortedTiers) for (const slot of tier.items) {
    const item = itemOf(slot.item);
    if (item !== undefined) tiers.push({ version, minLevel: tier.minLevel, item, chance: slot.chance });
  }
  for (let i = 1; i < sortedTiers.length; i++) {
    const [low, high] = [sortedTiers[i - 1]!, sortedTiers[i]!];
    for (const slot of low.items) {
      const up = high.items.find(s => s.item === slot.item);
      if (up === undefined) error('serebii:drops-tiers', `${slot.item} drops at level ${low.minLevel}+ and not at level ${high.minLevel}+`);
      else if (up.chance < slot.chance) error('serebii:drops-tiers', `${slot.item} falls from ${slot.chance}% at level ${low.minLevel}+ to ${up.chance}% at level ${high.minLevel}+`);
    }
  }
  for (const [key, { id }] of Object.entries(serebii.names.dropItems)) {
    if (!usedItems.has(key)) error('serebii:drops-items', `dropItems has ${key}, which the items carried page does not list`);
    if (itemIds.has(id) || itemByKey.has(key)) error('serebii:drops-items', `dropItems has ${key} (${id}), which is a shipped item`);
  }
  for (const key of [...missing].sort(byString)) error('serebii:drops-items', `the item "${key}" is no shipped item and has no entry in items of tables/serebii-names.json`);

  const sorted = Object.fromEntries(Object.keys(drops).sort(byString).map(id => [id, drops[id]!]));
  const counts = { rows: count, formes: Object.keys(sorted).length, tiers: tiers.length };
  findings.push({ severity: 'report', check: 'serebii:drops', message: `${counts.rows} drop rows for ${counts.formes} formes, and ${counts.tiers} tier rows in ${sortedTiers.length} level tiers` });
  return { drops: sorted, tiers, counts, findings };
}
