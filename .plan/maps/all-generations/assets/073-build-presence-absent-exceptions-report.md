# Decision report: Let presence exceptions say absent

Council: APPROVE in round 1. claude 8, gemini 10, gpt 9. Auto mode, wayfinder-master child, two threads (one handoff).

The what was decided in ticket 068. The choices below were made while building. All are the implementer's unless named.

| Question | Options | Choice |
|---|---|---|
| Does an `absent` entry give the group version-group granularity for presence? | count `present` only; count `present` and `absent` | Count both (`citedOverrides`). Each is the group's own cited source. |
| Which learnset rows contradict an `absent` entry? | the group's rows; also rows of DLC groups that copy its roster | Both, because the entry covers those DLC rosters. |
| How does staleness compare a cell? | raw verdict; what the roster would read | What it reads: `unobtainable` counts as present, `unlisted` as absent. |
| Which overrides excuse check 22, the Platinum-debut check and the shape check? | per state; any of the three | Any state (`overridden`). The cell already says what it reads. |
| Where do the `@pkmn` reasons point? | handoff's `mods/gen7letsgo/moves.ts`; the source path in the package's source map | `@pkmn mods/src/gen7letsgo/moves.ts` and `@pkmn dex/data/moves.json`. |
| Check 23 golden test shape | one build with both groups; one build per group | Per group, because the test fixture lists every forme in every group. Check 21 is filtered out there, since a one-group build has no Scarlet-Violet roster. |
| `added` date of flipped entries | keep; new date | 2026-12-08, as the keys are new. Struggle and Nihil Light keep their dates. |
| Cache for the full offline build | handoff's `t3-f043f05b` cache; the larger `t3-65c350f5` cache | `t3-65c350f5` (665810 learnset rows, against a count of 16324 in the other), plus the files only `t3-f043f05b` has (item prices, shadow moves, past stats, types). A scratchpad copy, nothing refetched. |

## Verification

- Typecheck clean. 1122 of 1123 tests passed on the full run. The one failure was the golden test above, and `tests/presence` passed 58 of 58 after the fix.
- Release fingerprint `--check`, docs:check and the fixture build pass.
- `build --offline` exit 0, 12001 files. `diamond-pearl` reads the eight formes absent and all four Deoxys present. `emerald` reads `deoxys` and `deoxys-speed` present, Attack and Defense absent.
- No cached learnset row names a real `absent` entry. The Nihil Light `legends-za` form-change row of `zygarde-mega` is there.
- The pret line citations were copied from 068 and match its research file. They were not re-read at the pinned sha here.

## Declined

- claude, minor: the pret line citations for `deoxys` in Emerald were not checked at the pinned sha in the audit. Declined: 068 researched and audited them, and `assets/068-deoxys-emerald-research.md` gives the same lines.

## Gates

Commit gate and CI skipped on the master's instruction. The master merges and runs CI. Requirement confirmations skipped by the runner's confirmation override.
