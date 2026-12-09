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

- [ ] The `pokemonForms` query selects the form's version group, so each form has a debut group. The report states how the cache was refreshed for the changed query, or why a full build could not run.
- [ ] A release-order constant sits beside `REFERENCE_GROUPS` in `scripts/history/groups.ts`, one entry per version group by first release in any region, with the month in a comment, from the probe's "Release months" (`yellow` before `red-blue`, `champions` 2026-04), with the probe's source links in the constant's doc comment. The build fails when it does not name every version group exactly once (check 105).
- [ ] In a group that takes generation presence for formes (no forme source of its own, not a DLC group), a forme whose source verdict is present or unobtainable reads `absent` when its debut group is in the same generation and follows the group in release order. A DLC debut counts as its base game's group. A forme's debut group is the earliest, in release order, among the `pokemon-form` rows that `resolveFormRow` resolves to it, to one of its appearances, or to a split that names it. No such row, or no debut value, derives nothing. A group with a derived-absent cell has `presence.formes` at `version-group` granularity (check 10).
- [ ] Precedence is exception, then the rule, then the source verdict. The rule runs before check 22, so the eight Diamond-Pearl formes need no entry for it. An `absent` exception is stale when the rule already makes its cell absent. A derived-absent forme that a PokeAPI learnset row in that group names directly fails the build unless a cited `present` entry covers it (check 106).
- [ ] The build report gives one `presence:debut-group-absent` line per group with the count and the forme ids.
- [ ] The eight Diamond-Pearl entries in `exceptions/presence-unknown.json` are deleted. The three Emerald Deoxys entries stay. Check 23 and its golden case expect the eight formes absent in Diamond-Pearl with no entry.
- [ ] Tests cover: a later same-generation debut makes a cell absent; an earlier or same-group debut does not; a debut in another generation does not; a DLC debut leaves the base game present; a sub-mod group keeps its verdict; Emerald keeps FireRed-LeafGreen debuts present by release order; a stale `absent` entry; the learnset-row gate; the release-order cover check; a default form row with a suffixed name (`enamorus-incarnate`) gives its forme a debut; a later-debuting appearance leaves its forme present; Diamond-Pearl keeps `presence.formes` at `version-group` granularity with no entries.
- [ ] Type check, tests, fingerprint check, docs check and the fixture build pass. `CONTRIBUTING.md` names the rule next to the presence exception states.

## Handoff

Branch `t3/debut-group-forme-absence-auto-mode-2`. Work is finished; code at `d458eee`. Last audit round: 1.

Done: all code, tests, fixture, full build and CI-equivalent checks. Round 1: claude APPROVE 8 (two minor, declined), gpt APPROVE 9 (none). Draft decision report in `../assets/077-build-debut-group-absence-report.md`.

Open: the gemini seat failed with `model_unavailable` (`gemini-4-argon-high` is not in Antigravity's catalog). The user decides: continue with two seats, or name a replacement Gemini model.

Left, in order:
1. Get that decision. With two seats the gate is already open, with no new round. With a replacement model, run that seat on `git diff e3143d6 d458eee` (round 2).
2. Update the report's status and audit table, add `## Answer`, run the timing close, delete this section, commit, push.

Read first: the report above.
