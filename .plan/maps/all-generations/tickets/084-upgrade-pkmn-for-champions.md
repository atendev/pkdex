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

Timing: wall 18m, active 16m, user 0s, wait 1m, blocked 0s | research 36s, implement 10m, audit 6m (2 rounds) | tools 122 (7 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 161k | cost $2.90 sonnet-5-5 + $0.01 haiku-5-5
