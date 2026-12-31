import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { historySection, overlayIntro, presenceIntro } from './historyPages.ts';
import { battleRulesIntro, cookingIntro, eateriesIntro, sideFeaturesIntro, statRulesIntro } from './rulesPages.ts';
import { SOURCE_TRUST, type SourceKey } from '../pipeline/sourceTrust.ts';
import { lintFields, pageInterfaces, parseRecords, resolveFields, type FieldDoc, type InterfaceDoc } from './records.ts';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

export interface SchemaPage {
  file: string;
  title: string;
  /** The interface the field tables start from. A page with no root is prose only. */
  root?: string;
  about: string;
  /** The history kind of the record (`forme`, `move`, ...): the prefix of its `granularity` keys. Set on every page whose fields carry `@history`. */
  kind?: string;
  /** Extra sentences for the generated History section. */
  historyNotes?: readonly string[];
  /** Prose placed before the field tables, as lines of Markdown. */
  intro?: (all: Map<string, InterfaceDoc>) => string[];
}

const HISTORY_NOTE_GENERATION = 'Effect text has `generation` granularity, except in version groups whose own source supplies it (their `granularity` map says `version-group`): a value holds for every version group of a generation, and no patch date is recorded.';

export const PAGES: readonly SchemaPage[] = [
  { file: 'species', title: 'Species', root: 'Species', kind: 'species', about: 'A species record, the first part of `species/{speciesId}.json`. Its formes follow in the same file; see [Forme](./forme.md).' },
  { file: 'forme', title: 'Forme', root: 'Forme', kind: 'forme', about: 'A forme record, embedded in `species/{speciesId}.json` after the species.' },
  { file: 'move', title: 'Move', root: 'Move', kind: 'move', about: 'A move record, `moves/{moveId}.json`.', historyNotes: [HISTORY_NOTE_GENERATION, 'A Shadow move\'s `history` has the one key `colosseum`, is set on Shadow Rush alone and holds only `power`, `effect`, `shortEffect` and `hpCut` (granularity key `move.hpCut`).', '`flags` stay the raw `@pkmn` flags of each generation, so `bite` before Strong Jaw is not stripped.', 'The gimmick fields (`gimmick`, `zMove`, `maxMove`, `zCrystal`, `gmaxForme`) are current-only. They apply only where the gimmick\'s moves are present.'] },
  { file: 'ability', title: 'Ability', root: 'Ability', kind: 'ability', about: 'An ability record, `abilities/{abilityId}.json`.', historyNotes: [HISTORY_NOTE_GENERATION] },
  { file: 'type', title: 'Type', root: 'PokemonType', kind: 'type', about: 'A type record, one entry of `types.json`.', historyNotes: ['The type ID `unknown` (the `???` type) is unrelated to the presence state `unknown`.'] },
  { file: 'status-condition', title: 'Status condition', root: 'StatusCondition', about: 'A status condition record, one entry of `status-conditions.json`.', intro: () => ['Read it through `dex.statusConditions`. A rule holds for the version groups it names, and a field a rule omits means the status does not do that in those groups. Rules the record cannot express are in [limitations](../limitations.md#status-condition-rules-with-no-field).', ''] },
  { file: 'effort-level-rules', title: 'Effort level rules', root: 'EffortLevelRules', about: 'The effort level rules of Legends: Arceus, `effort-levels.json`: the starting level by IV, the Grit items and the stat multiplier of each level.', intro: () => ['Read it through `dex.effortLevels`. The stat formula is not a field: it is in [limitations](../limitations.md#effort-level-rules).', ''] },
  { file: 'contests', title: 'Contests', root: 'Contests', about: '`contests.json`: the four contest systems, the five types and the effect tables. A move\'s blocks are `Move.contests`.', intro: () => ['Read it through `dex.contests.get()`. A block\'s `effect` is a key of its system\'s effect table.', ''] },
  { file: 'trainers', title: 'Trainers', root: 'TrainerBattle', about: 'A trainer battle, one record of `trainers/{versionGroupId}/{part}.json`. `index.json` beside the parts lists each battle with its part, and `trainers/classes.json` names each class.', intro: () => ['Read it through `dex.trainers`: `list(versionGroup)` gives the index rows and `get(versionGroup, id)` one battle. A field that is absent is one no source states. Gaps are in [limitations](../limitations.md#trainer-battles).', ''] },
  { file: 'battle-facility', title: 'Battle facility', root: 'BattleFacility', about: '`battle-facilities/{id}.json`: the sets one facility, or several, draw from. `battle-facilities/index.json` lists the files with their set counts.', intro: () => ['Read it through `dex.battleFacilities`: `list()` gives the index rows and `get(id)` one file. Each pool names keys of `sets`; `when` keys all hold together. Gaps are in [limitations](../limitations.md#battle-facility-pools).', ''] },
  { file: 'cooking', title: 'Cooking', root: 'Cooking', about: '`cooking/{food}.json`: one file for each food.', intro: () => cookingIntro() },
  { file: 'eateries', title: 'Eateries', root: 'Eateries', about: '`eateries/{file}.json`: restaurants, cafés and food stalls.', intro: () => eateriesIntro() },
  { file: 'side-features', title: 'Pokémon-Amie, Poké Pelago and Pokémon Refresh', root: 'SideFeatures', about: '`side-features/{file}.json`: Pokémon-Amie, Poké Pelago, Pokémon Refresh, petting and affection messages.', intro: () => sideFeaturesIntro() },
  { file: 'stat-rules', title: 'Stat rules', root: 'StatRules', about: '`stat-rules.json`: the stat formulas and training rules of each version group.', intro: () => statRulesIntro() },
  { file: 'battle-rules', title: 'Battle rules', root: 'BattleRules', about: '`battle-rules.json`: the constants of battles, catching, experience and friendship.', intro: () => battleRulesIntro() },
  { file: 'farm-harvest', title: 'Farm harvest', root: 'FarmHarvest', about: 'A harvest of the Legends: Arceus farm, one entry of `farm-harvests.json`.', intro: () => ['Read it through `dex.farmHarvests`.', ''] },
  { file: 'nature', title: 'Nature', root: 'Nature', about: 'A nature record, one entry of `natures.json`.' },
  { file: 'conquest-species', title: 'Conquest species', root: 'ConquestSpecies', about: 'A species as Pokémon Conquest holds it, `conquest/species/{id}.json`. `conquest/species/index.json` lists each `id` and `galleryNumber`.' },
  { file: 'conquest-moves', title: 'Conquest moves', root: 'ConquestMoves', about: '`conquest/moves.json`: the moves of Pokémon Conquest and the effect, range and displacement text they point at.' },
  { file: 'conquest-ability', title: 'Conquest ability', root: 'ConquestAbility', about: 'One entry of `conquest/abilities.json`.' },
  { file: 'conquest-warrior', title: 'Conquest warrior', root: 'ConquestWarrior', about: 'A warrior, `conquest/warriors/{id}.json`. `conquest/warriors/index.json` lists each `id`, `name` and `archetype`.' },
  { file: 'conquest-skill', title: 'Conquest warrior skill', root: 'ConquestSkill', about: 'One entry of `conquest/skills.json`.' },
  { file: 'conquest-kingdom', title: 'Conquest kingdom', root: 'ConquestKingdom', about: 'One entry of `conquest/kingdoms.json`.' },
  { file: 'conquest-episode', title: 'Conquest episode', root: 'ConquestEpisode', about: 'One entry of `conquest/episodes.json`.' },
  { file: 'item', title: 'Item', root: 'Item', kind: 'item', historyNotes: [HISTORY_NOTE_GENERATION], about: 'An item record, `items/{itemId}.json`. Items have no tags. The item filters use the category, pocket, attributes, availability and `introducedIn` index fields.' },
  { file: 'pokedex', title: 'Pokédex', root: 'Pokedex', about: 'A Pokédex record, `pokedexes/{pokedexId}.json`. Entry text does not ship.' },
  { file: 'location', title: 'Location', root: 'Location', about: 'A location record, `locations/{locationId}.json`.' },
  { file: 'location-area', title: 'Location area', root: 'LocationArea', about: 'A location area record, `location-areas/{areaId}.json`, with its encounters.' },
  { file: 'wild-level', title: 'Wild level', root: 'WildLevel', about: 'A wild level row, one row of `indexes/forme-wild-levels/{formeId}.json`. It exists only for a game whose `encounterCoverage` is `species-and-levels` or `species-and-levels-shared`, or that sets `encounterCoverage.wildLevels` beside its encounter rows (`present` or `partial`: then the encounters are the place by place list and these rows are the whole file\'s summary, so a forme can have a row here and no encounter), and it is not an [encounter](./location-area.md#encounter): there is no method, place, rate or condition. A forme with no row is not thereby absent from the game: the wild file leaves out static, gift, trade and Grand Underground encounters. Under `species-and-levels-shared` (Scarlet and Violet) the one Paldea file serves Scarlet, Violet, The Teal Mask and The Indigo Disk and holds no split, so a row does not say the forme is in this game. A version-exclusive pair such as Oranguru and Passimian has a row for both versions, and a row may be for a DLC area only.' },
  { file: 'special-encounter', title: 'Special encounter', root: 'SpecialEncounter', about: 'A one-time Pokémon, one row of `indexes/forme-special-encounters/{formeId}.json`: a gift, an Egg, a trade or a fixed encounter, from PKHeX\'s lists, with the Champions first lineup and tutorial teams from Bulbapedia. A row holds only what its source fixes. `level` is absent where the game gives a range. The rows overlap PokeAPI\'s `gift`, `static` and `npc-trade` [encounters](./location-area.md#encounter) and some of `Forme.events`, so do not add them up. The Shadow Pokémon of Colosseum and XD are in `Forme.shadowPokemon` and not here, and Sword and Shield\'s respawning weather spawns are not one-time, so they are left out. `dex.encounters.special(formeId)` reads them.' },
  { file: 'shop', title: 'Shop', root: 'Shop', about: 'One shop table of one place, `shops/{shopId}.json`, from Bulbapedia\'s shop tables; the Colorful Screw exchange is from za-textport. `shops/index.json` lists every shop without its stock. `dex.shops.list()` and `get(id)` read them.' },
  { file: 'item-pickup', title: 'Item pickup', root: 'ItemPickup', about: 'A row of `indexes/item-pickups/{itemId}.json`: an item lying on the ground at a location in one game, from Bulbapedia\'s item lists. Equal rows are one row with a `count`. `dex.items.pickups(itemId)` reads them.' },
  { file: 'raid', title: 'Raid', root: 'Raid', about: 'A raid row, one row of `indexes/forme-raids/{formeId}.json`: one Pokémon a group battle can offer in one game, from PKHeX\'s raid files. `kind` is `tera`, `tera-event` or `tera-seven-star` in Scarlet and Violet, and `max-raid`, `max-raid-event`, `crystal-den` or `dynamax-adventure` in Sword and Shield. Dens that differ only by den number are one row. Rows of kind `max-raid` and `dynamax-adventure` overlap PokeAPI\'s [encounters](./location-area.md#encounter) of the same names, so do not add them up. `dex.encounters.raids(formeId)` reads them.' },
  { file: 'event-outbreak', title: 'Event outbreak', root: 'EventOutbreak', about: 'An event outbreak row, one row of `indexes/forme-event-outbreaks/{formeId}.json`: a mass outbreak of Scarlet and Violet that was sent out for a limited time, from PKHeX\'s outbreak file. Rows equal in all but their places are one row. `dex.encounters.outbreaks(formeId)` reads them.' },
  { file: 'wild-zone', title: 'Wild zone', root: 'WildZone', about: 'A wild zone row, one row of `indexes/forme-wild-zones/{formeId}.json`. It exists only for Legends: Z-A (the wild zones the game builds, `kind` `wild-zone`), Legends: Arceus (the areas of a mass outbreak, `kind` `mass-outbreak`), Brilliant Diamond and Shining Pearl (the Grand Underground caves, `kind` `grand-underground`) and HeartGold and SoulSilver (the Pokéwalker courses, `kind` `pokewalker-course`), and it is not an [encounter](./location-area.md#encounter): there is no method or rate. Levels, times, weather, gender, moves and `unlock` are there where a source has them. The source lists species, so a row belongs to the species\' base forme, or to the one forme the game\'s roster holds where the base forme is not in the game (the Hisuian formes of Legends: Arceus). A species whose forme cannot be told from the page, such as Vivillon\'s patterns in Z-A, has no row. A forme with no row is not thereby absent from a zone: the Z-A and Arceus lists are one site\'s reading of the game, checked against PKHeX\'s wild file for the species only. A Grand Underground list names the same species as PKHeX\'s underground file of the game, and which cave a species is in rests on Bulbapedia alone. A Grand Underground forme can have zones and no wild level row, because the levels come from a file that leaves the Underground out.' },
  { file: 'wild-place', title: 'Wild place', root: 'WildPlace', about: 'A wild place row, one row of `indexes/forme-wild-places/{formeId}.json`. It exists only for Scarlet, Violet, The Teal Mask, The Indigo Disk and Legends: Arceus (their `encounterCoverage.wildPlaces` is `true`), and it is not an [encounter](./location-area.md#encounter): there is no method or rate. `kind` says whether the forme is on the wild list (`wild`), is a fixed spawn (`fixed`), is one of the wild Tera battles (`tera`), or comes in a mass outbreak (`mass-outbreak`) or space-time distortion (`distortion`). Spawn tables add level ranges, times, weather, terrain and weights, which are not percentages. A forme with no row is not thereby absent from a place.' },
  { file: 'drop', title: 'Drop', root: 'Drop', about: 'A drop row, one row of `indexes/forme-drops/{formeId}.json`. It exists only for Legends: Arceus, which has no held items, so it is not an [item holder](./item.md): it is the item a Pokémon of the forme drops after a battle, with the chance in percent, and `alpha` says whether the row is the drop of an Alpha Pokémon. The source lists species, so a row belongs to the species\' base forme, to the Hisuian forme where the base forme is not in the game, or to the forme the page\'s form icon names (17 rows, through a checked-in table). A forme with no row is not thereby a Pokémon that drops nothing: the list is one site\'s reading of the game. Nothing but numbers and join keys is kept. The level tiers of the Grit materials are in [Drop tier](./drop-tier.md).' },
  { file: 'drop-tier', title: 'Drop tier', root: 'DropTier', about: 'A drop tier row, one row of `drop-tiers.json`. It exists only for Legends: Arceus: an item (a Grit material) that a Pokémon of at least `minLevel` drops after a battle whatever its species, with the chance in percent. A level belongs to the highest tier it reaches, and each tier has its own items and chances, so the chance of an item never falls as the level rises. The list is one site\'s reading of the game. See also [Drop](./drop.md).' },
  { file: 'underground-level', title: 'Underground level', root: 'UndergroundLevel', about: 'An underground level row, one row of `underground-levels.json`: the levels of the Grand Underground\'s wild Pokémon in Brilliant Diamond and Shining Pearl, the same in every cave, for a badge count or for after the Elite Four. `dex.locations.undergroundLevels()` reads them. Which forme lives in which cave is in [Wild zone](./wild-zone.md).' },
  { file: 'game', title: 'Game', root: 'Game', about: 'A game record, one entry of `games.json`.' },
  { file: 'version-group', title: 'Version group', root: 'VersionGroup', about: 'A version group record, one entry of `version-groups.json`. `mechanics`, `presenceCoverage` and `granularity` describe the history of the group.' },
  { file: 'presence', title: 'Presence', root: 'PresenceCoverage', about: 'The presence rosters, `presence/{versionGroupId}.json`, and the `presenceCoverage` each version group record holds.', intro: () => presenceIntro() },
  { file: 'overlay', title: 'Overlays and missing values', about: 'The `history` of a record, the missing marker and the manual fill file.', intro: all => overlayIntro(all, PAGES) },
  { file: 'evolution-chain', title: 'Evolution chain', root: 'EvolutionChain', about: 'An evolution chain record, `evolution-chains/{speciesId}.json`.' },
  { file: 'learnset', title: 'Learnset', root: 'Learnset', about: 'A learnset as `learnsets.get` returns it. On disk, `learnsets/{formeId}.json` groups the records by version group and method and stores each as a bare move ID or a tuple; see the [schema guide](./README.md#learnset-tuples).' },
  { file: 'special', title: 'Special entry', root: 'SpecialEntry', about: 'A Pokéstar Studios prop or MissingNo., `special/{id}.json`, read through `dex.special`. No ordinary lookup, list or index holds one.' },
  { file: 'cap', title: 'CAP', about: 'The fan-made Create-A-Pokémon records under `cap/`, read through `dex.cap`. No ordinary lookup, list or index holds one. Every value comes from the `@pkmn` packages.', intro: () => [
    'A CAP record has the fields of the ordinary record it is named after, minus the ones below. A field has the same meaning as on the ordinary page.', '',
    '| Record | File | Fields |', '|---|---|---|',
    '| `CapSpecies` | `cap/species/{id}.json`, with its formes | From [Species](./species.md): `id`, `name`, `sourceIds`, `introducedIn`, `eggGroups`, `genderRatio`, `color`, `formes`. `num` is Showdown\'s negative number. |',
    '| `CapForme` | in its species file | From [Forme](./forme.md): `id`, `name`, `sourceIds`, `introducedIn`, `species`, `formeName`, `kind`, `types`, `baseStats`, `abilities`, `changesFrom`, `revertsTo`, `trigger`, `fixedGender`, `events`, `eventOnly`. `weight` is in kilograms and `height` in metres. |',
    '| `CapMove` | `cap/moves/{id}.json` | [Move](./move.md) without `introducedIn` and `availability`. |',
    '| `CapAbility` | `cap/abilities/{id}.json` | [Ability](./ability.md) without `introducedIn` and `availability`. |',
    '| `CapItem` | `cap/items/{id}.json` | From [Item](./item.md): `id`, `sourceIds`, `effect`, `shortEffect`, `fling`, `users`. `name` is a string and `introducedIn` a generation. |',
    '| `CapEvolutionChain` | `cap/evolution-chains/{speciesId}.json` | [Evolution chain](./evolution-chain.md). A friendship condition has no `min`, and `recordedIn` is empty. |',
    '| Learnset | `cap/learnsets/{formeId}.json` | [Learnset](./learnset.md). `dex.cap.learnsets.get` also takes `versionGroup`. |',
    '',
  ] },
  { file: 'tier-file', title: 'Tiers', root: 'TierFile', about: 'The tiers of one ruleset, `competitive/tiers/{ruleset}.json`, read through `dex.competitive.tiers(ruleset)`. No record holds a tier.' },
  { file: 'formats', title: 'Formats', root: 'FormatsFile', about: '`competitive/formats.json`, read through `dex.competitive.formats()`. It cannot tell whether a team is legal.' },
  { file: 'ability-ratings', title: 'Ability ratings', root: 'AbilityRatingsFile', about: '`competitive/ability-ratings.json`, read through `dex.competitive.abilityRatings()`.' },
  { file: 'cap-tiers', title: 'CAP tiers', root: 'CapTiersFile', about: '`cap/tiers.json`, read through `dex.cap.tiers()`.' },
  { file: 'random-battle-pools', title: 'Random-battle pools', root: 'RandomBattlePoolFile', about: 'The pools Showdown\'s random formats build sets from, `competitive/random-battles/{ruleset}/{kind}.json`, read through `dex.competitive.randomBattles(ruleset, kind)`. CAP\'s are under `cap/random-battles/`, read through `dex.cap.randomBattles`.', intro: () => [
    'A move is a move ID, or `{move: "hidden-power", type}` for a Hidden Power of one type. The same holds in [factory sets](./random-battle-factory.md).', '',
    '| `kind` | Rulesets | Formats that use the file |', '|---|---|---|',
    '| `singles` | `1` to `9`, `gen7letsgo`, `gen8bdsp`, `champions` | Random Battle of the ruleset, and its Multi, Blitz and Monotype variants; `9` in CAP has CAP\'s sets |',
    '| `doubles` | `9`, `champions` | Random Doubles Battle |',
    '| `little-cup` | `9` | Baby Random Battle |',
    '| `free-for-all` | `9` | Free-For-All Random Battle |',
    '| `roster-ranch-rumble` | `champions` | Roster Ranch Rumble |', '',
  ] },
  { file: 'random-battle-factory', title: 'Random-battle factory sets', root: 'RandomBattleFactoryFile', about: 'Ready-made sets of Showdown\'s factory formats, in the same folders as the [pools](./random-battle-pools.md).', intro: () => [
    '| `kind` | Rulesets | Formats that use the file |', '|---|---|---|',
    '| `battle-factory` | `6`, `7`, `8`, `9` | Battle Factory |',
    '| `bss-factory` | `7`, `8`, `9` | BSS Factory |',
    '| `1v1-factory` | `9`; CAP `8` | 1v1 Factory, CAP 1v1 |', '',
  ] },
  { file: 'random-battle-matchups', title: 'Draft Factory matchups', root: 'RandomBattleDraftFile', about: 'The team pairs of Draft Factory, `dex.competitive.randomBattles(\'9\', \'draft-factory\')`.', intro: () => [
    'On disk the matchups are `competitive/random-battles/9/draft-factory/index.json` and numbered parts `1.json`, `2.json` and so on, each with the same header and at most 250 matchups. The index has `parts`, a list of `{first, count}`: the position of each part\'s first matchup and how many it holds. Read the parts through the index, as their number can change between releases.', '',
  ] },
  { file: 'meta', title: 'Meta', root: 'Meta', about: 'The `meta.json` record at the root of the data tree.' },
];

const UPSTREAM: Record<string, string> = {
  showdown: '[Pokémon Showdown](https://github.com/smogon/pokemon-showdown) (its files, read at each release)',
  pkmn: '[@pkmn/dex](https://github.com/pkmn/ps) (Pokémon Showdown data)',
  pokeapi: '[PokeAPI](https://github.com/PokeAPI/api-data)',
  pkhex: '[PKHeX](https://github.com/kwsch/PKHeX) (numbers from the games\' own tables)',
  serebii: '[Serebii](https://www.serebii.net) (numbers and join keys only)',
  bulbapedia: '[Bulbapedia](https://bulbapedia.bulbagarden.net) (numbers and rules read through its API, no prose)',
  pret: '[pret](https://github.com/pret) disassemblies (numbers from the games\' base data)',
  'za-textport': '[za-textport](https://github.com/projectpokemon/za-textport) (numbers from Legends: Z-A\'s tables)',
  xdcode: '[Pokemon-XD-Code](https://github.com/PekanMmd/Pokemon-XD-Code) (numbers from XD\'s move and species tables)',
};

/** The manifest key of each upstream the `@source` tags name. */
const UPSTREAM_KEY: Record<string, SourceKey> = { pkmn: 'pkmn', pokeapi: 'pokeapi', pkhex: 'pkhex', serebii: 'serebii', bulbapedia: 'bulbapedia', pret: 'pret', xdcode: 'xdCode', 'za-textport': 'zaTextport', showdown: 'showdownCompetitive' };

function sourceCell(sources: readonly string[]): string {
  return sources.map(s => s.replace(/(^| > )([\w-]+)(?=$| > )/g, (_m, pre: string, id: string) => `${pre}\`${id}\``).replace(/curated:(\S+)/g, (_m, path: string) => `[\`curated:${path}\`](../../${path})`)).join('; ');
}

function cell(text: string): string {
  return text.replace(/\|/g, '\\|');
}

function table(fields: readonly FieldDoc[]): string[] {
  const lines = ['| Field | JSON type | Required | Source | Cross-check | Summary |', '|---|---|---|---|---|---|'];
  for (const f of fields) {
    lines.push(`| \`${f.name}\` | \`${cell(f.type)}\` | ${f.optional ? 'no' : 'yes'} | ${sourceCell(f.sources)} | ${f.crosschecks.map(c => `\`${c}\``).join(', ') || '-'} | ${cell(f.summary)} |`);
  }
  return lines;
}

export function renderPage(all: Map<string, InterfaceDoc>, page: SchemaPage): string {
  const names = page.root ? pageInterfaces(all, page.root) : [];
  const used = new Set<string>();
  const out = [`# ${page.title}`, '', '<!-- Generated by scripts/docs/schema.ts from src/records.ts. Do not edit. -->', '', page.about, ''];
  if (page.intro) out.push(...page.intro(all));
  const fieldSets = names.map(n => ({ name: n, fields: resolveFields(all, n) }));
  for (const { fields } of fieldSets) for (const f of fields) for (const s of f.sources) for (const part of s.split(' > ')) if (part === 'pkmn' || part === 'pokeapi' || part === 'pkhex' || part === 'serebii' || part === 'bulbapedia' || part === 'xdcode' || part === 'za-textport' || part === 'pret' || part === 'showdown') used.add(part);
  for (const { fields } of fieldSets) for (const f of fields) for (const c of f.crosschecks) used.add(c);
  const upstream = ['pkmn', 'pokeapi', 'pkhex', 'serebii', 'bulbapedia', 'xdcode', 'za-textport', 'pret', 'showdown'].filter(u => used.has(u)).map(u => `${UPSTREAM[u]!} (\`${SOURCE_TRUST[UPSTREAM_KEY[u]!].tier}\`)`);
  if (upstream.length > 0) out.push(`Upstream: ${upstream.join(' and ')}. The last term in parentheses is the source's trust tier, see [ADR 0006](../adr/0006-source-trust-tiers.md). Source values name the upstream; \`derived\` fields follow a stated rule and \`curated:\` fields come from a checked-in table.`, '');
  const prose = fieldSets.flatMap(s => s.fields).filter(f => f.name === 'effect' || f.name === 'shortEffect');
  // Redactions cover game text only, and the Conquest build never reads them.
  if (prose.length > 0 && !page.file.startsWith('conquest-')) out.push('`effect` and `shortEffect` hold upstream prose. A text redaction may remove them; see [Text redactions](../limitations.md#text-redactions).', '');
  fieldSets.forEach(({ name, fields }, i) => {
    out.push(i === 0 ? '## Fields' : `## ${name}`, '', ...table(fields), '');
  });
  if (page.root) out.push(...historySection(all, page.root, page.kind, page.historyNotes));
  return out.join('\n').replace(/\n+$/, '\n');
}

export function expectedPages(): Map<string, string> {
  const all = parseRecords(`${ROOT}/src/records.ts`);
  return new Map(PAGES.map(p => [`docs/schema/${p.file}.md`, renderPage(all, p)]));
}

export function lintRecords(): string[] {
  const all = parseRecords(`${ROOT}/src/records.ts`);
  const names = new Set<string>(['Keyed']);
  for (const p of PAGES) if (p.root) for (const n of pageInterfaces(all, p.root)) names.add(n);
  return lintFields(all, names, ROOT);
}

if (import.meta.main) {
  const check = process.argv.includes('--check');
  const problems = lintRecords();
  const pages = expectedPages();
  const stale: string[] = [];
  for (const [path, text] of pages) {
    const full = `${ROOT}/${path}`;
    if (check) {
      if (!existsSync(full) || readFileSync(full, 'utf8') !== text) stale.push(path);
    } else {
      mkdirSync(dirname(full), { recursive: true });
      writeFileSync(full, text);
    }
  }
  if (problems.length > 0) console.error(`record docs: ${problems.length} problem(s)\n${problems.map(p => `  ${p}`).join('\n')}`);
  if (stale.length > 0) console.error(`schema pages are stale (run bun run docs:schema):\n${stale.map(p => `  ${p}`).join('\n')}`);
  if (problems.length > 0 || stale.length > 0) process.exit(1);
  console.log(check ? `schema docs fresh (${pages.size} pages)` : `wrote ${pages.size} schema pages`);
}
