---
type: grilling
blocked_by: [002-species-item-facts]
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-27T20:46:33Z
assets: [009-species-item-fields-report.md]
---

# Which species and item facts get fields

## Question

What shape do habitat, contest data, berry flavours, flags, event details, item tags and Conquest take?

## Done when

- [x] Every new item from the research has a field or a recorded reason
- [x] New terms added to CONTEXT.md

## Answer

Every fact [ticket 002](./002-species-item-facts.md) marked new ships, except the parts listed under "Not shipped". The owner chose the shapes on 2026-12-27; choices marked (agent) follow from those and were made while writing this up. Options and reasons: [report](../assets/009-species-item-fields-report.md). New terms are in `CONTEXT.md`.

General rules:

- Every new field is optional and left out where it does not apply. A flag is `true` or left out, never `false`.
- Only `hiddenAbilityMaleOnly` and the filled `fling` are history fields. The rest are plain facts, and their descriptions name the games they come from, or say that the source names none.
- Sources are PokeAPI (BSD-3-Clause) and `@pkmn` (MIT), both already in `NOTICE`. Coverage and sizes are in [the findings](../assets/002-species-item-facts.md). Loading and total size belong to [ticket 014](./014-package-size.md).

### Species

| Field | Shape | Source |
| --- | --- | --- |
| `habitat` | one of `cave`, `forest`, `grassland`, `mountain`, `rare`, `rough-terrain`, `sea`, `urban`, `waters-edge`; filterable, so it is in the index summary | `pokeapi` |
| `genderDifferences` | `true` (102 species) | `pokeapi` |

### Forme

| Field | Shape | Source |
| --- | --- | --- |
| `mother` | `FormeId`: `nidoran-m` → `nidoran-f`, `volbeat` → `illumise`, `indeedee` → `indeedee-f` | `pkmn` |
| `cannotDynamax` | `true` (6 formes) | `pkmn` |
| `hiddenAbilityMaleOnly` | `true`, in the history of the Gen 5 groups only (39 species). Governed by hidden abilities, so Gen 3 and 4, which have none, get nothing | `pkmn` |
| `eventOnly` | `true` (202 formes and one appearance, see below). Described as the simulator's label | `pkmn` |
| `simulatorEncounters` | `{generation, level, ball?, maxEggMoves?, shiny?, gender?, nature?, ivs?, abilities?, hiddenAbility?}[]` (449 rows on 253 species entries, 252 of which map), named as `events` names them. The entry that is an appearance is covered below | `pkmn` |
| `pokeathlon` | `{speed, power, skill, stamina, jump}`, each `{min, base, max}`. An appearance carries its own only where it differs from its forme (agent): Burmy's three cloaks all differ and Unown's letters hold two sets of values | `pokeapi` |
| `switchableAppearances` | `true` on `burmy`, `deerling`, `sawsbuck`, `furfrou`, `xerneas`, `koraidon`, `miraidon`, from a checked-in table with a reason per row. PokeAPI flags the first five | `curated:tables/switchable-appearances.json` |

Events gain `versionGroup?` (55 rows: `gen8bdsp`, `gen8legends` and `gen9legends` become the version group's ID) and `emeraldEgg?: true` (19 rows). `generation` stays on every event.

Two `@pkmn` entries belong to an appearance, not a forme (agent). `Appearance` gains `events?`, `eventOnly?` and `simulatorEncounters?`, in the same shapes as on a forme, set only there: Vivillon (Pokéball) has one event and is event-only, and Gastrodon (East Sea) has four events and one simulator encounter. With these five, 1,467 of `@pkmn`'s 1,513 events ship; the other 46 are on CAP or Pokéstar entries, which are for [ticket 010](./010-simulator-fields.md). An appearance's event does not enter learnsets, whose event rows point at a forme.

### Appearances

- Koraidon and Miraidon get five looks each and `minior-meteor` gets seven. `Appearance` gains `height?`, set only where it differs from the forme: 3.5 m on Koraidon's other builds, 2.8 m on Miraidon's other modes.
- Where `@pkmn` has no name for the looks (agent): the ID is PokeAPI's form identifier (`limited-build`, `orange-meteor`), the name is its English form name, and `sourceIds` holds `pokeapi` alone. The default looks are `apex-build`, `ultimate-mode` and `red-meteor`. This extends [Default appearance identity](../../pkdex-rebuild/tickets/023-default-appearance-identity.md), which fails the build on an empty `baseForme`: a crosswalk entry now names the default there.
- Xerneas gets `active` (the default, as in `@pkmn`) and `neutral`. The crosswalk merge becomes appearance entries. The build ticket must make the forme's own pictures show Active, using PokeAPI's `716-active` files where `716` shows Neutral.
- `xerneas-neutral` is also an `@pkmn` Custom entry, so [ticket 010](./010-simulator-fields.md) must not add it again as a Custom forme.

### Items

| Field | Shape | Source |
| --- | --- | --- |
| `berry` | `{flavors?, firmness?, size?, smoothness?, growthTime?, maxHarvest?, soilDryness?}`. `flavors` holds only strengths above zero; `firmness` is `very-soft`, `soft`, `hard`, `very-hard` or `super-hard`; `size` is in millimetres and `growthTime` in hours per stage. 66 berries: 64 complete, Kee and Maranga with growth and harvest only | `pokeapi` |
| `boosts` | stat stages by stat, such as `{atk: 2}` (13 items) | `pkmn` |
| `ignoresKlutz` | `true` (8 items) | `pkmn` |
| `fling` | shape unchanged. PokeAPI's power fills the 210 items where `@pkmn` has none, in every group that has the move Fling, and the source tag becomes `pkmn > pokeapi`. `flower-sweet` takes PokeAPI's 10 over `@pkmn`'s 0 through a history conflict entry: the other six sweets are 10 in `@pkmn` | `pkmn` > `pokeapi` |

This replaces the ruling in [Item data scope](../../pkdex-rebuild/tickets/018-item-data-scope.md) that PokeAPI's fling power is not used.

### Natures

`likedFlavor` and `dislikedFlavor`, left out on neutral natures. `pokeathlon` holds the change per stat, such as `{speed: -1, power: 1}`. `battlePalace` is `{lowHp, highHp}`, each `{attack, defense, support}` in percent. All from `pokeapi`.

### Contests

- A move gains `contest: {type, effect?, superEffect, combosInto?, superCombosInto?}`, where `type` is a slug such as `tough` and `effect` and `superEffect` are PokeAPI's effect numbers (467 moves; 354 have `effect`). Combos list the moves that may follow. The reverse can be worked out and is not stored.
- One file, `contests.json`, holds three objects keyed by those same slugs and numbers: `types` (5: `name`, `flavor`, `color`), `effects` (33: `appeal`, `jam`, `text`, `effect`) and `superEffects` (22: `appeal`, `text`). `text` is game text. `effect` is PokeAPI's own prose.
- `effect` covers Ruby, Sapphire and Emerald; `superEffect` covers Diamond, Pearl and Platinum.

### Conquest

Everything ships under `data/conquest/`, apart from every other record and read only when asked for:

| File | Holds |
| --- | --- |
| `species/{speciesId}.json` (200) | `galleryNumber`, `stats` (`hp`, `attack`, `defense`, `speed`, `range`), `move`, `abilities` (1 to 3, in slot order), `evolution?` on the 113 evolved species: what must hold to evolve into it |
| `moves.json` | `moves` by move ID (123): `power?`, `accuracy?`, `effectChance?`, `effect`, `range`, `displacement?`. The last three are numbers into `effects` (51), `ranges` (21) and `displacements` (5) in the same file, which hold the text once |
| `abilities.json` (98) | the 38 main-series abilities by ID, and 60 Conquest-only ones with a name |
| `warriors/{warriorId}.json` (201) | `name`, `archetype?` (163 have one), `gender`, `specialties` (type IDs), and `ranks`: `rank`, `skill`, `stats` (`power`, `wisdom`, `charisma`, `capacity`), `transformation?` on the rank it leads to, and `linkLimits` by species, zeros kept |
| `skills.json`, `kingdoms.json`, `episodes.json` | 63 skills (`name`), 17 kingdoms (`name`, `type`) and 38 episodes (`name`, `warriors?`) |

- `evolution`: `{stat?: {name, minimum}, minimumLink?, kingdom?, warriorGender?, item?, koRequired?: true}`.
- `transformation`: `{automatic?: true, requiredLink?, completedEpisode?, currentEpisode?, distantWarrior?, femaleWarlords?, pokemonCount?, collectionType?, warriorCount?, species?, warriors?}`. The last two are the listed species (89 rows) and warriors (7 rows). `collectionType` is a type ID.
- A key with no value in the source is left out.

Conquest stays outside version groups and history. `conquest-gallery` stays dropped as a Pokédex, because `galleryNumber` holds it. A Conquest-only ability never gets an ordinary ability record.

### Not shipped

| Item | Reason |
| --- | --- |
| Everything the findings mark as a repeat | Already ships, or follows from what ships. The one exception is nature flavours: the rule behind them does not ship |
| PokeAPI's `forms_switchable` as given | 65 of its 71 species already have form links, it leaves out 88 that have one, and it flags Basculegion, whose forms are its genders |
| `gmaxUnreleased`, `unreleasedHidden` | No entry is set |
| `conquest_order` | Equals the gallery number |
| Conquest `energy` | PokeAPI names the stat and holds no value for any species |
| `berry` on Hopo and Roseli | PokeAPI's rows hold no berry data |

### Gaps for `docs/limitations.md`

- Contest values for Omega Ruby, Alpha Sapphire, Brilliant Diamond and Shining Pearl: not in PokeAPI. No other source has been searched yet, so this goes to a new research ticket.
- Berry values name no game, and growth times may differ between games.
- The 60 Conquest-only abilities have no description.
- The 210 filled fling powers were not checked against a game.
