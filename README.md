# pkdex

A typed Pokémon dataset for TypeScript: species, formes, moves, abilities, items, learnsets, evolutions, encounters, Pokédexes, trainers, shops, side features and sprite URLs, merged from Pokémon Showdown (`@pkmn`), PokeAPI, numbers from the games' own data and community sites into one versioned data tree and one small client.

## Docs

| Doc | What it covers |
|---|---|
| [README](./README.md) | Install, quick start, data sources, API tour, versions, coverage and legal |
| [CHANGELOG](./CHANGELOG.md) | Every release, with breaking changes called out |
| [Schema guide](./docs/schema/README.md) | Tree layout, file shapes, rules the types can't state, the `@source` vocabulary |
| [Species](./docs/schema/species.md), [Forme](./docs/schema/forme.md), [Move](./docs/schema/move.md), [Ability](./docs/schema/ability.md), [Item](./docs/schema/item.md) | Field tables generated from the record types |
| [Type](./docs/schema/type.md), [Nature](./docs/schema/nature.md), [Game](./docs/schema/game.md), [Version group](./docs/schema/version-group.md), [Pokédex](./docs/schema/pokedex.md) | More field tables |
| [Location](./docs/schema/location.md), [Location area](./docs/schema/location-area.md), [Evolution chain](./docs/schema/evolution-chain.md), [Learnset](./docs/schema/learnset.md), [Meta](./docs/schema/meta.md) | More field tables |
| [Limitations](./docs/limitations.md) | Known gaps and what pkdex does not cover |
| [Contributing](./CONTRIBUTING.md) | Contributor workflow |
| [Maintaining](./docs/maintaining.md) | Release operations |
| [NOTICE](./NOTICE), [LICENSE-DATA](./LICENSE-DATA), [LICENSE](./LICENSE) | Licenses and notices |

## Install

```sh
npm install pkdex
# or: pnpm add pkdex / yarn add pkdex / bun add pkdex
```

Node 22.12 or newer is the supported runtime. The code is MIT, but the data carries its own terms. See [License and legal](#license-and-legal).

The package is large, because it holds the whole data tree: about 12 MB to download and 116 MB of files (about 18,400 of them) once installed. Small files take more disk than their byte total, so expect about 167 MB on a disk with 4 KiB blocks. Installing the tarball from a local file took about 22 seconds (npm 11, Node 26, Linux), and a download comes on top. A browser bundle of the client holds none of the data, which it fetches file by file.

## Quick start

```ts
import { createDex } from 'pkdex';

const dex = createDex();

const pikachu = await dex.species.get('pikachu');
console.log(pikachu?.name, pikachu?.formes);

const forme = await dex.formes.get('pikachu');
console.log(forme?.types, forme?.baseStats);
```

`createDex()` returns a client at once. It loads nothing until the first call. Every record is deep-frozen, and every `get` returns `undefined` for an unknown ID.

Pokémon are split three ways. A **species** (`pikachu`) holds what the whole line shares. A **forme** (`pikachu-gmax`) holds battle data: types, stats, abilities. An **appearance** is a cosmetic look of a forme. Species and formes share IDs for the default forme. The [Schema guide](./docs/schema/README.md) has the details, and `CONTEXT.md` has the vocabulary.

## Data sources

`createDex` picks its default source from the package's export conditions.

- **The installed package.** Under Node, the `node` condition reads the `data/` directory of the installed package. No network is needed.
- **jsDelivr, version-pinned.** Everywhere else the `default` condition fetches `https://cdn.jsdelivr.net/npm/pkdex@<version>/data/`, with the exact version of the package baked in. You can read any file with a plain `fetch`, for example `https://cdn.jsdelivr.net/npm/pkdex@0.2.0/data/species/pikachu.json`.
- **The release zip.** Each GitHub Release attaches a zip of `data/`, byte-identical to the npm copy. `manifest.json` in it lists every file with its size and sha256, so you can check a mirror against the release.
- **Your own base URL or reader.** Pass `dataSource` a base URL string, or a reader. A reader is the one seam for mirrors, the zip and test fixtures. Its `read` returns the file text, or `undefined` for a missing file.

<!-- no-run -->
```ts
import { createDex } from 'pkdex';

const fromMirror = createDex({ dataSource: 'https://example.com/pkdex-data/' });

const fromMemory = createDex({
  dataSource: {
    async read(path) {
      return path === 'meta.json' ? JSON.stringify({ schemaVersion: 2 }) : undefined;
    },
  },
});
```

`spriteBase` replaces the sprite base URL, and `cache: false` turns off the parsed-file cache. Every call also takes `{ signal }`, and an abort rejects only that call.

## API tour

TSDoc in the shipped `.d.ts` is the full reference. This is the shape of it.

### `get`, `list` and filters

Species, formes, moves, items, abilities, Pokédexes, locations and location areas each have `get`, `list` and `bySource`. `list` reads the entity's index and takes a filter over the index fields.

```ts
import { createDex } from 'pkdex';

const dex = createDex();

const legendaries = await dex.species.list({ tags: 'legendary', introducedIn: { min: 8 } });
const alolan = await dex.formes.list({ region: 'alola' });
const electricMoves = await dex.moves.list({ type: 'electric', category: ['physical', 'special'] });
console.log(legendaries.length, alolan.length, electricMoves.length);
```

A filter value is one value (equals, or contains for an array field), a non-empty array (any of), `{ not }`, `{ all }` for array fields, or `{ min, max }` for numbers. Fields combine with AND. A field absent on a row matches nothing except `{ not }`. An unknown field or a malformed filter throws `bad-argument`.

Filtering formes by a species tag takes two steps: list the species by tag, then the formes by `species`.

```ts
import { createDex } from 'pkdex';

const dex = createDex();

const babies = await dex.species.list({ tags: 'baby' });
const babyFormes = await dex.formes.list({ species: babies.map(s => s.id) as [string, ...string[]] });
console.log(babyFormes.length);
```

`bySource` goes the other way, from a Showdown or PokeAPI name to canonical IDs. It returns an array, because a crosswalk `split` shares one source ID. On `formes`, an appearance's source ID resolves too, and comes back as a `{ forme, appearance }` pair next to plain forme IDs. A default appearance shares its forme's Showdown ID, so that ID returns both.

```ts
import { createDex } from 'pkdex';

const dex = createDex();

console.log(await dex.formes.bySource({ showdown: 'charizardmegax' }));
console.log(await dex.items.bySource({ pokeapi: 'master-ball' }));
```

### Ask about a game

`dex` answers as of Scarlet and Violet, and its records keep their raw `history`. For another game, make a view with `await dex.at(group)` for a version group or `await dex.at({ game })` for one game. A view has the same calls as `dex` and answers them as of that group or game, except the [dataset-wide ones](#pokédexes-and-places-in-a-view). `view.versionGroup` names the group, its `generation`, the `games` the view answers for, `mechanics`, `presenceCoverage` and `granularity`. An unknown ID is `bad-argument`, and so is a game ID passed as a string unless a version group has the same ID.

```ts
import { createDex, isMissing } from 'pkdex';

const dex = createDex();

const redBlue = await dex.at('red-blue');
const pikachu = await redBlue.formes.get('pikachu');
if (pikachu?.presence === 'present' || pikachu?.presence === 'unknown') {
  console.log(pikachu.types, pikachu.baseStats);
  if (isMissing(pikachu.heldItems)) console.log(pikachu.heldItems.missing, pikachu.heldItems.note);
}
console.log(await redBlue.moves.get('dragon-dance'));

const silver = await dex.at({ game: 'silver' });
console.log(silver.versionGroup.id, silver.versionGroup.games);
```

`presence` says whether the entity is in the group:

| `presence` | Meaning | What `get` returns |
|---|---|---|
| `present` | The group has it. `unobtainable: true` marks one `@pkmn` labels Unobtainable for the group, which does not mean no way to get it exists. | The record with the group's values, without `history`. |
| `unknown` | No source says whether the group has it. | The same, with values resolved like any other. |
| `absent` | The group does not have it. | A stub, `{ id, name, presence }`. |
| `future` | It came in a later generation. | A stub, `{ id, name, presence }`. |

An ID no game has is still `undefined`. A type has no roster, so it follows the generations it exists in, and the Shadow type follows the Shadow moves.

A field the group has no value for holds a missing marker, `{ missing, note }`, where the value would be. `missing` is `no-source`, `did-not-exist` or `none-in-this-game`. `dex` returns markers too. A marker is an object and so truthy: test it with `isMissing()`, never with `if (value)`. The view types mark each field that can hold one as `T | Missing`.

`list` returns the present and unknown entities, each row with `presence` and `unobtainable`, and filters on the values as of the group. Views have no `availability` filter, and a field that holds a marker matches only `{ not }`.

```ts
import { createDex } from 'pkdex';

const dex = createDex();

const gen1 = await dex.at('red-blue');
console.log((await gen1.formes.list({ types: 'electric' })).length);
console.log((await gen1.moves.list({ power: { min: 120 }, presence: 'present' })).map(m => m.id));

for (const edge of (await gen1.evolution.evolvesInto('eevee')) ?? []) {
  console.log(edge.to.forme, edge.status, edge.methods.map(m => `${m.event} ${m.recorded}`));
}
```

In a view, each evolution edge has a `status` (`present`, `absent` or `unknown`) and each method says whether a source `recorded` it in the group. `recorded: false` means no source speaks, not that the method fails. `evolvesInto` and `evolvesFrom` leave out absent edges, and `chain` keeps them. A forme's `heldItems` holds only the view's games, and is a marker when those games had no held items (`did-not-exist`) or no source lists them (`no-source`).

### Pokédexes and places in a view

A view's Pokédexes are the ones its version group lists, so a DLC group has its own and not those of the group it expands. `get` of another dex returns a stub. No group lists `national`: it is `unknown`, or `absent` in Colosseum and XD, which have no Pokédex, and its entries leave out species from later generations. A regional dex keeps its entries as they are, including any species the group does not have. `forSpecies` returns the numbers a species has in the view's dexes, `national` first.

```ts
import { createDex } from 'pkdex';

const dex = createDex();

const armor = await dex.at('the-isle-of-armor');
console.log((await armor.pokedexes.list()).map(d => [d.id, d.presence]));
console.log(await armor.pokedexes.forSpecies('pikachu'));
```

Some calls are not as of the group and answer as on `dex`: `locations`, `locationAreas.list` and `bySource`, `games`, `versionGroups`, `generations`, `learnMethods`, `formes.species` and `meta`. No source says which locations or learn methods a version group has. `locationAreas.get` keeps only the encounters of the view's games.

### Items

Item filtering uses the index fields `category`, `pocket`, `attributes`, `availability` and `introducedIn`. `availability` is absent on items Showdown does not classify, and absent never means `standard`.

```ts
import { createDex } from 'pkdex';

const dex = createDex();

const balls = await dex.items.list({ category: 'standard-balls' });
const holdable = await dex.items.list({ pocket: 'battle', attributes: { all: ['holdable'] } });
console.log(balls.length, holdable.length);
```

TM, HM and TR items are ordinary items. The machine that teaches a move depends on the version group, so `machines.get(moveId)` exists only on a view.

```ts
import { createDex } from 'pkdex';

const dex = createDex();

const sv = await dex.at('scarlet-violet');
console.log(await sv.machines.get('thunderbolt'));
```

`items.heldBy(itemId)` lists the wild Pokémon that hold an item, as `{ forme, game, rarity }`. On `dex` it covers every game, and on a view the view's games. An unknown item is `undefined`.

```ts
import { createDex } from 'pkdex';

const dex = createDex();

console.log(await dex.items.heldBy('light-ball'));
console.log(await (await dex.at({ game: 'yellow' })).items.heldBy('light-ball'));
```

### Other entity types

Types, natures, games, version groups, generations and learn methods are small closed sets with `get` and `list`. Types, natures, games and version groups also have `bySource`.

```ts
import { createDex } from 'pkdex';

const dex = createDex();

const electric = await dex.types.get('electric');
// The Shadow type has no chart, so narrow to a standard type before you read one.
if (electric && electric.id !== 'shadow') console.log(electric.damageTaken.ground);
console.log((await dex.natures.get('adamant'))?.increased);
console.log((await dex.versionGroups.get('scarlet-violet'))?.versions);
```

### Learnsets

`learnsets.get(formeId, options)` returns the learn records of one forme in one version group. On `dex` it picks scarlet-violet, else the newest group that has data. For another game, ask a view: `await dex.at(group)` or `await dex.at({ game })`. A forme with no data of its own borrows another forme's, and the record says so in `borrowedFrom`. `moves.learners(moveId)` goes the other way.

A DLC group, such as `the-teal-mask`, has no learnsets of its own. Asked for one, both calls return the learnsets of the group it expands (its `expansionOf`), as of that game's final patch, and `versionGroup` in the result names that group. `machines.get` still reads the DLC group's own machines, and `learnsets.versionGroups` does not list DLC groups.

```ts
import { createDex } from 'pkdex';

const dex = createDex();

const sv = await dex.at('scarlet-violet');
const set = await sv.learnsets.get('garchomp', { method: ['level-up', 'machine'] });
for (const record of set?.records ?? []) {
  if (record.method === 'machine') console.log(record.move, record.machine);
}

const withEggMoves = await dex.learnsets.get('pikachu', { includePrevoEggMoves: true });
console.log(withEggMoves?.versionGroup, withEggMoves?.borrowedFrom);

console.log(await dex.learnsets.versionGroups('garchomp'));
const learners = await sv.moves.learners('thunderbolt', { method: 'machine' });
console.log(learners?.formes);
```

Each learn record states one way that a source says a forme gets one move in a version group. pkdex does not judge whether a Pokémon is legal. It does not promise that:

- a move with no record is impossible, because sources have gaps
- two moves can be had together, such as two egg moves
- a move survives a transfer to a later game
- a record was checked in each game of its group, because some sources name only a generation

Moves that come together are recorded only on event distributions, one-time Pokémon, Pokéwalker course rows and the Shadow Pokémon of Colosseum and XD. To check a whole team, use `TeamValidator` in `@pkmn/sim`. [Limitations](./docs/limitations.md#learn-records-and-legality) says which methods repeat other rows and how to look up older games.

Machine records carry the machine item, joined from `machines.json`. Event records need `includeEvents: true` and point at a forme's `events` entry. Event references hold only within one `dataVersion`.

### Evolution

```ts
import { createDex } from 'pkdex';

const dex = createDex();

const chain = await dex.evolution.chain('eevee');
console.log(chain?.evolutions.length);

for (const edge of (await dex.evolution.evolvesInto('eevee')) ?? []) {
  console.log(edge.to.forme, edge.methods.map(m => m.event));
}
```

### Encounters

Encounter rows come from PokeAPI, with Bulbapedia's filling some of its holes, and neither covers every game completely. Each block carries a `coverage` status (`present`, `partial`, `species-and-levels`, `species-and-levels-shared` or `none`) and, for a `partial` game, notes that cite the PokeAPI issue. Read `coverage` before you read an empty list as "not found here". The [Coverage summary](#coverage-summary) lists every game.

A game with `species-and-levels` or `species-and-levels-shared` has no encounter rows (no method, place or rate) and a `wildLevels` list instead: the lowest and highest level of each forme in the game's wild file, read from PKHeX. A forme with no row is not thereby absent from the game. Under `species-and-levels-shared` (Scarlet and Violet) the file is one list for four games, so a row does not say the forme is in this version. A game that also has encounter rows (`present` or `partial`) carries `wildLevels` too when its `encounterCoverage.wildLevels` is set. See [Limitations](./docs/limitations.md#encounter-coverage).

```ts
import { createDex } from 'pkdex';

const dex = createDex();

const yellow = await dex.at({ game: 'yellow' });
for (const block of (await yellow.encounters.forSpecies('pikachu')) ?? []) {
  console.log(block.game, block.coverage, block.encounters.length, block.wildLevels?.length);
}
const forForme = await dex.encounters.forForme('pikachu');
console.log(forForme?.map(b => `${b.game}:${b.coverage}`));
```

### Sprite URLs

pkdex ships no images. It ships the file names of the PokeAPI sprites repository and builds URLs from them, pinned to a sprites commit. Ask for a set and a variant, or ask for the first one that exists.

```ts
import { createDex } from 'pkdex';

const dex = createDex();

const art = await dex.sprites.url('pikachu', { set: 'official-artwork', variant: 'front' });
const ball = await dex.sprites.url({ item: 'master-ball' });
const best = await dex.sprites.first('pikachu', [
  { set: 'home', variant: 'front-shiny' },
  { set: 'official-artwork', variant: 'front' },
]);
const all = await dex.sprites.list('pikachu');
console.log(art?.url, ball?.url, best?.set, all.length);
```

A sprite is absent when the sprites repository has no file for it, and the answer is then `undefined` or an empty list, never a broken URL. Appearances take a subject `{ forme, appearance }`. Pass `spriteBase` to point at your own mirror. Heavy users should mirror the files.

### Pokédexes

The data has the 34 PokeAPI Pokédexes under their PokeAPI names, such as `national`, `kanto` and `paldea`. A Pokédex lists species and their numbers. The text of a species' entries is on the species record, as `flavorText`: one English entry per game.

```ts
import { createDex } from 'pkdex';

const dex = createDex();

const national = await dex.pokedexes.get('national');
console.log(national?.entries.length);
console.log(await dex.pokedexes.forSpecies('pikachu'));
```

### Games, battles and side features

These lookups read their files only when you first call them, so `species.get` and the other calls above never load them. A view has the ones whose records name games, and gives `[]` or `undefined` for a game that lacks the kind.

| Lookup | What it holds |
|---|---|
| `trainers` | Trainer battles with their teams, by version group |
| `battleFacilities` | The sets, trainers and rental Pokémon of the Battle Tower, Battle Frontier and later facilities |
| `shops`, `items.pickups` | What shops sell, and items found on the ground |
| `encounters.special`, `.raids`, `.outbreaks` | Gifts, trades and other one-time Pokémon, raid dens and event outbreaks |
| `locations.undergroundLevels` | Wild levels in the Grand Underground |
| `cooking`, `eateries` | Sandwiches, curries, Poffins and other foods; restaurants, cafés and reward counters |
| `pelago`, `refresh`, `amie` | Poké Pelago, Pokémon Refresh and Pokémon-Amie |
| `contests`, `farmHarvests` | Contest types and effects; the Legends: Arceus farm |
| `statusConditions`, `effortLevels`, `statRules`, `battleRules` | What statuses do, and the numbers of stat, damage, catching and friendship formulas |
| `competitive`, `cap` | Pokémon Showdown's tiers, formats, ratings and random-battle sets, and Smogon's fan-made CAP Pokémon. Not on views |
| `conquest`, `special` | Pokémon Conquest, and the Pokéstar props and MissingNo. Not on views, and no ordinary list holds them |

```ts
import { createDex } from 'pkdex';

const dex = createDex();

const battles = await dex.trainers.list('scarlet-violet');
console.log(battles.length, await dex.trainers.get('scarlet-violet', battles[0]?.id ?? ''));
console.log((await dex.items.pickups('potion'))?.length);
console.log((await dex.encounters.raids('pikachu'))?.length);
console.log((await dex.shops.list()).length);
console.log((await dex.cooking.get('sandwiches')) !== undefined);
```

Large folders are split into numbered parts, and a part number can change between releases. If you read raw files, go through the folder's `index.json`.

### Errors, immutability and cancellation

A failure is a `PkdexError` with a `code`: `load-failed`, `bad-data`, `schema-mismatch` or `bad-argument`. Every call checks its option keys, so an unknown one, such as `versionGroup` or `game`, is `bad-argument` with a hint to use `dex.at`. Records are frozen, so take a `structuredClone` when you need a mutable copy.

```ts
import { createDex, PkdexError, type Species } from 'pkdex';

const dex = createDex();

try {
  await dex.species.list({ nope: 1 } as never);
} catch (error) {
  if (error instanceof PkdexError) console.log(error.code);
}

const species = await dex.species.get('pikachu');
if (species) {
  const copy = structuredClone(species) as Species;
  copy.catchRate = 255;
}

const controller = new AbortController();
const pending = dex.meta({ signal: controller.signal });
controller.abort();
await pending.catch(() => undefined);
```

## Versions and pinning

A data tree has two version numbers in `meta.json`. `schemaVersion` changes when the shape of the files changes, and a client rejects a tree with a different value (`schema-mismatch`). `dataVersion` identifies one data build, and data changes in any release.

While pkdex is 0.x, every minor release can be breaking. Caret ranges never cross a 0.x minor (`^0.2.0` stays on `0.2.x`), so a normal install does not jump across one. Read the CHANGELOG before you raise a minor.

If you read the data from the CDN, pin an exact version (`pkdex@0.4.2`, never `pkdex@latest` or a range), because a floating URL changes under you. The client's own default source is pinned this way.

IDs sometimes change. `renames.json` maps an old ID to its current one, in one table per data type, named after its directory or file, such as `moves` or `location-areas`. The client follows it for you: `get` with a renamed ID returns the current record. If you read raw files and store IDs, apply `renames.json` to your stored IDs yourself after each upgrade. It covers the 0.1.x IDs that went away. A cosmetic form such as `unown-b` maps to its base forme and `hidden-power-fire` to `hidden-power`, so keep the variant yourself if you need it. 0.1.x numbered evolution chains; those numbers map to the root species ID, and since the client reads chains by species, only raw-file consumers need that part. The four 0.1.x DLC game IDs such as `the-isle-of-armor` are now one game per version and are not mapped.

Upgrading from 0.1.x: the [0.2.0 CHANGELOG entry](./CHANGELOG.md) lists every breaking change with the old and new form.

## Coverage summary

Some games have incomplete encounter data upstream. This table is generated at each release, and `main` between releases shows the last release's figures. [Limitations](./docs/limitations.md) has the full list of gaps.

<!-- generated:begin coverage-summary -->
| Coverage | Games | Versions |
|---|---|---|
| `present` | 39 | `black-2`, `black`, `blue-japan`, `blue`, `colosseum`, `crystal`, `diamond`, `emerald`, `firered`, `gold`, `green-japan`, `heartgold`, `leafgreen`, `lets-go-eevee`, `lets-go-pikachu`, `moon`, `pearl`, `platinum`, `red-japan`, `red`, `ruby`, `sapphire`, `shield`, `silver`, `soulsilver`, `sun`, `sword`, `the-crown-tundra-shield`, `the-crown-tundra-sword`, `the-isle-of-armor-shield`, `the-isle-of-armor-sword`, `ultra-moon`, `ultra-sun`, `white-2`, `white`, `x`, `xd`, `y`, `yellow` |
| `partial` | 4 | `alpha-sapphire`, `brilliant-diamond` (with wild levels) (with place rows), `omega-ruby`, `shining-pearl` (with wild levels) (with place rows) |
| `species-and-levels` | 3 | `legends-arceus` (with place rows), `legends-za`, `mega-dimension` |
| `species-and-levels-shared` | 2 | `scarlet` (with place rows), `violet` (with place rows) |
| `none` | 5 | `champions`, `the-indigo-disk-scarlet` (with place rows), `the-indigo-disk-violet` (with place rows), `the-teal-mask-scarlet` (with place rows), `the-teal-mask-violet` (with place rows) |
<!-- generated:end coverage-summary -->

## License and legal

The pkdex code is MIT, and so is pkdex's own work in the data (identifiers, crosswalks, tables, file layout and indexes). Third-party data keeps its own terms. [NOTICE](./NOTICE) is authoritative, and [LICENSE-DATA](./LICENSE-DATA) has the full texts.

| Source | Terms |
|---|---|
| Pokémon Showdown (also via `@pkmn`), projectpokemon/za-textport | MIT |
| PokeAPI | BSD-3-Clause |
| PokeAPI/sprites (file names only) | CC0 1.0 |
| kwsch/PKHeX, PekanMmd/Pokemon-XD-Code (numbers only, no code or files) | GPL-3.0-or-later and GPL-2.0 |
| The pret disassemblies (numbers only, no code or files) | No licence file |
| Bulbapedia (numbers, names and copies of game text, none of its writing) | Its writing is CC BY-NC-SA 2.5 |
| Serebii, Almar's Guides (numbers and join keys only) | No licence |

- Pokémon, Pokémon character names, game text and sprite images belong to Nintendo, Creatures Inc., GAME FREAK inc. and The Pokémon Company. Pokémon and Pokémon character names are trademarks of Nintendo.
- pkdex is an unofficial fan project and is not affiliated with or endorsed by Nintendo, Creatures, GAME FREAK or The Pokémon Company. Use of the included game data is at your own risk.
- Sprite images are not included. Sprite URLs point at PokeAPI/sprites at a pinned commit, so heavy users should mirror the files.
- `flavorText` on species, moves, abilities and items is the games' own text, copied word for word by way of PokeAPI and, where PokeAPI has none, Bulbapedia's copy of it. Some cooking, eatery, side-feature and contest files copy game text too. No license here grants any right to it. A takedown can remove whole published versions, code included.
- A rights holder who wants content removed opens a GitHub issue or writes to the package author listed in `package.json`. pkdex acts promptly on a valid notice and removes the named content in a patch release.
