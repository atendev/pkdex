# Decision report: Refresh the stale schema fingerprint

## Result

`bun run release fingerprint` rewrote `manifests/schema-fingerprint.json`. No hand edits. `--check` now passes, and `bun test tests/release` gives 97 pass, 1 skip, 0 fail.

## What changed since it was last written

Commit 9d903dc last wrote the file. None of the three commits below is an ancestor of it, so their record changes were never in the stored copy.

| Change | Commit | Fingerprint difference |
| --- | --- | --- |
| Shadow Pokémon rosters for Colosseum and XD | 9f46db9 and follow-ups | `Forme.shadowPokemon`, record `ShadowPokemon` |
| Z-A move duration, frame and range fields | de6aa6a and follow-ups | `duration`, `executionFrames`, `range`, `windUpFrames` on `Move` and `MoveVariant`, record `MoveRange` |
| Shadow Rush's Colosseum history | 2a1749f | `ShadowMove.history` from `never` to `History` |

`diffFingerprint` on the old and new files reports 11 additive changes and 1 breaking one, `ShadowMove.history`. That label comes from the detector, which calls a type change "retyped" when it cannot read it as a widened or narrowed union. For a reader, an optional field that could not be present can now be present. `schemaVersion` stays 2.

## Decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| How to refresh | run the command; hand edit | Run the command | main thread |
| Add a changelog line for the breaking label | yes; no | No. Version 2 already has a Breaking (schema) section, and release compares against the last tag, not this file | main thread |
| Rebuild the build manifest first | yes; no | No. CI derives the fingerprint from the committed manifest, and the ticket asks only for the fingerprint | main thread |

## Audit

APPROVE in round 1, two seats (GPT skipped: 17 Copilot credits left). Claude 8, Gemini 10.

Declined, 1 minor: the Claude seat noted that the "breaking" label was repeated without a reason. The reason is now in this report. The diff did not change.

## Gates skipped

The commit question, as the parent session directed. No CI run.
