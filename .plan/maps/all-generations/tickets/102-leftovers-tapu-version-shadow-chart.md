---
type: task
blocked_by: []
claimed_by:
assets: [../assets/102-leftovers-report.md]
---

# Settle the Tapu hidden ability, the release version and the Shadow type chart

## Question

The raw game data work left three loose ends. The PKHeX table puts Telepathy in the hidden slot of the four Tapus in Sun and Moon and Ultra Sun and Ultra Moon, and `@pkmn` omits it without a flag, against [ticket 004](./004-source-authority-and-conflicts.md) rule 6 and [ticket 044](./044-unreleased-hidden-abilities.md). The public API moved (`ShadowMove`, the coverage values, the history fields, `WildLevel`) and the version and changelog need to say so. The Shadow type's 37 `no-source` values may have a numeric source in the XD tooling, PKHeX or the TeamOrre decompilation.

## Answer

- **Tapus: marked.** A cited allowed source says no game of the group handed the slot out, so `exceptions/unreleased-hidden.json` lists the four Tapus in `sun-moon` and `ultra-sun-ultra-moon` (8 entries). PKHeX at `cd20cbe` gives every Tapu encounter in both games `Ability = OnlyFirst`, and all 36 Tapu gifts in its Generation 7 gift database fix ability type 0. The build and the `history:hidden-mark` check read the file beside the `@pkmn` flag, a stale entry fails the build, and ticket 044's rule 6 is amended in the spec. The flag still marks everything else.
- **Pumpkaboo and Gourgeist sizes, Vivillon Fancy: not marked here, settled by [ticket 103](./103-pumpkaboo-gourgeist-vivillon-hidden-slots.md), which marks them.** The table gives the slot (for Fancy only through the shared species row), `@pkmn` omits it in Generations 6 and 7 without a flag, and no cited source says whether a game handed it out. Basculin Blue-Striped is not a hidden slot case: the conflict is slot 0.
- **Version: no hand edit.** `release.yml` writes `package.json`, the changelog roll and the generated version from `decideBump`, and a hand bump would make the workflow bump twice. The repo has no release baseline tag, so `auto` would pick 0.1.12. The first release is a `bump=minor` run, which gives 0.2.0, as `docs/maintaining.md` says. The Unreleased changelog now records the `ShadowMove` widening, the history fields, the raw table sources and the Tapu mark, and states the held item coverage counts the table holds.
- **Shadow type chart: no change.** XD-Code's type table is 18 rows of 18 values with no Shadow row or column, PKHeX holds no type chart, and the TeamOrre decompilation holds no battle or type code. No source supplies a number, so all 37 markers stay. The game rule is not a per-type chart, so the report lists the modelling options. ADR 0005 is not changed, because no value was taken from the decompilation.

Details, counts and the evidence are in [the report](../assets/102-leftovers-report.md).
