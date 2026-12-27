# Decision report: Write version group granularity to version-groups.json

## What shipped

`version-groups.json` gains `granularity`: the `kind.field` and `presence.kind` keys that a source of the group's own has a row or override for, all with the value `version-group`. A new `version-group-granularity` step builds it after the history step. `versionGroups` now comes out of that step, and earlier steps read `versionGroupSnapshots`.

## Decisions

| # | Question | Options | Choice | Who |
| --- | --- | --- | --- | --- |
| 1 | What counts as a group's own source for a history field? | resolver record only; resolver plus the mods and price rows | Resolver record, mod rows for text, flags and move effect fields, and PokeAPI sell price rows. This follows spec row 10 | main thread |
| 2 | Do mod `desc` and `shortDesc` overrides count, when spec section 3 says effect text has `generation` granularity? | never list effect text; list it where the group's mod overrides it | List it where the mod overrides it. The overlay ships that text for the group | main thread |
| 3 | Do `presence-unknown` exceptions count? | all; only `present`; none | Only `present`. An `unknown` row supplies no value | main thread |
| 4 | Shadow groups' `presence.moves` | count; skip | Count | main thread |
| 5 | PokeAPI item game indexes, and DLC copies of a base with no mod | count; skip | Skip. Neither is specific to the group | main thread |
| 6 | Manual fill with a group key | leave granularity alone; add the field | An applied group-keyed fill adds `kind.field` to that group. A top-level fill adds nothing | main thread |
| 7 | `Dex.mod` merged parent values into the mods' `inherit` rows in place | record granularity from a copy taken at load; stop the mutation | Pass row copies to `Dex.mod`. The history resolver read the same rows, so a copy only for granularity would have left it wrong | main thread |
| 8 | The history fixture test over its 5 s limit | speed it up; raise the limit | 60 s limit. On the base commit it took 8.1 s under load, so this ticket did not cause it | main thread |

## Effect of decision 7

In the CI fixture build, only `version-groups.json` and `moves/swift.json` changed. Many false `version-group` entries dropped from `red-green-japan`, `ruby-sapphire`, `firered-leafgreen`, `black-white`, `x-y`, `sun-moon`, BDSP and `champions`. `red-green-japan` Swift now reads `category: physical`, as Gen 1 splits by type. Before, it read the top-level `special`.

## Checks

- `bun test tests`: 1029 passed, 11 skipped, 0 failed.
- `tsc` clean. Schema fingerprint regenerated and current.
- An unmodified real build fails on two `presence:22-no-learnset-row` errors (`emerald` Deoxys formes, `diamond-pearl` `pichu-spiky-eared`). They predate this ticket and have their own ticket.

## Real build

Run offline from cached sources, with four scratch `unknown` rows in `exceptions/presence-unknown.json` for the formes above. The rows were removed afterwards and are not committed. The base commit 8103b87 was built the same way for comparison.

- The build passes and writes `granularity` on all 32 groups. 28 have at least one key. `the-isle-of-armor`, `the-crown-tundra`, `the-teal-mask` and `the-indigo-disk` are empty.
- Every key is an overlay history field or a `presence.<kind>` key, and every value is `version-group`. `legends-arceus` has no `move.pp`.
- `--only version-group-granularity`, which needs no scratch rows, gives the same `granularity`.
- Against the base build, only `version-groups.json` (the new field), `moves/swift.json` (one overlay gains `category: physical`) and `manifest.json` differ.

## Surfaced

- The real build fails check 22 for `emerald` and `diamond-pearl` formes.
- The `ruby-sapphire`, `firered-leafgreen` and `black-white` mods have `Items` `isNonstandard` rows that the presence builder never reads. Only `champions` and BDSP items use the mod. Not verified against a source.

## Audit

APPROVE in round 2: claude 8, gemini 8, gpt 9.

Round 1: gpt approved at 9, gemini had not replied when the thread handed off, and claude disapproved at 7. Its one blocking problem was that the real build had never produced `granularity`. The "Real build" section above answers it. Its two minor problems (the Swift change in the commit message, the 60 s timeout) were rebutted with commit 43c1505 and decision 8, and claude dropped all three in round 2.

Four minor problems from round 2 were declined by the main thread:

| Seat | Problem | Reason |
| --- | --- | --- |
| claude | It checked the keys but not the JSON values or the build output | The values and the base diff were checked with `jq` and `diff -rq` on the real build output |
| claude | `lets-go` lists `move.effect` and `move.shortEffect`, and it did not confirm a mod override | The `lets-go` mod has `desc` and `shortDesc` rows for `metronome` and `teleport` |
| gemini | `hasOwnPresenceSource` does not limit the formes and moves branches to the groups `createVerdict` reads a mod for | Every group in `PKMN_MODS` is one `createVerdict` reads a mod for, so no group can be listed wrongly today |
| gemini | A `present` exception keyed to a DLC group would be missed | The presence step rejects such a key (`scripts/presence/build.ts:95`) |

Also run for this audit: `bun run docs:check` passes.
