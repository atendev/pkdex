---
type: task
blocked_by: [028-ids-and-schemas]
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T08:00:00Z
assets: [assets/042-items-report.md]
---

# Implement items

## Question

Implement the settled rebuild spec for this slice, split out of [Implement species, formes, types and natures](./029-core-entities.md) so no ticket outgrows one session. Read only: spec.md sections 6.5, 6.6 (items), 3.2 (redaction list), 13.2 (item sprites note only). Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement the item transform step: all 2,241 items (every PokeAPI row and every @pkmn item) with the 31-rename crosswalk and the Roseli Berry merge, PokeAPI `category`/`pocket`/`attributes`, @pkmn `name`, `effect`, fling, natural gift, type, users and `availability`, and the `machines` join point (the move comes only from `machines.json`, owned by 030). Apply the redaction list. Delete `scripts/build/lib/itemMap.ts`, `data/item-sprites.json`, `scripts/build/tags/itemTags.ts`, `ItemTag`, `ITEM_TAGS` and `ItemFilter.tags`. Items get no `tags` field.

Done: items build from the cache, pass the schema and the section 6.5 invariants, and golden records exist. Keep the repo's tests and type check green (`tsc` needs `NODE_OPTIONS=--max-old-space-size=12000`).

## Answer

Items are built. `scripts/build/items.ts` turns 2,223 PokeAPI rows and 580 @pkmn items into 2,236 records: 566 matched, 14 @pkmn-only (`crosswalk/item-pkmn-only.json`) and 1,656 PokeAPI-only. The crosswalk has 108 item rows: 107 `map` rows (all 35 `--held` rows and the 71 `--` names) and the Roseli Berry `merge` of rows 723 and 2279. A crosswalk entry keyed by numeric id now beats an exact name match. `leek` is @pkmn-only, and `stick` matches exactly. The step applies `exceptions/text-redactions.json` (Master Ball effect) and `exceptions/absent-fields.json` (Hopo Berry, Oak's Parcel). `checkMachineItems` is the join point for ticket 030. Item tags, the item sprite code and data, and `itemMap.ts` are gone, and items carry no `tags` field. Unit tests, a trimmed source fixture and seven golden records cover the step. The full offline build, `tsc` and 262 tests pass. Item `sprites` stay empty for ticket 032. The [decision report](../assets/042-items-report.md) lists every decision and the audit.

Timing: wall 21m, active 20m, user 0s, wait 0s, blocked 0s | setup 33s, implement 15m, audit 3m (2 rounds), gate 31s | tools 162 (6 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 156k | cost $2.66 sonnet-5-5 + $5.22 opus-5-5 + $0.03 haiku-5-5
