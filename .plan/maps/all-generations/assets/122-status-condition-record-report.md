# Report: status record for frostbite and drowsy (ticket 122)

Source: Bulbapedia `Status condition`, revision 4680223, read once on 2026-12-14 through the MediaWiki API (ticket 119's helper). Tier `community-compiled`. **No higher-tier check exists**: `@pkmn/sim`'s `gen8legends` mod defines neither status, and the `gen9legends` mod pkdex reads for Z-A holds only formats-data, learnsets, pokedex and scripts. Every value in `status-conditions.json` is therefore unchecked against a second source.

## Decisions

| # | Question | Options | Choice | Who |
|---|---|---|---|---|
| 1 | Record shape | per-group top-level fields on the status; a closed set with per-group `rules[]` | Closed set `dex.statusConditions` (frostbite, drowsy), each `{id, name, replaces, rules[]}`; a rule is `{versionGroups, residualDamage?, specialDamageDealt?, damageTaken?, cooldownMultiplier?, mayFailToAct?, immuneTypes?}`. A field a rule omits means the status does not do that in those groups. Smallest shape that holds the numbers and the groups. | implementer |
| 2 | Residual damage type | new number type; reuse `Fraction` | Reuse `Fraction` (1/12) | implementer |
| 3 | `mayFailToAct` | chance field; boolean | `true` only. The page gives no chance, so none ships. | implementer |
| 4 | Z-A drowsy | copy the Arceus numbers; separate rule | Own rule: `cooldownMultiplier` 2 only (page: attack cooldowns double, no damage change) | implementer |
| 5 | Rules with no field | new fields; limitations | In `docs/limitations.md`: snow chances, cure-by-move list, Rest's four turns, Shaymin revert, drowsy as paralysis, Z-A cooldown per move (ticket 126), Yawn's drowsy, Mega Dimension resolution. Each cites the page revision. | implementer; council round 1 |
| 6 | Cross-check | none possible | Stated in report and limitations | implementer; council round 1 (Z-A mod wording fixed) |
| 7 | View | filter per game; pass through | Pass the set through like `learnMethods` | implementer |
| 8 | `ailments` | add status link | Left alone (ticket 121 owns it) | master brief |
| 9 | Extractor | read every number; match phrase and map to number | Numbers read where the page gives digits (1/12, 1.33); "halves", "doubles" and "Ice cannot get frostbite" are matched by phrase and fail the build if they change; game lists parsed from `{{g|...}}` (and, comma lists) with a join guard | implementer; council round 2 |
| 10 | Build manifest | full rebuild; pin the source hash | Pin `sourceManifest.sha256` only, as ticket 119 did. A full build here hung on the network, and the `NOTICE` and `LICENSE-DATA` hashes were already stale at the base commit. The next CI or release build refreshes `entities` and `files`. | implementer; council round 1 |

## Audit

Council auto mode, two seats (gpt skipped, Copilot credits 18).

- Round 1: claude 7 DISAPPROVE (1 blocking, 4 minor); gemini 7 DISAPPROVE (2 blocking, 3 minor).
- Fixed: limitations cite revision 4680223; `name` tag curated; Z-A mod finding corrected; Mega Dimension bullet; comma game lists; client read test.
- Rebutted: build-manifest `entities` and `files` (decision 10).
- Round 2: claude 8 APPROVE, gemini 9 APPROVE.

Declined minors: extractor tests use synthetic wikitext (the regenerated fixture holds the real extract and the pipeline tests run it); frostbite and drowsy numbers 0.5 and 2 and the ice immunity are fixed by phrase guards, not parsed digits (the page states them in words); the Mega Dimension and Z-A mod claims in limitations are page and cache findings with no code evidence (checked by hand against the cached mod); the ADR anchor passes `docs:check`.

## Checks

`bun test tests` 1510 pass 0 fail (before the round-1 fixes, plus the new client read test passing alone), typecheck clean, `docs:check` clean.
