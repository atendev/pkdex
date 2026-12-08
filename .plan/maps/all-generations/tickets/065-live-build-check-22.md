---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1796607065
assets: [../assets/033-view-indexes-report.md, ../assets/065-live-build-check-22-report.md]
---

# Make the full data build pass check 22

## Question

The full data build stops on two `presence:22-no-learnset-row` errors: `pichu-spiky-eared` in `diamond-pearl`, and the three Deoxys formes in `emerald`. Commit `8103b87` fails the same way on the same cached data. It is not confirmed on fresh data, because PokeAPI returned 429, and CI runs only the fixture build. Fix the cause or excuse the rows with a cited reason, and confirm with a full build. Found by [Build the per group indexes](./033-view-indexes.md).

## Answer

The four rows are excused as `unknown` in `exceptions/presence-unknown.json`, each with a cited reason, and one gap row records them. The full offline build now passes on data fetched 2026-12-07 UTC.

**Cause.** Diamond-Pearl and Emerald have no `@pkmn` sub-mod, so they take the generation value, which lists these formes. PokeAPI introduces spiky-eared Pichu in HeartGold/SoulSilver and has Emerald learnset rows only for Speed Forme Deoxys.

**Excluded.** `present` (unsupported), learnset borrowing (would claim presence), a new `absent` exception state, a new PokeAPI query, and refreshing `manifests/`.

Details: [decision report](../assets/065-live-build-check-22-report.md).

Timing: wall 12m, active 11m, user 0s, wait 45s, blocked 0s | implement 9m, audit 2m (1 round) | tools 57 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 139k | cost $1.66 sonnet-5-5 + $0.00 haiku-5-5
