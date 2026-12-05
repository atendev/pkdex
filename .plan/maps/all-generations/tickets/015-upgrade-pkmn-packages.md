---
type: task
blocked_by: [013-assemble-the-spec]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Upgrade @pkmn to 0.10.15 and add @pkmn/mods and @pkmn/sim

## Question

Pin every `@pkmn` package to exactly 0.10.15 and add `@pkmn/mods` and `@pkmn/sim` as devDependencies, as [Decide source authority for historical values](./004-source-authority-and-conflicts.md) settled. The move is untested and takes `@pkmn/types` from 4 to 5. It lands before any history work, with a reviewed diff of the output and a recorded reason for every changed value.
