---
type: task
blocked_by: [013-assemble-the-spec]
claimed_by: wfm-all-generations-master-1796511338
assets: [015-changes.md, 015-output-diff.py, 015-upstream-check.mjs, 015-upgrade-pkmn-packages-report.md]
---

# Upgrade @pkmn to 0.10.15 and add @pkmn/mods and @pkmn/sim

## Question

Pin every `@pkmn` package to exactly 0.10.15 and add `@pkmn/mods` and `@pkmn/sim` as devDependencies, as [Decide source authority for historical values](./004-source-authority-and-conflicts.md) settled. The move is untested and takes `@pkmn/types` from 4 to 5. It lands before any history work, with a reviewed diff of the output and a recorded reason for every changed value.

## Answer

`@pkmn/data`, `dex`, `mods` and `sim` are devDependencies at exactly 0.10.15, and `overrides` holds `dex-types` there. `sets` 6.0.0, `streams` 1.1.0 and `types` 5.0.0 follow their own version lines and are locked by `bun.lock`.

The output diff is one new ability (Aura Guard), five mega forme changes, three new `changesFrom` values, four Legends: Arceus items now shipping `past` with text, and 351 effect text values, all upstream. Nothing was removed. [The change record](../assets/015-changes.md) gives a reason for each.

The move needed these edits: `placeholderFor` replaces `realMove` (or 16 Hidden Power copies ship), `Gmax` and `Legends` map to `past` in one shared availability function, three `revertsTo` rows and the Aura Guard crosswalk drop row are gone, and three golden records are updated.

Excluded: 0.11.0, per [Decide source authority for historical values](./004-source-authority-and-conflicts.md). No history work and no use of the mods or sim yet. CI was not run. Details are in [the decision report](../assets/015-upgrade-pkmn-packages-report.md).

Timing: wall 38m, active 28m, user 7m, wait 1m, blocked 0s | setup 2m, implement 21m, audit 9m (2 rounds), fix 3m | tools 151 (5 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 156k | cost $4.89 sonnet-5-5 + $0.02 haiku-5-5
