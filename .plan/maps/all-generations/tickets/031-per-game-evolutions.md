---
type: task
blocked_by: [013-assemble-the-spec, 026-history-core]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build per game evolutions

## Question

Rename `versionGroups` to `recordedIn` and `current` to `isDefault`, store `absentIn`, add the shared edge-status derivation, the mod pruning and reference checks, `exceptions/evolution-source-errors.json` with the Feebas row, and the five evolution history facts. File the PokeAPI error only after asking the user. Read [spec.md](../spec.md) section 7, and Appendix A section D.

Constraint from 055: `exceptions/evolution-source-errors.json` must load through `loadExceptions` and call `allows` per row, or the stale-entry check reports every entry stale.

## Answer

Built on branch `t3/per-game-evolutions-h3`, PR 54 against `wayfinder/all-generations-master`. The council approved in round 2 (Claude 8, Gemini 9, GPT 10). 931 tests pass, `tsc` is clean, the fingerprint check passes. Report: [031-per-game-evolutions-report.md](../assets/031-per-game-evolutions-report.md).

- `recordedIn` and `isDefault` replace the old names. Each chain edge stores `absentIn`, filled from the Let's Go, BDSP and Legends: Arceus mods.
- `src/evolutionStatus.ts` derives edge status in the spec order: mechanic, then forme presence (absent end, else unknown end), then `absentIn`. It marks each method `recorded` or not. Round 1 had `absentIn` ahead of an unknown end; the council caught it and it is fixed.
- Checks 60 and 61 fail the build for a mod drop against a recorded method and for a recorded method naming an absent item, move or ability. The Spritzee to Aromatisse Sachet row is excused in `exceptions/history-conflicts.json`.
- `exceptions/evolution-source-errors.json` holds the Feebas to Milotic BDSP Meteorite row and loads through `loadExceptions` with `allows` per row.
- Five evolution facts sit in `tests/golden/history-facts.json`.
- The PokeAPI Feebas error is not filed. It is surfaced to the master.
- Build report fact 66 (549 evolutions, 653 methods, 643 with one tag, 53 `scarlet-violet`) is unconfirmed, because only fixtures were available. A full-data build may hit more rows like the Spritzee Sachet row.
- The fingerprint was regenerated here. Regenerate it after merging 054.

Timing: wall 30m, active 28m, user 0s, wait 1m, blocked 0s | setup 35s, implement 19m, audit 7m (1 round), fix 53s, gate 35s, handoff 41s | tools 219 (7 subagent) | limits 0, compactions 0, handoffs 3 | ctx peak 156k | cost $6.60 sonnet-5-5 + $0.02 haiku-5-5
