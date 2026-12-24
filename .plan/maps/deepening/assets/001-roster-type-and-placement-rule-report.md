# Decision report: one presence-roster type and one placement rule

Ticket 001, map deepening. Audit: APPROVE, round 2, single mode (haiku), claude 8, gemini skipped (weekly quota used up), gpt skipped (17 Copilot credits). All decisions below were made by the implementer unless noted.

| Question | Options | Choice and reason |
| --- | --- | --- |
| Where is the roster shape declared? | In the gate file; in `src/` and re-exported by the gate | `src/evolutionStatus.ts` (`Roster`, `GroupRoster`). The published library cannot import from `scripts/`. `entityGate.ts` re-exports them and adds `Rosters`. Neither is exported from the package entry; `api/pkdex.d.ts` changes because the report includes internal modules. |
| Which readers move to it? | Only the five the ticket names; every build reader | Every build reader, including the casts in `steps.ts` that used `as never` or their own inline shapes. |
| Writer-side type and schema | Merge them; leave them | Left. `scripts/presence/rosters.ts` builds mutable arrays and `scripts/schema/world.ts` validates the file. |
| `types` kind in the old gate type | Keep; drop | Dropped. Rosters never hold it. |
| Placement rule | Keep manual fill's form-blind check; one rule | `hasSpeciesPlace` in the gate file. Manual fill now passes real forme rows, so a forme introduced later no longer places its species there. `tables/manual-fill.json` is empty. |
| Item writer's three-state move check | Fold into the gate; leave | Left, as the ticket says. |

## Audit

- Round 1 (claude): DISAPPROVE 7. Blocking: no before/after build comparison. Fixed by the comparison below. Added a manual fill test. Rebutted: `formes[f]!` (an unknown forme is a broken invariant) and the `Rosters` casts (stricter than `as never`).
- Round 2 (claude): APPROVE 8.
- Declined minor: the comparison builds had the validation abort turned off. The gate still ran and reported the same findings on both.

## Checks

- Full data build, base commit against this change, one shared source cache: 13287 files each, byte-identical, and the same build manifest and findings. Both builds reported the same validation errors from the local cache state, so the abort was turned off in both throwaway copies.
- `tsc -p tsconfig.json` clean. `bun test tests` passes. `docs:check` ok after a `tsc -p tsconfig.build.json`. `release fingerprint --check` current.
- CI skipped (billing-blocked, and the master runs it on the merged batch).

## Skipped gates

No requirements or implementation-notes confirmation. No commit question (child of wayfinder-master).
