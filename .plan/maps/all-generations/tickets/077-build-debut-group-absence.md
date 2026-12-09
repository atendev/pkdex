---
type: task
blocked_by: [074-forme-introduction-group-absence]
claimed_by: wfm-all-generations-master-1796781429
assets: [../assets/074-forme-introduction-group-absence-report.md, ../assets/074-debut-group-probe.md]
---

# Build debut-group forme absence

## Question

Build what [Derive forme absence from PokeAPI's form introduction group](./074-forme-introduction-group-absence.md) decided, to spec section 6 "Debut-group absence" and checks 23, 105 and 106.

## Done when

- [x] The `pokemonForms` query selects the form's version group, so each form has a debut group. The report states how the cache was refreshed for the changed query, or why a full build could not run.
- [x] A release-order constant sits beside `REFERENCE_GROUPS` in `scripts/history/groups.ts`, one entry per version group by first release in any region, with the month in a comment, from the probe's "Release months" (`yellow` before `red-blue`, `champions` 2026-04), with the probe's source links in the constant's doc comment. The build fails when it does not name every version group exactly once (check 105).
- [x] In a group that takes generation presence for formes (no forme source of its own, not a DLC group), a forme whose source verdict is present or unobtainable reads `absent` when its debut group is in the same generation and follows the group in release order. A DLC debut counts as its base game's group. A forme's debut group is the earliest, in release order, among the `pokemon-form` rows that `resolveFormRow` resolves to it, to one of its appearances, or to a split that names it. No such row, or no debut value, derives nothing. A group with a derived-absent cell has `presence.formes` at `version-group` granularity (check 10).
- [x] Precedence is exception, then the rule, then the source verdict. The rule runs before check 22, so the eight Diamond-Pearl formes need no entry for it. An `absent` exception is stale when the rule already makes its cell absent. A derived-absent forme that a PokeAPI learnset row in that group names directly fails the build unless a cited `present` entry covers it (check 106).
- [x] The build report gives one `presence:debut-group-absent` line per group with the count and the forme ids.
- [x] The eight Diamond-Pearl entries in `exceptions/presence-unknown.json` are deleted. The three Emerald Deoxys entries stay. Check 23 and its golden case expect the eight formes absent in Diamond-Pearl with no entry.
- [x] Tests cover: a later same-generation debut makes a cell absent; an earlier or same-group debut does not; a debut in another generation does not; a DLC debut leaves the base game present; a sub-mod group keeps its verdict; Emerald keeps FireRed-LeafGreen debuts present by release order; a stale `absent` entry; the learnset-row gate; the release-order cover check; a default form row with a suffixed name (`enamorus-incarnate`) gives its forme a debut; a later-debuting appearance leaves its forme present; Diamond-Pearl keeps `presence.formes` at `version-group` granularity with no entries.
- [x] Type check, tests, fingerprint check, docs check and the fixture build pass. `CONTRIBUTING.md` names the rule next to the presence exception states.

## Answer

Built as [Derive forme absence from PokeAPI's form introduction group](./074-forme-introduction-group-absence.md) decided. `pokemonForms` now selects each form's version group, `RELEASE_ORDER` in `scripts/history/groups.ts` orders the groups (check 105), and `scripts/presence/debut.ts` derives a forme `absent` in a group with no forme source of its own when it debuts later in the same generation. The only cells it changes are the eight Diamond-Pearl formes, whose entries are deleted. The Emerald Deoxys entries stay.

Two readings: only a `present` entry excuses check 106, not `unknown`; a form row with no debut value is skipped and the forme's other rows still count.

Cache: the main checkout's `.cache/sources` was copied, and a default `bun run build` fetched only the new `pokemonForms` page. Manifests were restored. Details in the [decision report](../assets/077-build-debut-group-absence-report.md).

Timing: wall 13m, active 9m, user 0s, wait 2m, blocked 0s | implement 6m, audit 5m (2 rounds), handoff 33s | tools 80 (2 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 144k | cost $2.70 sonnet-5-5 + $0.01 haiku-5-5
