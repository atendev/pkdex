---
type: grilling
blocked_by: [001-descriptions-sources, 002-species-item-facts, 003-learnset-sources, 004-simulator-values, 005-unread-game-files, 018-measure-places-shops-trainers, 020-random-battle-sets, 025-battle-facility-pools, 026-cooking-data, 028-aprijuice-pokebean-data, 030-fixed-facility-teams, 031-pelago-refresh-data, 033-amie-data, 035-meals-stalls-data]
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-28T03:03:06Z
---

# Package size and loading

## Question

What total size is acceptable, and does the new data load with the main package or only when asked for?

## Done when

- [x] Expected size summed from the research
- [x] Loading and entry points chosen

## Answer

Everything ships in the one `pkdex` package, and nothing new loads until a caller asks for it. The package grows from about 78 MB unpacked to about 110 MB, and the download from about 7.6 MB to about 11 MB. The build's 100 MB limit would fail on that, so it rises to 130 MB. All choices were made in auto mode on 2026-12-27: `(decided in auto mode)` by the grilling stand-in, or `(agent)` while writing up. The size table, options and reasons are in the [report](../assets/014-package-size-report.md).

### Expected size

| | Today | Added | After |
| --- | --- | --- | --- |
| Unpacked | 77.7 MB | about 32 MB | about 110 MB (range 102 to 122) |
| Download (npm tarball) | 7.6 MB | about 3.4 MB | about 11 MB |
| Files | about 14,000 | up to about 6,100 | about 20,000 |

MB here is 1,000,000 bytes, as the build counts. "Today" is the local pack of 2026-12-27 plus the Pokédex entries added after it, measured from PokeAPI's text. "Added" is an estimate. The largest unknowns are what pret adds to trainers and how much the new fields on existing records take.

### Limits (decided in auto mode)

| Limit | Now | New |
| --- | --- | --- |
| Unpacked tree | fails over 100 MB | fails over 130 MB, warns over 120 MB. jsDelivr's default limit is 150 MB |
| npm tarball | reported only | the release check on the real pack warns over 12 MB and fails over 15 MB |
| One file | fails over 1 MB, except `manifest.json` | unchanged |
| File count | warns over 20,000 | warns over 25,000 |

If a real build passes a limit, the order is:

1. Store `indexes/forme-encounters/` more compactly. It is a 20.7 MB copy of rows in `location-areas/`, and the one-fetch answer stays.
2. Write a trainer battle shared by two version groups once.
3. Ask the owner before dropping that copy, leaving out data or raising a limit. No build ticket does any of these by itself.

Passing the 120 MB warning also reopens the one-package decision. The build measures the size again after trainers and after places land, the two largest additions.

### Loading (decided in auto mode)

- **One package, one entry point.** No add-on package and no `pkdex/trainers` import. [ADR 0008](../../../../docs/adr/0008-game-text-ships-for-moves-abilities-items.md) already refused a separate text package.
- **Each new kind has its own lookup** on the client from `createDex()`. A lookup reads its files on the first call that needs them. `pkdex/data/*` still gives any file directly.
- **Ordinary calls never read the new folders.** `species.get`, `formes.list`, creating a `dex.at` view and every other existing call read only what they read today. A test records file reads and proves it. This is what "outside the default import" means in tickets 012, 019, 027, 029 and 032: there is no import that carries data.
- **New fields on existing records** come with the record, as their tickets say. New text and history stay out of `index.json`, because `list` reads that file whole. An index gains a field only when a ticket names a filter that needs it. So far that is `habitat` in `species/index.json`, from [ticket 009](./009-species-item-fields.md).
- **Views.** A lookup exists on `dex.at(...)` when its records name games or version groups. A kind the chosen game lacks gives `[]` from a list and `undefined` from a `get`, never another game's data.

| Lookup | Reads | On a view |
| --- | --- | --- |
| `dex.trainers` | `trainers/` | yes |
| `dex.battleFacilities` | `battle-facilities/` | yes |
| `dex.shops` | `shops/` | yes |
| `dex.items.pickups(itemId)` | `indexes/item-pickups/` | yes |
| `dex.encounters.special(formeId)`, `.raids(formeId)`, `.outbreaks(formeId)` | `indexes/forme-special-encounters/`, `forme-raids/`, `forme-event-outbreaks/` | yes |
| `dex.locations.undergroundLevels()` (agent) | `underground-levels.json` | yes |
| `dex.cooking` | `cooking/` | yes |
| `dex.pelago`, `dex.refresh`, `dex.amie` | `side-features/`: `poke-pelago.json`, `pokemon-refresh.json` and `pokemon-amie.json`. The shared `petting.json` and `affection-messages.json` are read by both `dex.refresh` and `dex.amie`, each giving its own games' rows (agent) | yes |
| `dex.farmHarvests` (agent) | `farm-harvests.json`, the Legends: Arceus farm of [ticket 022](./022-later-contest-berry-shape.md) | yes |
| `dex.contests` | `contests.json` | yes |
| `dex.conquest` | `conquest/` | no |
| `dex.competitive.randomBattles(ruleset, kind)`, and the same on `dex.cap` | `competitive/random-battles/` and `cap/random-battles/` | no |

`dex.cap`, `dex.special`, `dex.competitive`, `dex.statRules` and `dex.battleRules` stay as tickets 010 and 013 chose them. Tickets 034, 036, 037 and 038 name any further lookup by these rules. The names are cheap to change until the first npm release, so [Create the build map](./015-build-map.md) shows them to the owner with its ticket list.

### Files over 1 MB (decided in auto mode)

Two planned files are too big: the Draft Factory matchups (1.74 MB) and the Legends: Z-A trainers (about 1.4 MB). This changes the paths in tickets 019 and 024.

- **Trainers.** Every version group has the same layout: `trainers/{versionGroupId}/index.json` and `1.json`, `2.json` and so on. An index row is `{id, games, trainers: [{class?, name?}], location?, facility?, part}` (agent: the exact fields). Parts fill in ID order up to 800,000 bytes, and a battle is never split. `trainers/classes.json` stays.
- **Matchups.** `competitive/random-battles/9/draft-factory/index.json` and numbered parts of at most 250 matchups, about 660 KB each. The index gives the number of parts and which matchups each holds.
- **Any other file** stays whole unless it passes 1 MB. Then it follows the same rule.
- Part numbers can change between releases, so a caller who reads raw files goes through the index. The docs say so.

### Checks for the build

- Importing `pkdex` in a browser bundle pulls in no data JSON.
- Measure the installed size on disk and the install time once, and put them in the README. Many small files take more disk than their byte total.
- Before the stable release, fetch one old file, one new file and one split part from jsDelivr on a prerelease. Publishing it needs the owner's OK.

### Excluded

Add-on packages, an extras package, separate entry points, raw files with no client calls, exempting the two big files, a 2 MB file limit, one file per trainer location, and cutting the encounter copy now.
