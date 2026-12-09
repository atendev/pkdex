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

Branch `t3/debut-group-forme-absence-auto-mode`, code at `1047e91`. No council round yet (next is round 1). Context was 142k.

Done: `versiongroup { name }` in the `pokemonForms` query and raw type; `RELEASE_ORDER` in `scripts/history/groups.ts`; `scripts/presence/debut.ts`; rule, check 106 and report line in `scripts/presence/build.ts`; checks 105 and 23 in `scripts/checks/presence.ts`; step wiring and granularity; eight entries deleted; tests; `CONTRIBUTING.md`; one spec wording fix. Type check passes, `tests/presence` 73 pass.

Left, in order:
1. `bun test tests`: 1130 pass, 5 fail (curated renames x2, determinism, text redactions, one unnamed). Likely cause, unconfirmed: `tests/fixtures/pipeline/pokemonForms.json.gz` rows lack `versiongroup`, so check 23 fires.
2. Fetch the changed query: copy `/home/aten/Documents/Github/pkdex/.cache/sources` (data of 2026-12-02, read only) to `.cache/sources` here, run `bun run build` (default mode fetches missing entries only; `--refresh` if stale data fails). Report how the cache was refreshed.
3. Add `versiongroup` to the fixture rows from the new cache. Patch that one file; running `trim-fixtures` would churn every fixture. Check `tests/fixtures/sources` for the same shape.
4. Rerun tests, then fingerprint check, `bun run docs:check`, `bun run build:fixtures`.
5. Confirm the build report's `presence:debut-group-absent` line lists the eight Diamond-Pearl formes.
6. Council audit, decision report, `## Answer`, timing close.

For the report: check 106 is excused only by a `present` entry, not `unknown` (literal spec reading). A form row with no debut value is skipped, and other rows still count.
