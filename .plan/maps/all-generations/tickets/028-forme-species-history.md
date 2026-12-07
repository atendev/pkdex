---
type: task
blocked_by: [013-assemble-the-spec, 026-history-core, 020-view-missing-fields, 039-mark-todays-holes]
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Build forme and species history

## Question

Ship overlays for forme `types`, `baseStats`, `abilities`, `evYield` and the new `hiddenAbilityUnreleased`, and species `eggGroups`, with leak stripping, effort yield resolution, the Gen 1 Special check, `did-not-exist` markers (`abilities.H` included), side-game `no-source` markers (abilities in Legends: Arceus and Z-A, and Meditite and Medicham Attack at `baseStats.atk`, with Mega Medicham as the sources show) and their history facts. Read [spec.md](../spec.md) section 2.1, 3.1, 4 and 5.

`hiddenAbilityUnreleased` follows [Mark the unreleased hidden abilities @pkmn leaves out](./044-unreleased-hidden-abilities.md): read the `unreleasedHidden` flag per group from the resolved `@pkmn` entry, fail the build on any flag value other than `true`, `false` or absent (such as `'Past'`), and check that the marked set equals the flag set per group. The same check covers `did-not-exist`, `none-in-this-game` and the never-`false` rule.
