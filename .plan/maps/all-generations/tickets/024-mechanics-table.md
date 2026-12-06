---
type: task
blocked_by: [013-assemble-the-spec, 023-version-group-sources, 042-compare-category-and-target, 037-gap-row-check]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build the mechanics table

## Question

Add `tables/mechanics.json` with nine keys for all 32 groups, `scripts/checks/mechanics.ts` with a check behind every cited row, `mechanics` on `version-groups.json`, the version-group docs for it, and any new gap rows. No check matches those rows to `gaps.md` ([Settle the gap row check](./037-gap-row-check.md)). Read [spec.md](../spec.md) section 5, and Appendix A section C.

## Handoff

Branch `t3/mechanics-table-auto-mode`, wip commit "wip: mechanics table and checks".

Done:
- `tables/mechanics.json` (32 groups x 9 keys, cells `{state, source?, check?, reason, added}`).
- `scripts/checks/mechanics.ts` (`checkMechanics`, one proof per cited check id; report findings list citations).
- Steps `mechanics-table` and `mechanics`; `mechanics` on version groups (schema, `src/records.ts`, build).
- `effort` added to statPast selection and fixture (live PokeAPI: 27 nonzero rows, gens 3,5,6,7,8); `pastEfforts` in `pokeapiRows.ts`.
- `generate` ok, `build:fixtures --force` exits 0 (all proofs hold on fixtures).

Left, in order:
1. Tests: expected non-default rows (spec checks 45-49, 52, 53); `checkMechanics` failures (missing row, unknown or wrong check, broken claim); fix callers of `buildVersionGroups`.
2. `tsc` (src and tests), `bun test tests`, `api-report`, `docs:schema`, `docs:regions`, `docs:check`, `manifests/schema-fingerprint.json`, CHANGELOG.
3. `docs/limitations.md`: spec check 57 game-only mechanics and Champions stat formula. Gap rows already exist in `assets/gaps.md`; confirm none new.
4. Real build to a scratchpad out dir to prove checks on full data (see `scripts/build-fixtures.ts` for args).
5. Council audit (round 1 next), report `assets/024-mechanics-table-report.md`, timing close, `## Answer`.

Warning: `data/` here is fixture output, and `bun run generate` reads it. Run `generate` only against a real build, else `src/generated/encounters.ts` shrinks (restored from master after the wip commit).

Notes: leak stripping (check 50) and checks 38, 42, 43, 54-56 need history or presence (later tickets). Grep for text, do not read whole spec.

Read first: this section, `scripts/checks/mechanics.ts`, spec.md section 5.

Audit rounds so far: 0.
