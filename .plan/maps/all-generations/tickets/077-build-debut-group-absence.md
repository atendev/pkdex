---
type: task
blocked_by: [074-forme-introduction-group-absence]
claimed_by:
assets: [../assets/074-forme-introduction-group-absence-report.md, ../assets/074-debut-group-probe.md]
---

# Build debut-group forme absence

## Question

Build what [Derive forme absence from PokeAPI's form introduction group](./074-forme-introduction-group-absence.md) decided, to spec section 6 "Debut-group absence" and checks 23, 105 and 106.

## Done when

- [ ] The `pokemonForms` query selects the form's version group, so each form has a debut group. The report states how the cache was refreshed for the changed query, or why a full build could not run.
- [ ] A release-order constant sits beside `REFERENCE_GROUPS` in `scripts/history/groups.ts`, one entry per version group by first release in any region, with the month in a comment. The build fails when it does not name every version group exactly once (check 105).
- [ ] In a group that takes generation presence for formes (no forme source of its own, not a DLC group), a forme whose source verdict is present or unobtainable reads `absent` when its debut group is in the same generation and follows the group in release order. A DLC debut counts as its base game's group. A forme matches the `pokemonform` row named by `sourceIds.pokeapi`, else by its pkdex id. No match or no debut value derives nothing.
- [ ] Precedence is exception, then the rule, then the source verdict. An `absent` exception is stale when the rule already makes its cell absent. A derived-absent forme that a PokeAPI learnset row in that group names directly fails the build unless a cited `present` entry covers it (check 106).
- [ ] The build report gives one `presence:debut-group-absent` line per group with the count and the forme ids.
- [ ] The eight Diamond-Pearl entries in `exceptions/presence-unknown.json` are deleted. The three Emerald Deoxys entries stay. Check 23 and its golden case expect the eight formes absent in Diamond-Pearl with no entry.
- [ ] Tests cover: a later same-generation debut makes a cell absent; an earlier or same-group debut does not; a debut in another generation does not; a DLC debut leaves the base game present; a sub-mod group keeps its verdict; Emerald keeps FireRed-LeafGreen debuts present by release order; a stale `absent` entry; the learnset-row gate; the release-order cover check.
- [ ] Type check, tests, fingerprint check, docs check and the fixture build pass. `CONTRIBUTING.md` names the rule next to the presence exception states.
