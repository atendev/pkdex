---
type: task
blocked_by: [9]
claimed_by: wfm-deepening-master-1798100375
---

# Settle move values in the resolver

## Question

Settle every move field that has a rival source: the XD, Z-A, Legends: Arceus and Champions values, the `@pkmn` effect fields and the `UNSOURCED_MOVE_*` lists. Settle type and category first and pass them to the Arceus readers. The raw Champions mod `pp` keeps feeding today's comparisons. The disagreements between the two Arceus pages, which `moves-history` reports today, come from the resolver with the same key and finding. `buildMoveHistory` keeps redaction, `styles`, the Z-A timings and the variants. Derive move `granularity` from the winning layers, the XD Shadow moves included, and delete the hand lists and `onOwnValue` for settled fields.

Done when:

- `buildMoveHistory` chooses between sources for no field, and Z-A type and power are read in one place.
- Tests cover the order on XD, Z-A, Legends: Arceus (fill, and `no-source` with no fill) and Champions PP, and an optional field its winning source lacks (`none-in-this-game`).
- The same before and after build comparison as the first ticket, with the Arceus veto and style findings unchanged.
- Typecheck, `bun test tests` and `docs:check` pass.

## Answer

`scripts/history/settleMoves.ts`, called by `resolveHistory`, settles every move field with a rival source: XD, Z-A, Legends: Arceus, Champions PP, the `@pkmn` effect fields and the unsourced lists. `buildMoveHistory` chooses between sources for no field. Arceus page conflicts come from the resolver's `comparisons`, vetoes reach `moves-history` through the `arceusVetoes` bag key, and move `granularity` comes from the winning layers. The intermediate `history` bag value is left out of the marker check and the missing-value count. Built data, manifests and report findings match `5306bf7`. Report: `../assets/010-settle-move-values-in-resolver-report.md`.

Timing: wall 44m, active 44m, user 0s, wait 0s, blocked 0s | implement 35m, audit 9m (3 rounds) | tools 115 (6 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 189k | cost $3.15 sonnet-5-6 + $0.04 haiku-5-5
