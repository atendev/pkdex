# Decision report: Derive forme absence from PokeAPI's form introduction group

Audit: council APPROVE in round 3 (full three-seat council): claude 8, gemini 10, gpt 9.

- Round 1: claude APPROVE 8, gpt APPROVE 9, gemini DISAPPROVE 6. Gemini's three blocking problems (Gen 1 order, name-only matching, the probe's name matching) and all four minors were fixed; see decisions 3, 6, 7 and 9.
- Round 2: claude APPROVE 8, gemini APPROVE 9, gpt DISAPPROVE 7. Gpt's blocking problem, uncited release months, was fixed with Bulbapedia and launch-report citations (decision 3). The claude seat's question on `versionGroupGranularity.ts:87` was rebutted: that line marks `presence.<kind>` at version-group granularity when a cited exception covers the group.
- Round 3: all three seats re-checked the citation fix and approved.

Declined minor problems (claude seat only):
- The six sub-mod cells are kept, and their per-cell outcome waits on the research ticket. Declined because the question asks how the rule meets sub-mod groups, which decision 4 answers. Checking each cell against game data is the research ticket's job.
- The seat did not re-fetch the cited release dates. Declined because the dates come from the cited pages, read on 2026-12-08, and the build only uses order within a generation.

Mode: auto. The main thread wrote two rounds of questions, each with options and a recommendation. A grilling subagent on `sonnet` decided each one. It accepted every recommendation and added three questions in round 1 (M1 to M3), which the main thread accepted. The evidence is the [debut-group probe](./074-debut-group-probe.md).

## Decisions

1. **Should the build derive forme absence from PokeAPI's debut group?**
   Options: (a) no, keep the cited exceptions; (b) yes, a forme reads absent where the group's verdict says present and its debut group is a later group of the same generation in release order; (c) only a check that fails when a cell reads present before its debut and no exception covers it.
   Choice: (b). The eight Diamond-Pearl entries restate one rule over one column. The rule also covers future PokeAPI forms with no new hand entries, and an exception can still override a cell. (c) keeps hand entries that the rule would only restate. Main thread recommendation, accepted.

2. **Which group order?**
   Options: (a) PokeAPI version group id; (b) PokeAPI `versiongroup.order`; (c) a release-order list kept in the repo, every version group once, by first release in any region.
   Choice: (c), as a constant beside `REFERENCE_GROUPS` in `scripts/history/groups.ts`. (a) and (b) both put Emerald before FireRed-LeafGreen, and (b) also puts Colosseum and XD after Emerald. Main thread recommendation, accepted.

3. **What backs the release-order constant?** (round 2)
   Options: (a) a comment per group with its first release month and region, plus an exact-cover check; (b) a cited source per row; (c) a shipped, cited table.
   Choice: (a). The build uses only the order within a generation, and nothing ships the constant. The `presence-unknown.json` citation rule covers cell claims, not build constants. If the order is ever disputed, it can move to a cited table. Main thread recommendation, accepted. The months are listed in the probe's "Release months" section. Writing them down moved `yellow` before `red-blue`, since Japanese Yellow came out two weeks before the international Red and Blue. No form row debuts in either group, so no result changes. (Council round 1 fix, raised by the claude seat.) The months cite Bulbapedia's list of games by release date and, for Champions, launch coverage of 8 April 2026, and the constant's doc comment carries those links. (Council round 2 fix, raised by the gpt seat.)

4. **Which cell groups does the rule apply to?**
   Options: (a) only groups that take generation presence for formes (no source of their own per `hasOwnPresenceSource`); (b) every group, overriding a sub-mod's verdict; (c) every group, with sub-mod disagreements going to `history-conflicts` as comparisons.
   Choice: (a). The defect is generation-value leakage, which only those groups have. A sub-mod is the group's own statement. The six sub-mod disagreements (Ruby-Sapphire Deoxys Attack, Defense and Speed, FireRed-LeafGreen Deoxys Speed, Black-White Keldeo Resolute, Sun-Moon Totem Togedemaru) go to a research ticket, which decides per cell between an exception, a conflict entry or nothing. Main thread recommendation, accepted.

5. **A debut in a DLC group?**
   Options: (a) count it as the base game's group, so the base game keeps the forme; (b) derive absence in the base game.
   Choice: (a). DLC groups copy their base game's final-patch roster byte for byte (check 29), and (b) would flip 23 Scarlet-Violet formes and break the copy. A DLC cell copies its base game and gets no rule of its own. Main thread recommendation, accepted.

6. **How does a pkdex forme match a PokeAPI form row?**
   Options: (a) by `sourceIds.pokeapi` to the PokeAPI pokemon's default form; (b) by form identifier, the `pokemonform` row named by `sourceIds.pokeapi`, else by the pkdex id; (c) through a new crosswalk; (d) through the build's existing form resolution, `resolveFormRow` in `scripts/ids/crosswalk.ts`.
   Grilling choice: (b). Spiky-eared Pichu has no `pokemon` row, so (a) misses it. Main thread recommendation, accepted.
   Revised in council round 1 to (d), after the gemini seat showed that (b) misses default rows whose form name carries a suffix, such as `arceus-normal`, `enamorus-incarnate` and `poltchageist-counterfeit`. The build already resolves every `pokemon-form` row: exact name, then a crosswalk entry, then a default row follows its `pokemon` row. A forme's debut group is the earliest, in release order, among the rows that resolve to it, to one of its appearances, or to a split that names it. Taking the earliest keeps a forme present where an appearance debuts later, such as a Pikachu cap. A re-run of the probe through the build's own resolution (probe section "Re-run through the build's form resolution") resolves all 1,579 rows, gives 1,374 of 1,378 formes a debut, and finds the same eight Diamond-Pearl cells and six sub-mod cells. The four formes with no row are the Ogerpon Tera formes, and they derive nothing.

7. **Precedence and gates.**
   Choice: exception, then the rule, then the source verdict. The rule runs before check 22 and the other presence checks, so a forme it makes absent is not present to them (council round 1 fix, raised by the claude seat). An `absent` exception is stale when the rule already makes its cell absent, so the eight Diamond-Pearl entries go stale and are deleted. The three Emerald Deoxys entries stay, because by release order the rule gives Emerald nothing. A derived-absent forme that a PokeAPI learnset row in that group names directly fails the build unless a cited `present` entry covers the cell, the same gate 073 gives `absent` entries. Rejected: the rule outranking exceptions, since exceptions exist to correct sources, and no learnset gate, since a learnset row is a positive statement. The grilling subagent asked that an uncited `present` override fail. 073 already requires a citation token in every `present` entry, so no new gate is needed. Main thread recommendation, accepted.

8. **Edge cases (M1 to M3, raised by the grilling subagent).**
   - The release-order constant must name every version group exactly once, so a new PokeAPI group fails the build and cannot skip the rule (check 105).
   - A debut in another generation, or at or before the cell's own place in release order, derives nothing. `introducedIn` already covers later generations.
   - A matched form with no debut value derives nothing, which keeps today's behaviour.
   Accepted by the main thread.

9. **Build report and records.** (round 2)
   Choice: one report-level `presence:debut-group-absent` line per group with the count and the forme ids, so a PokeAPI refresh that changes them shows in review. Nothing ships on the record, as for any other absent cell. Main thread recommendations, accepted.
   Granularity (council round 1, raised by the gemini seat): a cell the rule makes absent counts as a group-specific override under check 10, so a group with one keeps `presence.formes` at `version-group` granularity. Today Diamond-Pearl gets that key from its cited exceptions (`scripts/history/versionGroupGranularity.ts:87`). Without this, deleting the eight entries would drop it back to `generation`, even though the group's forme presence still differs from the generation's.

10. **Check 23.** (round 2)
    Choice: check 23 now states the target. The eight formes read `absent` in Diamond-Pearl through the rule with no exception entry, and a regression test pins them. Main thread recommendation, accepted.

11. **Scope of this ticket.**
    Choice: decide, amend spec section 6, checks 23, 105 and 106 and `CONTEXT.md`, and surface a build task and a research ticket. This follows how 068 split the decision from the build (073). The query change alters the cached `pokemonForms` result, so the build needs a refresh plan of its own. Main thread recommendation, accepted.

## Spec and glossary edits

- Spec section 6: the sub-mod bullet says generation presence loses the formes the rule removes, and a new "Debut-group absence" bullet holds the rule. The section cites 074.
- Appendix B: check 23 is reworded, and checks 105 (release-order cover) and 106 (learnset gate on derived absence) are added.
- `CONTEXT.md`: new term **Debut group**. The **Absence reason** entry no longer says version groups have no order. It now says the reason compares generations only.

## Surfaced

- [Build debut-group forme absence](../tickets/077-build-debut-group-absence.md), task, blocked by this ticket.
- [Check the sub-mod formes PokeAPI says debut later](../tickets/078-submod-later-debut-formes.md), research.
