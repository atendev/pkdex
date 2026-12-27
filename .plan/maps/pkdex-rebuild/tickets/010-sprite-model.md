---
type: grilling
blocked_by: [002-pokeapi-coverage, 003-data-licensing, 006-id-scheme]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T13:57:19Z
assets: [../assets/010-sprite-model-grilling.md, ../assets/010-sprite-model-scripts/, ../assets/010-sprite-model-report.md]
---

# Sprite model

## Question

Which sprite variants are recorded, and how do we know each one exists, so nothing falls back to the default URL? Which host is the source of truth (PokeAPI sprites repo vs Showdown), and are URLs stored or derived from a pattern? Does item sprite data stay, given that `itemMap.ts` is a frozen pokesprite copy? Licensing settles hosting: hotlink, self-host, or point at PokeAPI's CC0-licensed repo layout? Showdown asks users not to hotlink, and `nationalpokedex/phms` has no license.

About 30k of 60k sprite refs are mislabeled duplicates.

Evidence: [002 asset](../assets/002-pokeapi-coverage.md) (null key means missing, sprite manifest), [003 asset](../assets/003-data-licensing.md), [02-ingestion-secondary.md](../assets/review/02-ingestion-secondary.md), [03-data-accuracy.md](../assets/review/03-data-accuracy.md).

## Answer

PokeAPI's sprites repository is the only sprite source and the only host pkdex points at. A sprite is recorded only when PokeAPI names the file and the file exists at one pinned commit of that repository. The data stores file stems, not URLs, and nothing ever falls back to another image. Facts and the full grilling log are in [010-sprite-model-grilling.md](../assets/010-sprite-model-grilling.md). Scripts are in [010-sprite-model-scripts/](../assets/010-sprite-model-scripts/).

**Source and hosts.** PokeAPI/sprites only. Showdown (`play.pokemonshowdown.com`), msikma/pokesprite, pokepast.es and `nationalpokedex/phms` are dropped as sprite hosts. PokeAPI already mirrors the Showdown animated GIFs (`other/showdown`, 1,476 subjects) and the Gen 5-style sprites (1,540). Icons come from PokeAPI's icon sets, so phms has no role. A subject PokeAPI lacks gets no sprite rather than a second host. @pkmn `spriteid` plays no part and nothing from it ships. pkdex ships no Showdown sprite keys. A consumer who builds Showdown URLs from `sourceIds.showdown` hotlinks Showdown at their own risk, against Showdown's request. This replaces the ID scheme answer's line that sprite file keys come from "@pkmn `spriteid` and PokeAPI sprite fields". They come from PokeAPI sprite fields only.

**Existence.** A sprite exists when its PokeAPI key is non-null and its path is in the git tree of PokeAPI/sprites at the pinned commit. The tree comes from a blobless, no-checkout, depth-1 clone and `git ls-tree` (about 1 second and 2.4 MB, and the listing matches the published manifest exactly). No HEAD requests. When the two disagree, the entry is dropped and listed in the build report (check 8), and the build still passes. A PokeAPI rebuild lagging the repo is normal upstream drift, and the forme still fails check 5 if it is left with no sprite at all. PokeAPI paths missing from the tree are dropped (today: four Xerneas B/W animated leaves). Tree files PokeAPI doesn't reference are not added, because guessing a file's owner from its name would re-implement PokeAPI's stem rules.

**Sprite commit.** Each data rebuild pins PokeAPI/sprites HEAD at fetch time and records the SHA with the PokeAPI snapshot provenance. A release ships exactly one SHA.

**Subjects.**
- A forme takes sprites from the PokeAPI `pokemon` row named by its `sourceIds.pokeapi`.
- A non-default appearance takes sprites from its own `pokemon-form` row.
- A default appearance has no sprite record. It is the forme's sprites. Default form rows have the same key set as their pokemon row, and the 236 non-default form rows never reuse the base pokemon's file, so this split never double-labels.
- An item takes one `default` sprite from its PokeAPI item row. All 2,223 item rows have one, including the 56 newest Gen 9 items.
- Nothing borrows: not from the default forme, the species, or a crosswalk merge sibling. In a crosswalk `split`, the entry may name exactly one target as sprite owner. Only that target gets the row's sprites. With no owner named, every target is a sprite gap.

**Vocabulary.** pkdex owns a closed vocabulary. A checked-in table maps each of PokeAPI's 247 sprite keys to a (sprite set, sprite variant) and gives the folder and extension for each pair.
- Sprite variant: front or back, shiny or not, female or not. The female flag is only for real female-difference files. Gender formes such as Meowstic (F) use the non-female variants.
- Style sets: `main` (PokeAPI's top-level sprites), `home`, `official-artwork`, `dream-world`, `showdown`, plus `official-artwork-red-blue`, `official-artwork-red-green` and `official-artwork-gold-silver`.
- Game sets are named by the narrowest game record the folder covers: the version group ID (`scarlet-violet`, `black-white`), or the version ID where the folder covers one version (`gold`, `silver`). Animated, icon and Gen 1 and 2 extra sets add a suffix: `-animated`, `-icons`, `-gray`, `-transparent` or `-gbc`.
- The table records each game set's link to its version group or version, and the three historical artwork sets link to their version groups. The other style sets have no link.
- Every PokeAPI sprite key ships in some set, icons included. None is filtered out.

**Storage.** For each present (set, variant), the data stores only the file stem (`201-b`, `10100`). The URL is `base + folder(set, variant) + "/" + stem + extension(set, variant)`. Each of the 247 keys maps to exactly one folder and extension, so the folder is never stored. The stem is stored for each entry, because 31 form rows mix stems (`unown-a` uses `201` and `201-a`). Nothing is guessed. The data never stores a host. The client API (014) offers a default base of `https://raw.githubusercontent.com/PokeAPI/sprites/<sprite commit>/sprites/`, and callers may override it with a mirror or self-hosted copy. A pinned base keeps every URL immutable for the life of a release. pkdex never hosts or bundles images, per the licensing decision. The docs should tell heavy users to mirror, since GitHub may throttle excessive raw traffic. The images are Nintendo/TPC art. PokeAPI's CC0 covers only its contributors' rights.

**No fallback.** A missing (set, variant) is absent. Any precedence, such as "HOME, else official artwork", is an explicit choice by the caller or the client API, and it must report which set and variant it returned.

**Build checks.** Checks 1 to 7, 9 and 10 fail the build. Check 8 only reports.
1. Every derived path equals PokeAPI's path for that key.
2. Every shipped path is in the pinned tree.
3. Within one subject, no two (set, variant) entries share a path.
4. A non-default appearance never has the same path as its forme for the same (set, variant).
5. A forme or appearance with no sprite must be listed in the checked-in sprite-gap list with a reason. Today four Koraidon and Miraidon form rows have no sprite.
6. A PokeAPI sprite key missing from the (set, variant) table fails.
7. A stale gap-list entry fails, meaning the subject now has sprites or no longer exists.
8. Reported: PokeAPI paths missing from the tree, and the count of tree files no entry uses.
9. A split entry's named sprite owner must be one of its own targets.
10. Every game set link resolves to an existing version group or version record.

Output is sorted and deterministic, so a rebuild from unchanged sources is byte-identical. Checks 3 and 4 guard against the 29,974 mislabeled duplicates in today's `sprites.json`.

**Assumptions for parallel tickets.**
- Pipeline and validation (012) owns which phase fetches the tree, runs the checks and records the SHA, plus the gap-list file format. This answer assumes a phase that runs after the crosswalk resolves source IDs.
- Distribution shape (013) owns the on-disk encoding (for example a default stem per subject plus overrides, or bitmasks per set) and whether sprites load lazily. This answer fixes only the logical content: subject, set, variant, stem, the key table and the sprite commit.
- Client API contract (014) owns the lookup API, the default base URL option and any precedence helper, within the no-fallback rule.
- Item data scope (018) owns which items exist, what happens to the rest of `itemMap.ts`, and whether an item with no sprite fails the build or only reports. Item sprite gaps follow the forme gap-list pattern once 018 settles item scope.
- Every version group or version that a game set links to (including `champions`, `legends-za` and `red-green-japan`) is assumed to exist as a game record. If game data leaves one out, check 10 fails and forces the decision.

**Vocabulary recorded.** CONTEXT.md gains Sprite, Sprite set, Sprite variant, Sprite gap and Sprite commit.

**Excluded:** Showdown, pokesprite, pokepast.es and phms as hosts, HEAD-request existence checks, existence from PokeAPI's JSON alone or from the tree alone, absolute URLs or repo paths as stored data, a stored host, `master` as the base, re-hosting or bundling images, borrowing sprites from another subject, flagged fill-ins, the old `SpriteSource`/`SpriteVariant` enums, PokeAPI key paths as public vocabulary, a curated current-gen subset of sets, a merged `gold-silver` set, and shipping @pkmn `spriteid`.

Timing: wall 8m, active 8m, user 0s, wait 0s, blocked 0s | grill 6m, implement 41s, audit 1m (2 rounds) | tools 63 (9 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 149k | cost $3.08 opus-5-5 + $0.01 haiku-5-5 + $0.15 sonnet-5-5
