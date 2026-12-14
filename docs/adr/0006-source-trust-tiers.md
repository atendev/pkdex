# Every source carries a trust tier, an update cadence and a one-line basis

Anyone who reads a value should see how far its source can be trusted and how often that source changes. Each source gets three fields: a `tier` from a closed set, an `updates` cadence from a closed set, and a `basis` of one sentence saying why. The fields are data, written once in `scripts/pipeline/sourceTrust.ts`, copied into `manifests/source-manifest.json` as `trust`, and shipped in `meta.json` as `trust`. A tier says trust and says nothing about licence: that stays in [ADR 0005](./0005-raw-game-data-sources.md) and `NOTICE`.

## The tiers

| Tier | Meaning | Sources today |
| --- | --- | --- |
| `game-data` | Numbers read from the game's own files or from a literal disassembly of them. | `zaTextport`, `pkhex`, `pkhexWild`, `xdCode`, `pret` |
| `curated-database` | A maintained database derived from game data and community checks. | `pkmn`, `pokeapi`, `sprites`, `showdown`, `champions` |
| `community-compiled` | Pages compiled by hand or by tool. Read only for gaps, and cross-checked against a higher tier. | `almars`, `serebii`, `bulbapedia` |
| `derived` | Values pkdex computes or curates itself: `tables/`, `exceptions/`, `curated/`. | `pkdex` |

The order is the order of trust, and it is a guide to who wins a disagreement only where ADR 0004, ADR 0005 and ticket 004 already say so. The tier does not change a conflict rule. The two lower tiers differ in what stands behind them: a curated database is checked against the games by people who own them, and a compiled page is one person's reading.

`updates` says how the upstream changes, not how pkdex pins it (the pin is the `commit` or `version` beside it):

- `continuous`: at any time, with no release rhythm (PokeAPI, `@pkmn`, the sprite repository).
- `per-game-update`: when a game is released or patched (the Z-A dump, PKHeX's tables, the Showdown mods).
- `frozen`: the game is finished, so only corrections of the source's own reading change it (pret, Pokemon-XD-Code).
- `manual`: only when a pkdex maintainer edits it.

## The rule

A source added to the source manifest without an entry in `SOURCE_TRUST` fails twice. `SourceManifest` and `SOURCE_TRUST` are checked against each other in the type system, so the typecheck fails. At build time `trustFor` compares the manifest's keys with the table and throws on a source with no tier, on an entry for a source the manifest lacks, on a tier or cadence outside the closed sets, and on a `basis` that is empty, over 160 characters or not one sentence. `tests/pipeline/sourceTrust.test.ts` covers each case and the committed manifest.

To tier a new source, see [maintaining](../maintaining.md#tiering-a-source).

## Where it shows

- `manifests/source-manifest.json`: a top-level `trust` map keyed by source. It is a map, not a field on each entry, because `pkmn` is a plain map of package versions that release tooling compares, and the `pkdex` entry (the repository's own tables) has no upstream entry to carry it.
- `meta.json` and `Meta.trust`: the same map, so a client can show it. This adds a field and removes nothing.
- The schema pages: the "Upstream" line of a page names the tier of each upstream its fields cite.

Not done: the tier is not stored per value. Shipped values carry no source (the `@source` tag exists in the schema docs only), and a per-value tier would add a field to every record for a fact the field's source already gives. History facts in `tests/golden` name no source either. A later ticket can add it if a client needs the tier next to one number.

## Considered options

- Tier fields inside each manifest entry. Rejected: `pkmn` cannot hold them without changing the shape its consumers compare, and sources the build may skip are `null`.
- A single trust score. Rejected: a number hides the reason, and the closed tier plus a sentence says it.
- Put `community-compiled` off until a source uses it. Rejected: the checklist of 2026-12-10 plans several, and the set should exist before the first one so each is tiered on arrival.

## Consequences

- Every later source (Serebii, dittobase and the others in the checklist; Almar's Guides is `community-compiled` since 2026-12-10, and Bulbapedia since 2026-12-14) is tiered on arrival, usually `community-compiled`, and the build refuses it otherwise.
- `meta.json` grows by about 2 KB. Its hash is not part of a release's identity, so no release is triggered by it alone.
- The tier of a source can change, for example when a compiled page is later checked against a table. The ADR, `SOURCE_TRUST` and the source's basis change together.
