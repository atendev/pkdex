---
type: grilling
blocked_by: [073-build-presence-absent-exceptions]
claimed_by: wfm-all-generations-master-1796607065
assets: [../assets/068-presence-exception-absent-report.md]
---

# Derive forme absence from PokeAPI's form introduction group

## Question

`introducedIn` is a generation, so a forme that debuts in a later group of the same generation is listed by the generation value in earlier groups that have no `@pkmn` sub-mod. [Let a presence exception say absent](./068-presence-exception-absent.md) covers the known cases with cited `absent` entries, citing PokeAPI `pokemon_forms.csv` `introduced_in_version_group_id`. Should the build read that column and derive absence itself? If so, what group order should it use? PokeAPI numbers emerald 6 and firered-leafgreen 7, but FireRed and LeafGreen came out first. Also settle which groups it applies to and how it interacts with sub-mod groups. If it lands, the eight Diamond-Pearl entries go stale and are deleted.

## Handoff

Branch `t3/derive-forme-absence-pokeapi`, wip commit `c522733` (this handoff commit follows it). Last audit round: 0. No council round has run, so no seat verdicts exist yet.

Done:
- Grilling in auto mode, two rounds. The `sonnet` subagent accepted every recommendation and added M1 to M3. All decisions are in the draft report `assets/074-forme-introduction-group-absence-report.md`, and its Audit line still says pending.
- Probe evidence is in `assets/074-debut-group-probe.md`. PokeAPI CSVs were fetched from master `5787c890a4d0`.
- Spec section 6 has the new "Debut-group absence" bullet, a sub-mod bullet edit and a 074 cite. Appendix B check 23 is reworded and checks 105 and 106 are added. `CONTEXT.md` adds **Debut group** and edits **Absence reason**.
- Surfaced tickets `077-build-debut-group-absence.md` (task, blocked by 074) and `078-submod-later-debut-formes.md` (research).

Left, in order:
1. Run the full three-seat council, starting at round 1. `orchestrator_capabilities` shows that antigravity `gemini-4-neon` and Copilot can both run. Put the ticket plus `git diff origin/wayfinder/all-generations-master...HEAD` in a temporary file in the checkout, and delete it after the round.
2. Fix the problems and re-run, up to round 5.
3. On APPROVE, fill in the report's Audit line and declined problems.
4. Write `## Answer` here, delete this section, run the wf-time close, commit, push, and open a PR against `wayfinder/all-generations-master`.

Read first: this ticket, the report, spec section 6 (`grep -n 'Debut-group absence' spec.md`), and 077 and 078.
