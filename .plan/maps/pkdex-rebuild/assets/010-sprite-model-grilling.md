# Sprite model: facts and grilling log

Measured on 2026-12-01 against PokeAPI GraphQL (`graphql.pokeapi.co/v1beta2`) and PokeAPI/sprites at commit `97d1af6e69e0ca7b988526c1722d4e7f63ab5790`. Scripts are in [010-sprite-model-scripts/](./010-sprite-model-scripts/). Each takes file paths as arguments.

## Facts

### PokeAPI sprite rows

- `pokemonsprites`: 1,351 rows (one per PokeAPI `pokemon`), 247 leaf keys, 333,697 leaves, 91,056 non-null. Every row has at least one sprite.
- `pokemonformsprites`: 1,579 rows (one per `pokemon-form`), same 247 keys, 100,509 non-null. Four rows have no sprite at all: `koraidon-limited-build`, `koraidon-swimming-build`, `miraidon-low-power-mode`, `miraidon-aquatic-mode`.
- Every non-null value is under `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/`.
- No row has two keys pointing at the same file (0 duplicate URLs within a row). The old pkdex `sprites.json` had 29,974 of 60,137.
- Non-default form rows (236) never reuse their base pokemon's file: 0 keys equal the pokemon row's URL for the same key. Default form rows have exactly the same non-null key set as their pokemon row.
- Each of the 247 keys maps to exactly one folder and one extension across all rows. A URL is `base + folder(key) + "/" + stem + ext(key)`.
- The file stem is constant within a pokemon row (0 mixed rows). In form rows it is not: 31 default form rows mix stems, for example `unown-a` uses both `201` and `201-a`, and `deoxys-normal` uses `386` and `386-normal`. Stems are PokeAPI pokemon IDs (`25`, `10100`) or `<species id>-<form suffix>` (`201-b`).
- The keys group into 50 sets: the top-level 8 keys, `other.home`, `other.official-artwork` (plus three historical artwork sub-sets), `other.dream_world`, `other.showdown` (GIF), and 40-odd game sets under `versions.generation-*`, including animated and icon sub-sets. Gen 1 sets add `gray`, `transparent` and (Yellow) `gbc` keys. Gen 2 adds `transparent`.
- Variant axes inside a set: front or back, shiny or not, female or not. Female files exist for about 100 subjects per set.
- Item sprites: `itemsprites` has 2,223 rows, one key (`default`), all non-null, all under `items/<item name>.png`. The 56 Gen 9 items in `items/gen9/` (mega stones from Legends Z-A and Champions, Booster Energy, the Ogerpon masks) all have rows pointing at `items/<name>.png`.

### PokeAPI/sprites repo

- The published manifest (`pokeapi.github.io/sprites/manifest.json.gz`) lists 107,764 paths: `pokemon/` 103,462, `items/` 3,395, `types/` 506, `ribbons/` 226, `marks/` 98, `badges/` 77.
- `git clone --filter=blob:none --no-checkout --depth 1` of PokeAPI/sprites takes about 1 second and 2.4 MB. `git ls-tree -r --name-only HEAD sprites/` lists 107,764 paths, identical to the manifest. A build can pin a commit and list exactly what exists at it, with no HEAD requests.
- PokeAPI's JSON can be stale against the repo. Four leaves (Xerneas and Xerneas-Neutral, B/W animated front default and shiny, `generation-v/black-white/animated/716.gif`) are non-null in PokeAPI but missing from the repo. A non-null key alone doesn't prove the file exists.
- Coverage of sets that replace other hosts: `other/showdown` GIFs cover 1,476 subjects (mirrors of the Showdown animated sprites), `versions/generation-v/black-white` covers 1,540, `home` 1,530, `official-artwork` 1,538, `scarlet-violet` 998, Gen 7 icons 1,108, Scarlet/Violet icons 1,018.

### Prior evidence

- [002](./002-pokeapi-coverage.md) section 6: null key means the file wasn't in the manifest at PokeAPI build time.
- [003](./003-data-licensing.md): sprites are Nintendo/TPC art. PokeAPI/sprites is CC0 for contributors' rights only. Showdown (`@pkmn/img`) asks users not to hotlink. `nationalpokedex/phms` has no license. Re-hosting or bundling images is a separate owner risk decision.
- [02-ingestion-secondary.md](./review/02-ingestion-secondary.md) F-06, F-22, F-24, F-28 and [03-data-accuracy.md](./review/03-data-accuracy.md) B4: about half of the old refs are mislabeled defaults, 207 slugs lose PokeAPI sprites through a slug mismatch, output varies between runs, and the 11 MB file is statically imported.

## Grilling log

Rounds are appended below.

### Round 1

- Q1 Source of truth and hosts: PokeAPI/sprites only. Showdown, pokesprite, pokepast.es and phms are dropped as sprite hosts. A subject PokeAPI lacks gets no sprite. Subagent added that the images are not CC0, only contributor rights are, and that the base URL is the caller's choice.
- Q2 Fallback policy: the data never records a sprite under a label it doesn't have. Any precedence is an explicit caller or client API choice and reports which set and variant it returned.
- Q3 Item sprites: stay, one `default` sprite per item from the PokeAPI item row named by the item's PokeAPI source ID. `itemMap.ts` stops being a sprite source. Which items exist goes to 018.

### Round 2

- Q4 Existence: non-null PokeAPI key AND path in the git tree at the pinned commit. Disagreements are reported, never shipped.
- Q5 Storage: per present (set, variant), the file stem only. A checked-in table gives folder and extension. The build proves each derived path equals PokeAPI's. The pinned SHA ships as provenance. Disk encoding is 013's.
- Q6 Default base: `https://raw.githubusercontent.com/PokeAPI/sprites/<pinned SHA>/sprites/`, overridable. Subagent condition: a client convenience (014), never a stored field per sprite. pkdex never hosts or bundles images.
- Q7 Subjects: forme ← `pokemon` row, non-default appearance ← `pokemon-form` row, default appearance is the forme's sprites, item ← item row. No borrowing.
- Q8 Gaps: build fails on a forme or appearance with zero sprites unless it is in a checked-in sprite-gap list with a reason.
- Q9 Vocabulary: pkdex-owned sprite sets (game sets by version group ID) and variant = facing × shiny × female. Checked-in key table. Subagent added: an unmapped PokeAPI key fails the build.
- Q10 Sets: all ~50 ship, icons included.

### Round 3

- Q11 Split targets: a split entry may name exactly one sprite owner. Only that target gets the row's sprites. With no owner named, every target goes to the gap list.
- Q12 Build checks: accepted, (1) to (7) fail and (8) reports. Subagent added (9): a named sprite owner must be one of the split's own targets. Output is sorted and byte-identical across rebuilds with unchanged sources.
- Q13 Pin update: each rebuild pins PokeAPI/sprites HEAD at fetch time and records the SHA with the PokeAPI provenance. A release ships one SHA.
- Q14 `spriteid`: plays no part, ships nothing. The ID scheme answer's sentence on sprite file keys should read "PokeAPI sprite fields only".
- Q15 Terms: Sprite, Sprite set, Sprite variant, Sprite gap, Sprite commit. Avoid: sprite source, sprite URL as stored data, fallback sprite.
- Q16 Item sprite gaps: same gap rule once 018 fixes item scope. 018 decides fail or report.

Fact found after round 3: PokeAPI has 32 version groups. Sprite folders `gold` and `silver` are per version inside version group `gold-silver`, so "game sets named by version group ID" doesn't hold for them. Official-artwork sub-sets use `red-and-blue`, `red-and-green` and `gold-and-silver`, which match no version group.

### Round 4

- Q17 Game set naming: a game sprite set is named by the narrowest game record its folder covers: the version group ID, or the version ID for `gold` and `silver`. Sub-sets add `-animated`, `-icons`, `-gray`, `-transparent` or `-gbc`. The table records each game set's link. Style sets (`main`, `home`, `official-artwork`, `dream-world`, `showdown`) have none. The historical artwork folders become `official-artwork-red-blue`, `official-artwork-red-green` and `official-artwork-gold-silver`, linked to their version groups. Subagent added check (10): every game link must resolve to an existing version group or version record.

The frontier is empty after round 4.
