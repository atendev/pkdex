# Batch C report: Legends: Arceus and Z-A web sources

Checked on 2026-12-10, branch `wayfinder/batch-c`, stacked on `wayfinder/batch-b-orre`. Every request used the client name `pkdex-data-build`, waited at least three seconds between requests, and stayed under 20 pages per site. Fetched files were kept outside the repository and treated as data. No source was added to the build, so no manifest, NOTICE, LICENSE-DATA or fixture changed and `manifests/` needs no refresh.

## Access and terms

| Source | `robots.txt` | Terms | Verdict |
|---|---|---|---|
| Serebii | Disallows `/hidden/ranch/` and `/crossword/` only | No terms page (404). Footer: "All Content is © Copyright of Serebii.net". | Readable, terms silent. By hand only, as ADR 0005 says. Needs the user to add it as an input. |
| dittobase | Allows `/`, disallows `/stream` and `/holocron` | Section 12 forbids bots, crawlers, scrapers and other automated tools to read or collect its content without written permission. | Not used. No data page fetched. |
| project-arceus | Not fetched | Its `docs/legal-audit.md` calls its tables' status unresolved | Held. Flagged for the user. |

No site answered with a 403 or 429.

## C1 Serebii Legends: Arceus

What held up:

- The `attacks` page lists 177 moves. That is exactly pkdex's Arceus move roster (177 present, none missing either way).
- Its PP equals PKHeX's `MoveInfo8a.PP` table (game-data tier, pinned commit `cd20cbe`) for 177 of 177 moves.
- On `movemastery`, Std Power and Std Accuracy equal the attacks page for all 148 moves that have both.
- Against Generation 8 the values differ widely (138 of 177 rows), as Arceus rebalanced moves, so mainline is no check.

What it would fill, if added: 531 `no-source` values (power, accuracy and PP of 177 moves). `effect`, `critRatio`, `statChanges` and the rest stay `no-source`.

Conflicts with what ships (type and category, nothing else is shipped): Spikes and Stealth Rock are physical attacks in Arceus and ship as status moves; Double Hit is a status move with no power on the page, which looks like a page error. These were not entered in `exceptions/history-conflicts.json`, because no build check reads the source and a stale entry would fail the build.

Not mappable to the schema:

- Items (`items`, `newitems`): effect text and locations only. Nothing numeric.
- Drop items (`itemscarried`): per Pokémon an item and a chance, with Alpha rows, plus level-tiered Grit drops. Arceus has no held items, and `HeldItem` is a held item. Options: a new drop record, a `source: drop` field on `HeldItem`, or leave it.
- Strong and Agile style values (power, accuracy, speed and turns): the schema has no style dimension. Options: a per-style overlay on the move, a separate `styles` record, or leave it and keep the note in limitations.

## C2 project-arceus

Held, not fetched. Per the checklist and earlier reports it holds Arceus move, move effect and item effect tables and spawn tables (`pml_moves`, `pml_move_effects`, `item_effects`, `field_spawn_*`). Its own legal audit calls their status unresolved. Flagged for the user.

## C3 dittobase

Not used (terms above). Alternative evidence from the Z-A dump already pinned: all 97 Z-A Mega formes carry the effort yield, catch rate, friendship and growth of their base form (0 differences). The dump has no base experience (only an addend of 0), so Mega and Ogerpon Tera base experience stay `no-source`. Asking dittobase for written permission is the only route to its pages.

## C4 Serebii Z-A

By hand only. Moves: 337 listed with cooldown and base power, no PP, no accuracy. Power agrees with the dump on 334 of 337 and type on 337 of 337. Three disagree (Heat Crash, Heavy Slam, Super Fang: 1 in the dump, none on the page), and the dump stays. Three dump moves are not on the page (Forest's Curse, King's Shield, Land's Wrath). Items and TMs: effect text and locations, no price. The rule that Z-A has no PP and no accuracy is in `docs/limitations.md`; no value was invented, and `HitPer` stays unused.

## Open decisions

1. May Serebii be a `community-compiled` build input for Arceus move values (the work is a source file, a loader, a name map, a fixture and tests, as for Almar's)?
2. May PKHeX's `MoveInfo8a.PP`, a numeric table in C# source, be read for Arceus PP (ADR 0005 leaves parsing PKHeX code open)? It is higher tier than Serebii.
3. Where drop items and Strong and Agile values go (options above).
4. Whether to ask dittobase for permission.
5. Z-A PP and accuracy stay `no-source` markers, because the mechanics table has no cell for "the game has none". A PP and accuracy governor would be a schema change.

## Verification

Fixture build before and after: `no-source` 10,538 and 10,538 (the batch changes no data). `bun test` 1,384 pass, 11 skip, 0 fail; `bun run typecheck` and `bun run docs:check` clean.
