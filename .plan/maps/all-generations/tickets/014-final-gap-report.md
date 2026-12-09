---
type: task
blocked_by: [013-assemble-the-spec, 015-upgrade-pkmn-packages, 018-game-view-and-strict-options, 019-null-rule-and-governor-scopes, 020-view-missing-fields, 021-unknown-type-presence, 022-bump-detector-fixes, 023-version-group-sources, 024-mechanics-table, 025-presence-rosters, 026-history-core, 027-move-history, 028-forme-species-history, 029-ability-item-history, 030-shadow-records, 031-per-game-evolutions, 032-held-item-coverage, 033-view-indexes, 034-history-docs-and-report, 035-release-checklist, 036-za-learnset-source, 037-gap-row-check, 038-manual-fill-file, 039-mark-todays-holes, 040-curated-renames-file, 041-client-rename-keys, 042-compare-category-and-target, 051-legends-arceus-move-introduced-in, 059-version-group-granularity, 060-lets-go-move-roster, 061-mega-dimension-za-learnsets, 062-manual-fill-roster-absence, 063-dlc-learnsets-read-through, 064-ev-yield-partial-past-row, 065-live-build-check-22, 066-unread-mod-item-presence, 067-terapagos-terastal-ev-yield, 068-presence-exception-absent, 069-refresh-build-manifest, 070-legends-arceus-struggle, 071-view-uncovered-calls, 072-index-rows-introduced-in, 073-build-presence-absent-exceptions, 074-forme-introduction-group-absence, 075-read-submod-item-rows, 076-xy-sunmoon-item-presence, 077-build-debut-group-absence, 078-submod-later-debut-formes, 079-build-view-pokedexes, 080-champions-dex-absent-species, 081-build-xy-sunmoon-item-rows, 082-plain-for-species-order, 083-add-submod-absent-entries, 084-upgrade-pkmn-for-champions, 085-champions-battle-formes, 086-champions-ability-marks, 087-champions-battle-forme-absence, 088-champions-unheld-abilities, 089-bdsp-ability-marks, 090-champions-uncarried-abilities-unknown, 091-narrow-roster-ability-presence, 092-bdsp-formes-presence, 093-abilities-mechanic-presence, 094-bdsp-abilities-carrier-scope, 095-pin-appendix-a-difference-baseline]
claimed_by: wfm-all-generations-master-1796806490
assets: []
---

# Write the final gap report

## Question

Turn [gaps.md](../assets/gaps.md) into a report for the user: every piece of data no source supplies, which games and entities it affects, what pkdex ships instead, and any source that might close it later. Check each row against the final build. No build check matches gap rows to missing values ([Settle the gap row check](./037-gap-row-check.md)), so reconcile `gaps.md` by hand with the build report's list of every missing value, and review that no `absent` mechanic row has a gap row. This is the map's last ticket.

## Answer

Resolved in auto mode, with a 3-seat council audit (rounds 1 to 4; APPROVE in round 4: claude 8, gemini 9, gpt 9). The decision report is [014-final-gap-report-report.md](../assets/014-final-gap-report-report.md).

### Decision

- The user report is [final-gap-report.md](../assets/final-gap-report.md): 13 areas, each with its count, the games and entities it touches, what pkdex ships instead and any source that might close it, plus a reconciliation table for every `gaps.md` row by line.
- Reconciliation was by hand, as [Settle the gap row check](./037-gap-row-check.md) decided: an offline build at `c3b1276` with the full cache, then every `no-source` value and every `not-in-sources` or `partial` cell matched to a gap row. No orphan marker was found.
- Eight rows drop, each named by ticket 007 (lines 18, 34, 42 to 45) or ticket 009 (lines 17, 31); 19 rows merge into others. The rest are kept or rewritten. Item price is rewritten to the build's 138 values; Champions learnsets are rewritten to 67 formes of 50 species with no `champions` learnset and no borrow (the cause for the 35 older formes is untraced).
- The `absent` review found one gap row on an `absent` cell (line 17, Gen 1 held items); it is dropped. No other `absent` mechanic cell has a gap row.
- `gaps.md` gets one superseded pointer line (line 3, so no row line shifts); `docs/limitations.md` gets one Scope bullet linking the report. `docs:check` and `release fingerprint --check` pass.

### Reason

No build check matches gap rows to missing values, so this ticket is the one place that proves the list is complete against the final build. The report is the record the user reads; `gaps.md` stays as the research log.

Timing: wall 26m, active 23m, user 0s, wait 1m, blocked 0s | setup 33s, implement 11m, audit 10m (2 rounds), record 2m | tools 211 (23 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 158k | cost $5.83 sonnet-5-5 + $0.06 haiku-5-5
