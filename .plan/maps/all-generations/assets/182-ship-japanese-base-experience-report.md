# Decision report: Ship the Red and Blue base experience in the Japanese groups

Decided by the implementer in auto mode unless noted. Audit verdict: APPROVE, round 1 (claude 8, gemini 10, gpt skipped: Copilot credits low).

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| How to borrow base experience | A second group map, or the catch rate map renamed | Renamed `CATCH_RATE_GROUP` to `BORROWED_TABLE_GROUP`, as ticket 172 asked | ticket 172, implementer |
| Where the value is read | Widen the forme table lookup, or read `baseExperience` alone | Read `baseExperience` alone from the `red-blue` row, so no other field crosses over | implementer |
| How the sweep picks the 151 default formes | Hand list, or `tables/pkhex-formes.json` form 0 up to national 151 | The table, checked against the PKHeX fixture the build uses | implementer |
| Changelog | None, or a data line | Added a line beside the catch rate one | implementer |

## Checks run

- Before and after `bun run build:fixtures`: `manifest.json` and 148 species files differ, with exactly 148 new `baseExperience` values in each Japanese group. `version-groups.json` is unchanged.
- `bun test tests`: 1715 pass, 12 skip, 0 fail. `typecheck` had one error in the new test, fixed before the audit. `docs:check` passes once `dist/` is built.

## Gemini seat

The first gemini run failed with "Individual quota reached". The one allowed retry completed.

## Declined

- claude, minor: the 151 sweep against 148 new values is unexplained. Ticket 172 records that Bulbasaur, Charmeleon and Metapod already equal the Red and Blue value, so they get no overlay.

## Skipped gates

The requirements and implementation-notes confirmations were skipped. No grilling or research ran.
