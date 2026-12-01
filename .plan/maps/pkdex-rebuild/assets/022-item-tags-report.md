# 022 Item tags: decision report

Ticket: [Item tags](../tickets/022-item-tags.md). Auto mode, run as a child of wayfinder-master. Grilling log: [022-item-tags-grilling.md](./022-item-tags-grilling.md). Script: [coverage.ts](./022-item-tags-scripts/coverage.ts).

The council ran in single mode, with only the Claude seat (Haiku). The Gemini and GPT seats did not run.

## Process

1. The main thread read the Tag sources and Item data scope answers, today's `itemTags.ts`, `ITEM_TAGS` and `ItemFilter`, and measured @pkmn/dex 0.10.11 Gen 9 against one PokeAPI GraphQL dump of item category, pocket and attributes (2,223 rows).
2. The main thread sent one grilling round of five questions to a Sonnet grilling subagent. It accepted all five recommendations and raised two gaps, which the main thread settled from earlier decisions.
3. The F-07 fix went in on its own commit.
4. The council audited the Answer, the log, the script, the CONTEXT.md term and the fix.

## Decisions

### D1. Items carry no `tags` field
- Question: do items carry tags at all?
- Options: (A) no `tags` field; (B) a source-flag alias set over category, pocket and attributes; (C) a curated tag table.
- Choice: A. Recommended by the main thread, accepted by the grilling subagent.
- Reason: every signal today's tags rename already ships as its own field. B gives two filter keys for one fact, the F-31 problem Tag sources removed from moves and abilities. C has no candidate concept. The validator fails on an item record with `tags`.

### D2. Where each of today's tags goes
- Question: what replaces each of the 37 declared tags, plus `plate` and `other`, which the builder emits without declaring?
- Options: (A) map each one to a field or drop it with a reason; (B) A, but keep @pkmn `boosts` and `ignoreKlutz` as raw fields.
- Choice: A. Recommended by the main thread, accepted by the grilling subagent. The council made the table complete: `tm`/`tr`, the separate `vitamin` row, the `drive` source and the seven tags with no code path.
- Reason: Item data scope already excluded raw @pkmn boolean flags. The categories behind `candy`, `fossil`, `incense`, `sport-balls` and `drives` are absent from PokeAPI.

### D3. Items index fields
- Question: which fields does the items index carry now that tags are gone?
- Options: (A) `category`, `pocket`, `attributes`, `availability`; (B) A plus `introducedIn`; (C) `category` only; (D) A plus `type`, `users` and fling.
- Choice: B. Recommended by the main thread, accepted by the grilling subagent with a filter-use sentence per field.
- Reason: each field replaces a tag filter or today's `generation` filter. C loses the berry, ball and holdable filters. D adds fields that category already narrows.
- Accepted loss: no TM-versus-TR filter. The Learnset model made the machine kind a machine attribute, which lives in `machines.json`.

### D4. Mismatches between @pkmn flags and PokeAPI filing
- Question: what about Strange Ball, which PokeAPI files under `key/event-items`, so a `pokeballs` pocket filter misses it?
- Options: (A) ship PokeAPI's filing and report it upstream; (B) a `pokeball` membership table; (C) a Strange Ball override.
- Choice: A. Recommended by the main thread, accepted by the grilling subagent.
- Reason: Item data scope ruled out override tables, and one item does not justify one.

### D5. Today's code and F-07
- Question: what happens to the item tag builder before the spec is implemented?
- Options: (A) delete it at implementation and fix F-07 now; (B) delete it now; (C) leave it unfixed until implementation.
- Choice: A. Recommended by the main thread, accepted by the grilling subagent.
- Reason: B breaks the current build and client. C leaves a race in a build that stays in use. The fix awaits the supplement load at the start of `buildTags`. `TagBuilder.run` calls `buildTags` once per instance (`scripts/build/tags/base.ts:28`). Tests: 78 pass, and the one failure (`getAllLearnsets - filter by generation`) predates this batch. `tsc` reports 5 errors, all in other files and all pre-existing. No data rebuild was run.

### D6. Gaps the grilling subagent raised
- `ItemFilter.tags` goes. The filter is derived from the new index fields. Decided by the main thread.
- The 10 Gen 2 @pkmn-only berries must get a category in the `berries` pocket from Item data scope's table. Decided by the main thread.

### D7. Glossary
- CONTEXT.md gains **Item attribute**, which says items carry no tags. Decided by the main thread.

## Assumptions for tickets decided in parallel
- Public docs set: there is no item tag page, and item filtering is documented through the index fields.
- Pokédex coverage: no effect, since items have no Pokédex field.

## Audit

Verdict: APPROVE in round 4, score 8, single mode. Only the Claude seat ran, on Haiku, and the Gemini and GPT seats show `-`. The main thread declined two minor problems.

| Round | Verdict | Score | Problems |
|---|---|---|---|
| 1 | DISAPPROVE | 6 | 2 blocking, 4 minor |
| 2 | DISAPPROVE | 6 | 1 blocking, 4 minor |
| 3 | DISAPPROVE | 7 | 6 minor |
| 4 | APPROVE | 8 | 2 minor, both declined |

Ledger:
- Report link pointed at a missing file (rounds 1 and 3). Rebutted in round 1, since the report is written at the commit gate. Fixed in round 4 by writing this report before the last round.
- The Z-crystal facts row contradicted the slug-match note. Fixed: the 29 is PokeAPI's `z-crystals` count, and the rows match through the crosswalk.
- `introducedIn` had no source. Fixed: it cites Item data scope's definition.
- The closed-schema claim was uncited. Fixed: stated as a validator rule.
- The Gen 2 berry pocket rested on no evidence. Fixed: made a requirement on Item data scope's table.
- "No longer exist" implied a history. Fixed: "absent from the 2026-12-01 dump".
- `tm` was missing from the table. Fixed: `tm`/`tr` map to `all-machines`, and the table now covers all 37 declared tags plus `plate` and `other`.
- The `drive` row was unverified. Fixed: `drives` is measured absent, and `drive` maps to `type` and `users`.
- The `vitamin` row hid two categories. Fixed: own row.
- The `type`/`users` counts were unmeasured. Fixed: 56 and 153, measured by the script.
- The Pokédex coverage assumption was unsupported. Fixed: items have no Pokédex field.
- The "four keys" count was off by one. Fixed: five.
- The TM-versus-TR filter loss was unstated. Fixed: accepted, with a pointer to the Learnset model.
- 338 = 338 is not set equality. Fixed: the script checks both directions, and 0 rows differ.
- The docs assumption read as a fact. Fixed: stated as an assumption.
- The F-07 fix was unverified, and a second `buildTags` would reload. Rebutted: `run` calls `buildTags` once (`base.ts:28`), and the tests and `tsc` results are in D5. The seat dropped it.

Declined minor problems:
- `category` and `pocket` are both in the index, which looks like "two keys for one fact". Declined: pocket is a coarser grouping, 8 values against 54, that Item data scope already ships. One pocket value such as `berries` spans 7 categories, so it is a filter no single category value replaces, not a renamed copy.
- "A filter names both" assumes multi-valued filters. Declined: today's `FilterField<T>` is `FilterValue<T> | FilterValue<T>[]` (`src/types/filters.ts:62`), and the Client API contract derives each filter type from its index type.
