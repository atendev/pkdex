---
type: research
blocked_by: []
claimed_by: wfm-all-generations-master-1796782722
assets: [../assets/071-view-uncovered-calls-report.md, ../assets/080-champions-absent-species.md, ../assets/080-champions-dex-absent-species-report.md]
---

# Check the Champions dex species the Champions roster has as absent

## Question

The Champions Pokédex lists 23 species that the Champions presence roster has as `absent`. Check them on fresh data and say whether the dex, the roster or neither is wrong. Found by [Settle how a view answers Pokédex, location and catalog calls](./071-view-uncovered-calls.md).

## Answer

The roster is wrong, because it is out of date. The dex is right. Champions update 1.3.0 (2026-12-02) added all 23 species, and the pinned `@pkmn/mods` 0.10.15 (2026-11-05) predates it. In 0.11.2 none of the 23 is marked, and read through `Dex.mod` over `@pkmn/dex` 0.10.15 all 23 come out present; 0.11.2 has not been run through the build. For these 23 the build code reads its pinned source correctly, so no code or exception changes here.

PokeAPI has no `champions` learnset rows for the 23, now a row in [gaps.md](../assets/gaps.md). A separate roster problem turned up and is not fixed here: battle formes of six species (Meloetta, Minior, Cramorant, Eiscue, Ogerpon, Terapagos) read `present` in `champions` while their base formes read `absent`. It needs its own ticket.

The fix is to move the `@pkmn` pins to 0.11.2 and redate the Champions mod, as its own task with a reviewed output diff. This supersedes the version number in [Decide source authority for historical values](./004-source-authority-and-conflicts.md), which stayed on 0.10.15 because 0.11.0 added nothing. Everything else in that decision stands. `data`, `dex`, `mods`, `sim` and `dex-types` all publish 0.11.2, but only `mods` was inspected there, so the task must check the others. It must also check what happens when the 23 become present with no PokeAPI Champions learnsets, on fresh PokeAPI data first. Evidence and limits: [the findings](../assets/080-champions-absent-species.md).

Timing: wall 11m, active 9m, user 0s, wait 1m, blocked 0s | research 6m, audit 4m (4 rounds) | tools 129 (63 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 150k | cost $1.79 sonnet-5-5 + $0.07 haiku-5-5
