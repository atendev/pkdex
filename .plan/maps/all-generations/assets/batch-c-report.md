# Batch C report: Legends: Arceus and Z-A web sources

Checked on 2026-12-10, branch `wayfinder/batch-c`, stacked on `wayfinder/batch-b-orre`. Every request used the client name `pkdex-data-build`, waited at least three seconds between requests, and stayed under 20 pages per site. Fetched files were kept outside the repository and treated as data. Serebii was added to the build after the user's decision (C1). dittobase stays refused and project-arceus held. The manifest hash was refreshed by hand: `manifests/source-manifest.json` has the `serebii` entry and the PKHeX file hash, and `build-manifest.json` has the new `sourceManifest.sha256`. Data file hashes wait for the next full build.

## Access and terms

| Source | `robots.txt` | Terms | Verdict |
|---|---|---|---|
| Serebii | Disallows `/hidden/ranch/` and `/crossword/` only | No terms page (404). Footer: "All Content is © Copyright of Serebii.net". | Readable, terms silent. By hand only, as ADR 0005 says. Needs the user to add it as an input. |
| dittobase | Allows `/`, disallows `/stream` and `/holocron` | Section 12 forbids bots, crawlers, scrapers and other automated tools to read or collect its content without written permission. | Not used. No data page fetched. |
| project-arceus | Not fetched | Its `docs/legal-audit.md` calls its tables' status unresolved | Held. Flagged for the user. |

No site answered with a 403 or 429.

## C1 Serebii Legends: Arceus (added after the user's decision)

The first pass left Serebii unused: no terms page, only a copyright line, and ADR 0005 kept it hand-read. The user then decided Serebii may be a `community-compiled`, `updates: manual` numbers-only input, and that PKHeX's `MoveInfo8a.PP` may be read for Arceus PP.

What held up:

- The `attacks` page lists 177 moves, exactly pkdex's Arceus roster (177 present, none missing either way).
- Its PP equals PKHeX's `MoveInfo8a.PP` (game-data, pinned commit `cd20cbe`) for 177 of 177 moves.
- On `movemastery`, Std Power and Std Accuracy equal the attacks page for all 148 moves that have both.
- Against Generation 8 the values differ widely (138 of 177 rows), as Arceus rebalanced moves, so mainline is no check.

What was built: `scripts/history/serebiiSource.ts` (fetch two pages, robots first, 3 s pause, stop on non-200, numbers-only extract with page hashes), `scripts/history/serebii.ts` (name join, checks `serebii:names`, `:roster`, `:mastery`, `:pp`, `:conflict`), PKHeX `decodeArceusPp` and `Pkhex.arceusPp`, the `serebii` manifest entry and tier, the `serebii-check` step, `tables/serebii-names.json` (empty: all 177 names join), fixtures (`serebii.json.gz`, `pkhex.json.gz` with the PP table), 23 tests, NOTICE, LICENSE-DATA, ADR 0005, limitations and changelog.

What it fills: `pp` of 177 moves from PKHeX (higher tier), `power` and `accuracy` of 174 moves from Serebii. Everything else (`critRatio`, effects) stays `no-source`.

Conflicts (all category, shipped value wins, entries in `exceptions/history-conflicts.json`): Spikes and Stealth Rock are physical attacks on the page and ship as status; Double Hit is a status move with no power on the page, a shifted row. A row whose type or category disagrees with the shipped record is not read for power and accuracy, so these three keep `no-source` there (6 values), and no record is made inconsistent.

Not mappable to the schema, and not designed:

- Items (`items`, `newitems`): effect text and locations only. Nothing numeric.
- Drop items (`itemscarried`): per Pokémon an item and a chance, with Alpha rows, plus level-tiered Grit drops. Arceus has no held items, and `HeldItem` is a held item. Options: a new drop record, a `source: drop` field on `HeldItem`, or leave it.
- Strong and Agile style values (power, accuracy, speed and turns): the schema has no style dimension. Options: a per-style overlay on the move, a separate `styles` record, or leave it.

## C2 project-arceus

Held, not fetched. Per the checklist and earlier reports it holds Arceus move, move effect and item effect tables and spawn tables (`pml_moves`, `pml_move_effects`, `item_effects`, `field_spawn_*`). Its own legal audit calls their status unresolved. Flagged for the user.

## C3 dittobase

Not used (terms above). Alternative evidence from the Z-A dump already pinned: all 97 Z-A Mega formes carry the effort yield, catch rate, friendship and growth of their base form (0 differences). The dump has no base experience (only an addend of 0), so Mega and Ogerpon Tera base experience stay `no-source`. Asking dittobase for written permission is the only route to its pages.

## C4 Serebii Z-A

By hand only. Moves: 337 listed with cooldown and base power, no PP, no accuracy. Power agrees with the dump on 334 of 337 and type on 337 of 337. Three disagree (Heat Crash, Heavy Slam, Super Fang: 1 in the dump, none on the page), and the dump stays. Three dump moves are not on the page (Forest's Curse, King's Shield, Land's Wrath). Items and TMs: effect text and locations, no price. The rule that Z-A has no PP and no accuracy is in `docs/limitations.md`; no value was invented, and `HitPer` stays unused.

## Open decisions

1. Where drop items and Strong and Agile values go (options above).
2. Whether to ask dittobase for permission.
3. Z-A PP and accuracy stay `no-source` markers, because the mechanics table has no cell for "the game has none". A PP and accuracy governor would be a schema change.
4. The full online build should confirm the Arceus counts: the fixture build trims moves, so it shows fewer fills than the 531 less 6 a full build gives.

## Verification

Fixture build `no-source`: 10,538 before, 10,085 after (the fixture holds a subset of moves). `bun test` 1,407 pass, 11 skip, 0 fail; `bun run typecheck` and `bun run docs:check` clean.
