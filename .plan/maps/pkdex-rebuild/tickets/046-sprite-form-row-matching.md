---
type: task
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796224875
assets: [../assets/046-sprite-form-row-matching-grilling.md, ../assets/046-sprite-form-row-matching-report.md]
---

# Match unmatched PokeAPI form rows to formes for sprites

## Question

Surfaced by [Implement sprites](./032-sprites.md). The sprite gap list holds 49 formes. 45 of them have a same-named PokeAPI form row that no crosswalk entry matches (Arceus, Silvally, Genesect, Vivillon fancy and others). Add the crosswalk `map` entries so those formes get sprites and leave `exceptions/sprite-gaps.json`. The four Ogerpon Tera formes have no row and stay gaps. Do not reopen decisions. If an entry would break an ID rule, return STOPPED.

Done: the 45 formes get sprites or a cited reason to stay gaps, the gap list shrinks to match, and tests and `tsc` stay green.

## Answer

The 45 formes now get sprites from their own PokeAPI form rows. The 4 Ogerpon Tera formes stay gaps because PokeAPI has no row for them.

- Crosswalk `map` entries couldn't fix this. Each of the 45 formes already matches a non-default `pokemon-form` row by exact name and has no `pokemon` row. The master reopened spec 9.2 for this ticket, and the ticket took option (a).
- Spec 9.2: a forme with no `pokemon` row reads sprites from the non-default form row it matches by exact name. Default rows and rows matched through a crosswalk entry never qualify. `sourceIds` and the schema don't change, and a `pokemon` row added upstream later wins.
- Check 11 (spec 9.5) fails the build when a forme's form-row path equals its parent `pokemon` row's path for the same (set, variant).
- The species step outputs `formeSpriteRows`, and the sprite step reads it. The gap list goes from 63 entries to 18 (4 Ogerpon Tera formes and 14 items).
- PokeAPI drift fix in its own commits: the new `special-order` ability row gets a crosswalk `drop`, like `aura-guard`.
- Verification: the offline build, `tsc`, 557 tests and `docs:check` pass. Grilling log: [assets/046-sprite-form-row-matching-grilling.md](../assets/046-sprite-form-row-matching-grilling.md). Report: [assets/046-sprite-form-row-matching-report.md](../assets/046-sprite-form-row-matching-report.md).

Timing: wall 24m, active 11m, user 0s, wait 12m, blocked 0s | setup 1m, grill 31s, implement 19m, audit 1m (1 round) | tools 94 (5 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 140k | cost $1.38 sonnet-5-5 + $3.38 opus-5-5 + $0.02 haiku-5-5
