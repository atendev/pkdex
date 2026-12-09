---
type: task
blocked_by: [080-champions-dex-absent-species]
claimed_by: wfm-all-generations-master-1796784492
assets: [../assets/080-champions-dex-absent-species-report.md, ../assets/084-changes.md, ../assets/084-upgrade-pkmn-for-champions-report.md]
---

# Move the @pkmn packages to 0.11.2 and redate the Champions mod

## Question

Champions 1.3.0 (2026-12-02) added 23 species that the pinned `@pkmn/mods` 0.10.15 does not have and 0.11.2 does. Move the `@pkmn` packages to 0.11.2, redate the Champions mod, and report what the output adds, changes and removes. Found by [Check the Champions dex species the Champions roster has as absent](./080-champions-dex-absent-species.md).

## Answer

`@pkmn/data`, `dex`, `mods`, `sim` and `dex-types` are at 0.11.2 and the Champions mod is dated 2026-12-06. Full record: [084-changes.md](../assets/084-changes.md).

- **Adds:** the Special Order ability; 32 formes, 12 items and 10 moves in the Champions roster; five Champions move accuracies; five Champions effect texts.
- **Changes:** the abilities of Mega Heatran and the three Mega Tatsugiri.
- **Removes:** nothing.

The one code fix the upgrade needed was removing the stale `special-order` crosswalk drop row. All 23 species are now present, and `pokedex:absent-entry` is gone.

Excluded: regenerating `manifests/`, and rewriting the version numbers inside dated exception reasons. The Champions ability roster still reads the Generation 9 value, which is left to a new ticket.

## Handoff

Branch `t3/upgrade-pkmn-champions-automode` (not pushed). Code in `29c0e9b`; the commit with this section adds the round 1 record fixes. The Answer above is written but not yet approved.

**Done:** upgrade, tests, output diff, record. On `29c0e9b`: 1159 tests pass, 12 skip; typecheck, fingerprint, docs:check, build:fixtures exit 0. No worktree dirt (`data/` moved away).

**Audit, round 1 (last round used):** claude APPROVE 8, gemini APPROVE 8, gpt APPROVE 10. Fixed since: 084-changes.md now lists the 18 files (claude and gemini) and says seven abilities, not six (gemini). The fix makes all three approvals stale.

**Left, in order:**
1. Round 2: all three seats confirm the two `084-changes.md` hunks.
2. Decision report `../assets/084-upgrade-pkmn-for-champions-report.md` (frontmatter already links it). Decisions: exact pins as in 015, `sets` follows to 8.0.0; mod dated by npm publish date 2026-12-06; remove stale `special-order` crosswalk row; `manifests/` not regenerated (stale since `a22285b`, mixed cache); dated 0.10.15 citations kept, paradox table rechecked (`Dex.forGen(9).species.get` gives `[]` for all four on 0.11.2); Champions ability roster surfaced, not fixed.
3. Declined minors (claude): paradox measurement not shown in diff; ticket "Adds" line omits the ability-roster limit (the Excluded line states it).
4. Delete this section, run the timing close, commit, push, PR against `wayfinder/all-generations-master` if the repo uses PRs, return DONE.

**Surfaced:** `Read the Champions mod's ability marks in presence | task | 084`.

**Read first:** `../assets/084-changes.md`.
