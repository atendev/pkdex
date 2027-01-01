import type { SourceTier, SourceTrust, SourceUpdates } from '../../src/records.ts';
import type { SourceManifest } from './manifest';

/** What each tier means, in the order of trust. A source takes one. See ADR 0006. */
export const TIERS: Record<SourceTier, string> = {
  'game-data': 'numbers read from the game\'s own files or from a literal disassembly of them',
  'curated-database': 'a maintained database derived from game data and community checks',
  'community-compiled': 'pages compiled by hand or by tool, read only for gaps and cross-checked',
  derived: 'values pkdex computes or curates itself',
};

/** What each update cadence means. It describes the upstream, not pkdex's pin. */
export const UPDATES: Record<SourceUpdates, string> = {
  continuous: 'changes at any time, with no release rhythm',
  'per-game-update': 'changes when a game is released or patched',
  frozen: 'the game is finished, so only corrections of the source\'s own reading change it',
  manual: 'changes only when a pkdex maintainer edits it',
};

/**
 * The key of every source the build reads: the top-level keys of the source manifest, and `pkdex` for the tables, exceptions and curated files in this repository.
 * A source added to `SourceManifest` without an entry here fails the typecheck, and `trustFor` fails the build.
 */
export const SOURCE_TRUST = {
  pkmn: { tier: 'curated-database', updates: 'continuous', basis: 'Pokémon Showdown\'s data packages, maintained and checked against the games by its contributors.' },
  pokeapi: { tier: 'curated-database', updates: 'continuous', basis: 'A community database that contributors fill from the games and correct by review.' },
  sprites: { tier: 'curated-database', updates: 'continuous', basis: 'The PokeAPI sprite repository, read only for which image files exist.' },
  showdown: { tier: 'curated-database', updates: 'per-game-update', basis: 'Showdown\'s mod for Legends: Z-A, written by its contributors from the game and checked in play.' },
  showdownCompetitive: { tier: 'curated-database', updates: 'continuous', basis: 'Showdown\'s tiers, formats, ability ratings and random-battle sets, its contributors\' own judgement, read from its repository at each release.' },
  champions: { tier: 'curated-database', updates: 'per-game-update', basis: 'Showdown\'s Champions mod in a pinned @pkmn/mods release, maintained by the same contributors as the other mods.' },
  zaTextport: { tier: 'game-data', updates: 'per-game-update', basis: 'A dump of the Legends: Z-A game files into JSON, with no value edited.' },
  pkhex: { tier: 'game-data', updates: 'per-game-update', basis: 'The personal tables PKHeX ships, which are the games\' own tables, read as numbers.' },
  pkhexWild: { tier: 'game-data', updates: 'per-game-update', basis: 'The wild encounter files PKHeX builds from the games\' own area tables, read as levels per species.' },
  pkhexSpecial: { tier: 'game-data', updates: 'per-game-update', basis: 'PKHeX\'s static, gift and trade lists, which its legality check holds against the games, read as numbers.' },
  pkhexRaids: { tier: 'game-data', updates: 'per-game-update', basis: 'The raid, den, Max Lair and outbreak files PKHeX ships, which are the games\' own tables, read as numbers.' },
  pkhexEvent: { tier: 'game-data', updates: 'per-game-update', basis: 'The gift cards and event tables PKHeX ships, which are the files the games received, read as numbers.' },
  pokeapiCsv: { tier: 'curated-database', updates: 'frozen', basis: 'PokeAPI\'s Conquest and Pokéathlon tables, read from the repository\'s CSV files at a pinned commit.' },
  xdCode: { tier: 'game-data', updates: 'frozen', basis: 'JSON exports of Pokémon XD\'s move and species tables, read from the game\'s files by the project\'s own tool.' },
  pret: { tier: 'game-data', updates: 'frozen', basis: 'Disassemblies of the games that rebuild the original ROMs byte for byte, so their tables are the games\' own.' },
  pretFacilities: { tier: 'game-data', updates: 'frozen', basis: 'pret\'s battle facility tables at the commits of ADR 0005\'s 2026-12-27 update, read to check Bulbapedia\'s sets and for two Battle Tents.' },
  pretTrainers: { tier: 'game-data', updates: 'frozen', basis: 'Trainer tables of ten disassemblies and decompilations of the games, read as numbers and join keys.' },
  zaTrainers: { tier: 'game-data', updates: 'per-game-update', basis: 'The trainer table of the Legends: Z-A dump, with no value edited.' },
  almars: { tier: 'community-compiled', updates: 'manual', basis: 'Lists one site compiled from the games\' data for Colosseum and XD, checked here against the games\' own tables and ROM-derived prices.' },
  serebii: { tier: 'community-compiled', updates: 'manual', basis: 'One site\'s lists of Arceus and Champions moves, wild held items, zone and area species and Champions abilities, checked against PKHeX, rosters or the mod.' },
  cookingChecks: { tier: 'community-compiled', updates: 'manual', basis: 'Serebii\'s recipe, curry and donut pages and PKHeX\'s donut Berry table, read to check the cooking data and for the donut power budgets.' },
  amieChecks: { tier: 'community-compiled', updates: 'manual', basis: 'Serebii\'s X and Y Pokémon-Amie decorations page, read to check the Décor item names.' },
  pelagoChecks: { tier: 'community-compiled', updates: 'manual', basis: 'Serebii\'s Sun and Moon Poké Pelago page, read to check the path texts and relaxation lines.' },
  eateryChecks: { tier: 'community-compiled', updates: 'manual', basis: 'Serebii\'s Paldea meals and Legends: Z-A cafés pages, read to check the eatery data and for three Meal Power levels.' },
  serebiiGifts: { tier: 'community-compiled', updates: 'manual', basis: 'One site\'s page of Champions gift Pokémon, read for what Bulbapedia lacks.' },
  bulbapedia: { tier: 'community-compiled', updates: 'manual', basis: 'A wiki that volunteers edit by hand, read through its API for numbers and rules only and cross-checked against a higher tier where one exists.' },
  pkdex: { tier: 'derived', updates: 'manual', basis: 'Tables, exceptions and curated files that pkdex maintainers write and check against the other sources.' },
} as const satisfies Record<string, SourceTrust>;

export type SourceKey = keyof typeof SOURCE_TRUST;

// Compile-time half of the check: a key added to `SourceManifest` with no entry above makes this line a type error.
const everyManifestSourceHasATier: Exclude<keyof SourceManifest, 'trust'> extends SourceKey ? true : never = true;
void everyManifestSourceHasATier;

/** The longest `basis`: one short sentence. */
export const MAX_BASIS = 160;

/** Problems with one trust entry, empty when it is sound. */
export function trustProblems(key: string, trust: SourceTrust): string[] {
  const out: string[] = [];
  if (!(trust.tier in TIERS)) out.push(`${key} has the unknown tier "${trust.tier}"`);
  if (!(trust.updates in UPDATES)) out.push(`${key} has the unknown updates "${trust.updates}"`);
  if (typeof trust.basis !== 'string' || trust.basis.trim() === '') out.push(`${key} has no basis`);
  else if (trust.basis.length > MAX_BASIS) out.push(`${key} has a basis of ${trust.basis.length} characters, over the limit of ${MAX_BASIS}`);
  else if (!/[.]$/.test(trust.basis) || trust.basis.slice(0, -1).includes('. ')) out.push(`${key} has a basis that is not one sentence ending in a full stop`);
  return out;
}

/**
 * The trust of every source, after checking it against the keys the source manifest holds. A manifest key with no entry, an entry for a key the manifest lacks
 * (except `pkdex`), or an unsound entry throws, so adding a source without a tier fails the build.
 */
export function trustFor(manifestKeys: readonly string[], table: Record<string, SourceTrust> = SOURCE_TRUST): Record<string, SourceTrust> {
  const problems: string[] = [];
  for (const key of manifestKeys) if (!(key in table)) problems.push(`source "${key}" has no trust tier: add it to SOURCE_TRUST in scripts/pipeline/sourceTrust.ts`);
  for (const key of Object.keys(table)) if (key !== 'pkdex' && !manifestKeys.includes(key)) problems.push(`SOURCE_TRUST names "${key}", which the source manifest does not hold`);
  for (const [key, trust] of Object.entries(table)) problems.push(...trustProblems(key, trust));
  if (problems.length > 0) throw new Error(`source trust: ${problems.join('; ')}`);
  return Object.fromEntries(Object.entries(table).map(([key, t]) => [key, { tier: t.tier, updates: t.updates, basis: t.basis }]));
}
