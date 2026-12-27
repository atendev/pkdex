# Settle move values in the resolver: decision report

Auto mode, task ticket, no grilling. Council: single mode (haiku `claude` seat; Gemini weekly quota used up, Copilot at 17 credits). APPROVE in round 3, score 8.

## Decisions (question, options, choice, who)

- **Where do move sources settle?** In `buildMoveHistory`, or in the resolver. Chose `scripts/history/settleMoves.ts`, called by `resolveHistory`; the writer compares with the snapshot and keeps redaction, styles, Z-A timings and variants. (implementer, from the ticket and ADR 0004/0005)
- **Arceus veto findings.** Keep `onArceusVeto`, or return them from the resolver. Chose an `arceusVetoes` bag key that `moves-history` turns into the same findings. Page disagreements are now resolver `comparisons` with the same key. (implementer)
- **Z-A type and power are read in one place.** (a) The resolver's mod layer in `compare.ts` or (b) `zaValue` in `settleMoves`. Chose (a): `settleMoves` keeps the layered value when its source is `za-textport`, above the unsourced marker. (implementer)
- **XD.** `compare.ts` reads XD's table only to record comparisons; `settleMoves` is the one writer of XD values. Left so. (implementer)
- **`history` bag value in checks and counts.** It now holds markers, which made the fixture build fail in `checkSnapshotMarkers` and added 6876 to the report's `no-source` count. It is an intermediate, so it is skipped in both (`INTERMEDIATE_OUTPUTS`, test added). Forme values held no markers, which is why they never tripped it. (implementer)
- **XD Shadow granularity.** The hand list of six fields is replaced by the settled fields among `SHADOW_MISSING_FIELDS` that hold a value; manifests are identical. (implementer)
- **`bun run compile` failing.** It needs a built `data/`; not caused by the change. With built data, `compile` and `docs:check` pass. (implementer)

## Checks on the final code

- Typecheck, `bun test tests` (1781 pass, 1 skip, 0 fail), compile, `docs:check`, `api-report`, fingerprint: pass.
- Before (`5306bf7`) and after `bun run build --offline` from one filled cache: `data/` and manifests identical; `report.json` differs only in `commit`, `durationMs`, `startedAt`, `steps`. The cache copy was filled with one online run of the base tree.

## Audit

- Round 1 (6): full suite not rerun after the last edit (fixed); three minor items on Z-A/XD granularity and the test helper (rebutted).
- Round 2 (7): three minor items on the unsourced lists, redaction versus vetoes, Shadow granularity (all rebutted).
- Round 3 (8, APPROVE): two minor, both declined.

## Declined minor problems

- Champions `pp` now goes through `own`, which notes granularity: built `version-groups.json` is identical.
- `own` skips missing markers where the old XD path noted on presence: XD table values are never markers.

## Gates skipped

Commit gate (auto commit, per the master's brief), CI (billing-blocked), requirements confirmation.
