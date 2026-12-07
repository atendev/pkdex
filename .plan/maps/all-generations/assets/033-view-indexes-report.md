# Build the per group indexes: decision report

Branch `t3/build-per-group-indexes-auto-mode-2`. Commit gate: the master's brief says commit every time.

## What was built

- `scripts/build/indexes.ts`: `buildVersionGroupIndexes` and `buildItemHolders`.
- `scripts/schema/indexes.ts`: both file schemas.
- `scripts/checks/indexes.ts`: `index:version-group` and `index:item-holders`.
- `scripts/pipeline/layout.ts`, `report.ts`, `build.ts`: the files are written, checked and sized in the build report.

## Decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| Which fields can a group row hold? | all index fields; index fields tagged `@history` | Tagged ones: forme `types`, `abilities`; move `type`, `category`, `power`, `accuracy`, `pp`, `flags`; ability `flags`. A test ties the list to the record types. | implementer |
| Which groups get a file? | groups with differences; every group | Every group. A group with no difference gets `{}`. | implementer |
| What does a marked hidden slot do to the flat `abilities` list? | leave the slot out; mark the whole field; add an `H` place to the row | Leave it out. Under a present `abilities` field the marker is only ever `did-not-exist`, because `tables/mechanics.json` has no group with abilities present and hidden abilities `not-in-sources`. A whole-field marker would stop slot 0 from matching. | implementer, after round 1 (claude and gpt had marked it blocking) |
| What if a later source gives another marker code there? | drop it silently; fail the build | Fail in `index:version-group`. | implementer |
| What if a group file reads `null` or a scalar? | crash; report it | Report the schema failure and go on to the next group. | implementer, from claude and gemini |

## Sizes, from a live build

| File | Bytes |
| --- | --- |
| 32 group indexes together | 747,847 |
| Largest group (`legends-za`, `mega-dimension`) | 124,783 each |
| `indexes/item-holders.json` | 137,951 |

The spec estimated at most 228 KB per group and measured 138 KB for item holders.

The live build does not pass on its own. It stops on two `presence:22-no-learnset-row` errors: `pichu-spiky-eared` in `diamond-pearl`, and the three Deoxys formes in `emerald`. The base commit `8103b87` fails the same way on the same cached data. The sizes come from one run with that gate switched off by hand and then restored. The cache came from an older worktree, and a fresh fetch hit PokeAPI's rate limit, so whether fresh data still has the errors is not known. CI runs only the fixture build.

## Checks

`bun test tests --timeout 30000`: 1042 pass, 11 skip, 0 fail. At the default 5s, `tests/history/ciFixture.test.ts` "broken copy" times out on this machine, on the base commit too. tsc is clean and the schema fingerprint is current.

## Audit

Round 1: claude 7 DISAPPROVE, gpt 7 DISAPPROVE, gemini 8 APPROVE. Round 2: claude 8, gpt 9, gemini 9, all APPROVE.

Declined, all minor and raised by the claude seat only:

1. The snapshot index has no hidden-slot marker check. The snapshot record schema takes only an ID at `abilities.H` (`scripts/schema/species.ts`), so a marker there fails earlier.
2. The guard also rejects `none-in-this-game` at `abilities.H`. Spec 12.2 rule 5 allows only `did-not-exist` there, so failing is intended.
3. The live build needed a gate switched off. That is stated above.
