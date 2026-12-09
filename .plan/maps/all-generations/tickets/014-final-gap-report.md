---
type: task
blocked_by: [013-assemble-the-spec, 015-upgrade-pkmn-packages, 018-game-view-and-strict-options, 019-null-rule-and-governor-scopes, 020-view-missing-fields, 021-unknown-type-presence, 022-bump-detector-fixes, 023-version-group-sources, 024-mechanics-table, 025-presence-rosters, 026-history-core, 027-move-history, 028-forme-species-history, 029-ability-item-history, 030-shadow-records, 031-per-game-evolutions, 032-held-item-coverage, 033-view-indexes, 034-history-docs-and-report, 035-release-checklist, 036-za-learnset-source, 037-gap-row-check, 038-manual-fill-file, 039-mark-todays-holes, 040-curated-renames-file, 041-client-rename-keys, 042-compare-category-and-target, 051-legends-arceus-move-introduced-in, 059-version-group-granularity, 060-lets-go-move-roster, 061-mega-dimension-za-learnsets, 062-manual-fill-roster-absence, 063-dlc-learnsets-read-through, 064-ev-yield-partial-past-row, 065-live-build-check-22, 066-unread-mod-item-presence, 067-terapagos-terastal-ev-yield, 068-presence-exception-absent, 069-refresh-build-manifest, 070-legends-arceus-struggle, 071-view-uncovered-calls, 072-index-rows-introduced-in, 073-build-presence-absent-exceptions, 074-forme-introduction-group-absence, 075-read-submod-item-rows, 076-xy-sunmoon-item-presence, 077-build-debut-group-absence, 078-submod-later-debut-formes, 079-build-view-pokedexes, 080-champions-dex-absent-species, 081-build-xy-sunmoon-item-rows, 082-plain-for-species-order, 083-add-submod-absent-entries, 084-upgrade-pkmn-for-champions, 085-champions-battle-formes, 086-champions-ability-marks, 087-champions-battle-forme-absence, 088-champions-unheld-abilities, 089-bdsp-ability-marks, 090-champions-uncarried-abilities-unknown, 091-narrow-roster-ability-presence, 092-bdsp-formes-presence, 093-abilities-mechanic-presence, 094-bdsp-abilities-carrier-scope, 095-pin-appendix-a-difference-baseline]
claimed_by: wfm-all-generations-master-1796806490
assets: []
---

# Write the final gap report

## Question

Turn [gaps.md](../assets/gaps.md) into a report for the user: every piece of data no source supplies, which games and entities it affects, what pkdex ships instead, and any source that might close it later. Check each row against the final build. No build check matches gap rows to missing values ([Settle the gap row check](./037-gap-row-check.md)), so reconcile `gaps.md` by hand with the build report's list of every missing value, and review that no `absent` mechanic row has a gap row. This is the map's last ticket.

## Handoff (first, superseded by the one at the end; delete both on resolution)

Branch `t3/final-gap-report-auto-mode`. Tag `wfm-all-generations-014-1796806490`. Audit rounds used: 0 (round counter starts at 1). Thread one hit the 150k context limit during reconciliation, before any report was written.

Done: ran an offline build on c3b1276 with the full cache from `../t3-bfec93d8-33859fed72333a8d/.cache/sources` (it passes), read the build report's missing-values list and coverage cells, and reconciled every `gaps.md` row against it. All findings are in `assets/014-reconciliation-notes.md`, with raw counts in `assets/014-missing-by-code.txt` and `assets/014-mechanics-states.txt`. Nothing was edited outside `.plan/`.

Left, in order:
1. Count the Champions formes with no `champions` learnset that are not `borrowedFrom` (notes list 67 formes, 50 species, against the 23-species row).
2. Write `assets/final-gap-report.md` for the user, then the reconciliation table and the `absent` review result, as the notes' "Left to do" says.
3. Add a pointer at the top of `gaps.md`; optionally one link line in `docs/limitations.md` (run `docs:check` and `release fingerprint --check`; revert and surface if they fail).
4. Write `assets/014-final-gap-report-report.md`, run the 3-seat council audit (no round run yet; last round is five), run the repo checks, run the timing close, write `## Answer` and delete this section, commit with [skip ci], push, open the PR against `wayfinder/all-generations-master`.

Open audit problems: none yet. Read first: `assets/014-reconciliation-notes.md`, then `assets/gaps.md`. To rebuild the report: `ln -s /home/aten/projects/pkdex/node_modules node_modules`, copy that cache to `.cache/sources`, `bun run build --offline --out <scratch>/data --manifests <scratch>/manifests` (copy `manifests/` to scratch first).

## Handoff

Branch `t3/final-gap-report-auto-mode-2` (from `cfd88cd`), SHA in the wip commit. Tag `wfm-all-generations-014-1796806490`. Audit rounds used: 1 (round 2 is next, last is 5). Context hit 150k after round 1 fixes.

Done: `assets/final-gap-report.md` written (13 areas, reconciliation table by gaps.md line, "Why eight rows drop"); `assets/014-champions-learnset-scan.txt`; pointer in `gaps.md` line 3 (edited in place so row lines do not shift); one bullet in `docs/limitations.md` Scope; `assets/014-final-gap-report-report.md` drafted (decisions 1 to 7, `## Audit` section empty). Checks run: tests 1207 pass 0 fail, `docs:check` and `release fingerprint --check` pass, tsc build ok (typecheck not run yet).

Round 1 (full mode): claude 6, gemini 7, gpt 7, all DISAPPROVE. Blocking raised and fixed after the round: gpt item price sum 138 (clarified 21+18+99); claude and gemini on the Champions 67-forme count with no evidence file (saved scan); claude and gemini on dropped rows having no cited reason (added "Why eight rows drop"); gemini line numbers off by 2 (banner no longer adds lines). Minor fixed: BDSP 99 vs 51, item presence merge wording, single-record games and closing sources, row 15 wording, fling 9,806 vs 9,800 note, greninja count, Legends ball counts. Declined: claude minor 4 (breeding row wording, no real conflict).

Left, in order:
1. Run `bun run typecheck`; rerun `docs:check` after any doc edit.
2. Council round 2 (full mode: gemini `antigravity`/`gemini-4-neon`, gpt `acpRegistry_github_copilot`, claude seat haiku); brief files named in the report; repeat to APPROVE, max round 5.
3. Fill the `## Audit` section in the decision report (seat scores, declined minors).
4. `python3 -I ~/.claude/skills/wayfinder-runner/wf-time.py close --slug all-generations --ticket 014 --name 'Write the final gap report' --ticket-file <ticket file>`, write `## Answer` and Decisions line in the ticket, delete both Handoff sections, commit [skip ci], push, open PR against `wayfinder/all-generations-master`, report DONE.

Read first: `assets/final-gap-report.md`, then `assets/014-final-gap-report-report.md`.
