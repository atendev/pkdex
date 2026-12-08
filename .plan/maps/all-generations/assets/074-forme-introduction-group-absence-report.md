# Decision report: Derive forme absence from PokeAPI's form introduction group

Audit: pending.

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
   Choice: (a). The build uses only the order within a generation, nothing ships the constant, and these release dates are not disputed. The `presence-unknown.json` citation rule covers cell claims, not build constants. If the order is ever disputed, it can move to a cited table. Main thread recommendation, accepted.

4. **Which cell groups does the rule apply to?**
   Options: (a) only groups that take generation presence for formes (no source of their own per `hasOwnPresenceSource`); (b) every group, overriding a sub-mod's verdict; (c) every group, with sub-mod disagreements going to `history-conflicts` as comparisons.
   Choice: (a). The defect is generation-value leakage, which only those groups have. A sub-mod is the group's own statement. The six sub-mod disagreements (Ruby-Sapphire Deoxys Attack, Defense and Speed, FireRed-LeafGreen Deoxys Speed, Black-White Keldeo Resolute, Sun-Moon Totem Togedemaru) go to a research ticket, which decides per cell between an exception, a conflict entry or nothing. Main thread recommendation, accepted.

5. **A debut in a DLC group?**
   Options: (a) count it as the base game's group, so the base game keeps the forme; (b) derive absence in the base game.
   Choice: (a). DLC groups copy their base game's final-patch roster byte for byte (check 29), and (b) would flip 23 Scarlet-Violet formes and break the copy. A DLC cell copies its base game and gets no rule of its own. Main thread recommendation, accepted.

6. **How does a pkdex forme match a PokeAPI form row?**
   Options: (a) by `sourceIds.pokeapi` to the PokeAPI pokemon's default form; (b) by form identifier, the `pokemonform` row named by `sourceIds.pokeapi`, else by the pkdex id; (c) through a new crosswalk.
   Choice: (b). Spiky-eared Pichu has no `pokemon` row, so (a) misses it. Main thread recommendation, accepted.

7. **Precedence and gates.**
   Choice: exception, then the rule, then the source verdict. An `absent` exception is stale when the rule already makes its cell absent, so the eight Diamond-Pearl entries go stale and are deleted. The three Emerald Deoxys entries stay, because by release order the rule gives Emerald nothing. A derived-absent forme that a PokeAPI learnset row in that group names directly fails the build unless a cited `present` entry covers the cell, the same gate 073 gives `absent` entries. Rejected: the rule outranking exceptions, since exceptions exist to correct sources, and no learnset gate, since a learnset row is a positive statement. The grilling subagent asked that an uncited `present` override fail. 073 already requires a citation token in every `present` entry, so no new gate is needed. Main thread recommendation, accepted.

8. **Edge cases (M1 to M3, raised by the grilling subagent).**
   - The release-order constant must name every version group exactly once, so a new PokeAPI group fails the build and cannot skip the rule (check 105).
   - A debut in another generation, or at or before the cell's own place in release order, derives nothing. `introducedIn` already covers later generations.
   - A matched form with no debut value derives nothing, which keeps today's behaviour.
   Accepted by the main thread.

9. **Build report and records.** (round 2)
   Choice: one report-level `presence:debut-group-absent` line per group with the count and the forme ids, so a PokeAPI refresh that changes them shows in review. Nothing ships on the record, as for any other absent cell. Main thread recommendations, accepted.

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
