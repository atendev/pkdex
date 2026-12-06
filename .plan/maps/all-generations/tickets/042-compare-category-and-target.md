---
type: task
blocked_by: [023-version-group-sources]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/042-compare-category-and-target-report.md]
---

# Compare move category and target by version group

## Question

Finish the comparison step of [Build the version group source layer](./023-version-group-sources.md): add `movedamageclass` and `movetarget` to `MOVE_VALUES_SELECTION`, compare move category and target (with a cited PokeAPI to `@pkmn` target map), refetch and retrim the fixtures without keeping the `meta` and `spriteTree` rewrites, and verify the Bide and Curse citations in `tables/simulator-devices.json`. Read [spec.md](../spec.md) section 2.2 and 12.2.

## Answer

`MOVE_VALUES_SELECTION` selects `movedamageclass` and `movetarget`, and the build compares move category and target at scarlet-violet only, because PokeAPI keeps no history of either. Category before Gen 4 stays `@pkmn`'s type-derived value. Nothing new ships.

PokeAPI targets are read through `tables/pokeapi-move-targets.json`, where each row cites its agreement count. A row's `covers` reads as the held `@pkmn` value only where PokeAPI has no target of its own (`any`, `allyTeam`). An unmapped target or an unreached value fails the build. Category has no conflicts. Nine target conflicts are excused, all won by `@pkmn`, with no check source behind them.

The fixtures were refetched and only `moveValues.json.gz` changed in content. The Bide and Curse citations in `tables/simulator-devices.json` match the sources, so the table is unchanged.

Excluded: comparing either field at older groups (no source), and the strict-majority check on the target table, which belongs to [Build Shadow moves and the Shadow type](./030-shadow-records.md). That ticket finds the table and its reader already built.

Audit: APPROVE in round 2 of 5. See the [decision report](../assets/042-compare-category-and-target-report.md).

Timing: wall 16m, active 14m, user 0s, wait 1m, blocked 0s | implement 4m, audit 4m (2 rounds), fix 4m, handoff 1m | tools 105 (4 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 164k | cost $3.22 sonnet-5-5 + $0.02 haiku-5-5
