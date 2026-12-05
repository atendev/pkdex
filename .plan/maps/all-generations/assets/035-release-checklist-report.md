# Prepare the release checklist: decision report

Audit: council `APPROVE`, round 1, auto (full). claude 8, gemini 9, gpt 10. Three minor problems declined, none blocking.

## Decisions

| # | Question | Options | Choice and reason | Made by |
|---|---|---|---|---|
| 1 | How do the 11 omitted games enter the encounter coverage table? | Curate a `none` row per game; derive the rows at build time | Curated `none` rows in `tables/encounter-coverage.json` (BDSP pair, Scarlet and Violet with their four DLC versions, `legends-za`, `mega-dimension`, `champions`), no extra notes. The generated tables say "zero rows in PokeAPI" | implementer |
| 2 | What stops the table from dropping a game again? | Nothing; a test only; a build error plus a test | A new `encounter-coverage` build error for a zero-row version that is not listed, and a test that the table lists every shipped game. This goes beyond rebuild spec 10.4. Effect: a new upstream game with no encounter rows now fails the build until someone lists it | implementer |
| 3 | The changelog says `renames.json` maps old IDs, but it is empty | Build the 0.1.x mapping; correct the text | Corrected `CHANGELOG.md` and `README.md`: the file ships empty and no 0.1.x ID is mapped. Building a curated renames file is new work, surfaced as a task | implementer |
| 4 | `release.yml` passes `--provenance` from a private repo | Keep it; drop it; add it only when public | Dropped the flag. npm trusted-publishing docs say provenance is generated without it for a public repo and package, and not for a private repo | implementer |
| 5 | The data zip attestation in the same job | Leave it; remove it; run it only when public | Runs only when `gh api` reports `visibility == public`. The `actions/attest-build-provenance` README says private repos need Enterprise Cloud. This departs from rebuild spec 16.5 while the repo is private. `docs/maintaining.md` and `scripts/wizard.sh` say so | implementer |
| 6 | How is the workflow change tested without running it? | No test; assert on the YAML | `tests/release/workflow.test.ts` asserts the two properties on the YAML text | implementer |
| 7 | Does the gap rule need new `gaps.md` rows? | Add rows; rely on the existing ones | No new row. The two Encounters rows already name BDSP, Legends: Arceus, Scarlet/Violet, Z-A, Mega Dimension and Champions. The DLC versions fall under Scarlet/Violet | main thread |

## Evidence

- `manifests/build-manifest.json` (PokeAPI fetched 2026-12-02): 41 of 53 games have encounter rows. The 12 without are `legends-arceus` and exactly the 11 added.
- `scripts/pipeline/layout.ts:91` writes `renames.json` as `{}`, and a fixture build produces `{}`.
- Typecheck, declaration build, `docs:check`, `release fingerprint --check` and `build:fixtures` pass.
- `bun test tests`: 583 pass, 10 skip, 1 fail. The fail is `tests/pipeline/build.test.ts` "a second run is byte-identical", which compares files in unsorted `readdir` order. The file is unchanged from base. The earlier thread saw 8 of 8 passes with a temporary `.sort()`, then reverted it.

## Declined minor problems (all claude seat, round 1)

- `gaps.md` not touched, and coverage of five games asserted rather than shown: declined, see decision 7.
- Attestation skip departs from the earlier spec, and the new steps are unverified at run time: declined, the departure is intended and documented, and running `release.yml` is forbidden while the release is on hold.
- The workflow tests only check YAML strings: declined, they guard against regression, which is all that can be checked without running the workflow.

## Not verified

- What `npm publish --provenance` would have done from the private repo.
- The new workflow steps at run time.
- Whether the `release` GitHub Environment works in this private, user-owned repo on its current plan.

## Gates

Picked up from a handoff at `ececff4`; no council round had been used. Under the master's brief, the commit gate asked no question, CI was skipped and `map.md` was left alone.

## Left for the user

The GitHub token needs the `workflow` scope to push a change to `release.yml` (`gh auth refresh -h github.com -s workflow`). The master's push of the merge needs it too.
