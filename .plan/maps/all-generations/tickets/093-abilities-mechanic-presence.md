---
type: task
blocked_by: [091-narrow-roster-ability-presence]
claimed_by: wfm-all-generations-master-1796798514
assets: [../assets/091-narrow-roster-ability-presence-report.md]
---

# Read ability presence through the abilities mechanic

## Question

Build what [Decide ability presence where the forme roster is narrower than the ability table](./091-narrow-roster-ability-presence.md) decided for the `abilities` mechanic. Its Answer lists the build under "Read ability presence through the abilities mechanic": the general rule in the presence build, Let's Go reading every ability `absent` with its coverage source `@pkmn/mods` and a reason citing `mechanics:lets-go-no-ability`, `hasOwnPresenceSource`, Legends: Arceus, Z-A and Mega Dimension set to `not-in-sources`, spec check 43 built for abilities, the second check on `not-in-sources` groups, the golden updates and the new gap row. It does not touch BDSP.

## Handoff

Branch `t3/093-abilities-mechanic-presence`, SHA in the wip commit (see `git log -1`). Council audit rounds run so far: 0. Tag `wfm-all-generations-093-1796798514`.

Done (all checks green on the work tree: `bun test --timeout 30000 tests` 1185 pass, typecheck, `release fingerprint --check`, `docs:check` after `tsc -p tsconfig.build.json`):
- `scripts/presence/sources.ts`: `hasOwnPresenceSource(group, kind, za, abilities?)` returns true for abilities when the mechanic is `absent` with source `@pkmn/mods`; exports `AbilitiesMechanic`.
- `scripts/checks/mechanics.ts`: `abilitiesMechanics(table)`. `scripts/pipeline/steps.ts`: presence and granularity steps read `mechanicsTable` and pass `abilitiesMechanic`.
- `scripts/presence/build.ts`: new input `abilitiesMechanic`; verdict reads `absent` for every ability where the mechanic is `absent` (exceptions still first); passes it to checks.
- `scripts/checks/presence.ts`: check 43 for abilities (`presence:43-absent-mechanic`) and the second check (`presence:43-unsourced-mechanic`).
- `scripts/history/versionGroupGranularity.ts`: passes `input.abilitiesMechanic[base]`.
- `tables/presence-coverage.json`: Let's Go abilities `sourced`/`@pkmn/mods` citing `mechanics:lets-go-no-ability`; Legends: Arceus, Z-A, Mega Dimension abilities `not-in-sources`.
- Tests and fixtures updated, `tests/golden/presence.json` updated, new gap row (after row 23) in `assets/gaps.md`.

Left, in order:
1. Optional: check that docs/CONTEXT.md need no sentence change (the ticket says BDSP ticket changes "only champions abilities do so").
2. Run the council audit (council-audit skill, 3 seats) on the diff against `origin`'s master branch `wayfinder/all-generations-master`; fix problems, up to 5 rounds.
3. Write the decision report to `.plan/maps/all-generations/assets/093-abilities-mechanic-presence-report.md` (skip unslop).
4. Run the Timing close, record the resolution in the ticket (delete this Handoff section), commit with `[skip ci]`, push without force, open a PR against `wayfinder/all-generations-master`, return DONE.

Surfaced tickets so far: none. Files to read first: the diff (`git diff wayfinder/all-generations-master --stat`), `scripts/presence/build.ts`, `scripts/checks/presence.ts`.
