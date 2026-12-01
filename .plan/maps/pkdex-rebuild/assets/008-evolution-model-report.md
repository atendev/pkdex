# Evolution model: decision report

Ticket: [Evolution model](../tickets/008-evolution-model.md). This was a grilling ticket resolved in auto mode. The main thread wrote two rounds of questions with options and a recommendation for each. A Sonnet grilling subagent answered them. A single-seat council (Claude, Haiku) audited the result. The Gemini and GPT seats were not run.

Evidence: all 702 rows of PokeAPI's GraphQL `pokemonevolution` table, fetched 2026-12-01, plus the review files [02-ingestion-secondary.md](./review/02-ingestion-secondary.md) (F-02 to F-05) and [03-data-accuracy.md](./review/03-data-accuracy.md) (B5, B7, I1, O7).

## Decisions

| # | Question | Options | Choice | Made by |
|---|---|---|---|---|
| 1 | Record shape | chain record with a flat edge list; nested tree per species; edges only | Chain record with a flat list of Evolutions, keyed by the root species' ID | Main thread recommended, subagent accepted |
| 2 | Edge endpoints | forme plus optional appearance; species with forme only when non-default; species only | Forme plus optional appearance. A row with no required form means the default forme | Recommended, accepted |
| 3 | Omitted appearance | "any" plus a default-appearance entry; omitted means base look plus a wildcard; drop appearances | Omitted means "any" on the from side and "not decided" on the to side. Formes with appearances get a default appearance | Recommended, accepted |
| 4 | Composability | OR of methods, each an event plus AND-ed tagged conditions; flat optional bag; boolean expression tree | OR of methods with AND-ed tagged conditions. PokeAPI's `condition_expression` is parsed into typed conditions | Recommended, accepted |
| 5 | Name for the event | "evolution event" and "evolution method"; reuse "trigger"; rename 004's term | Evolution event and evolution method. "Trigger" stays with forme changes | Recommended, accepted |
| 6 | Which rows ship | defaults only; every row with version group and `current`; every row with version group only | Every row, tagged with version groups and `current` | Recommended, accepted |
| 7 | Free text | none; @pkmn `evoCondition` prose; free description per method | None. @pkmn prose is a build-time cross-check only | Recommended, accepted |
| 8 | References | canonical IDs that fail the build when unresolved; PokeAPI numbers; display names | Canonical IDs. The ID format is left to the ID scheme ticket. The subagent added that `rockruff-own-tempo` must resolve through 004's form table | Recommended, accepted with addition |
| 9 | Megas and other forme changes | not evolutions | Confirmed | Recommended, accepted |
| 10 | Evolution with no current method | fail unless listed as an exception; warn; ship silently | Fail unless listed. The subagent first proposed warn-only for a "Weavile glitch". The main thread showed it was a null-versus-default form id that normalisation removes | Recommended, accepted after correction |
| 11 | Event vocabulary | PokeAPI's 17 triggers as a closed enum; a pkdex taxonomy | PokeAPI's vocabulary, as Locations did for encounter methods | Recommended, accepted |
| 12 | Item used | `useItem` condition; event payload | `useItem` condition, exactly one per use-item method | Recommended, accepted |
| 13 | Condition catalogue | proposed closed set of 32 kinds | Accepted. The subagent added an event-to-condition matrix, complementary `individualChance` percents, and `heldItem` on trades | Recommended, accepted with additions |
| 14 | Values PokeAPI lacks | pkdex table with sources; implied by event name; wait for upstream | pkdex table, plus an upstream report. Widened in audit round 1 to cover every event | Recommended, accepted, changed in audit |
| 15 | Rows recorded for several version groups | merge identical methods into a `versionGroups` set; one method per row | Merge | Recommended, accepted |
| 16 | Generation overlays on evolutions | none; overlays like other entities | None. Version-group tags already carry the fact | Recommended, accepted |
| 17 | Pointers | every species in one chain, `evolutionChain` on Species, no copies on formes; optional pointer; copies on formes | Every species in one chain, no copies | Recommended, accepted |
| 18 | Incense babies | chain field; species breeding field; drop | Chain field `babyTriggerItem`, checked against the nine known babies | Recommended, accepted |
| 19 | @pkmn cross-check | fail on mismatch unless listed; warn; none | Fail unless listed | Recommended, accepted |

## Audit

Single mode, Claude seat on Haiku. The Gemini and GPT seats show `-`.

Round 1 returned DISAPPROVE with a score of 7 and one blocking problem. The tower events were in the event enum but had no rule, so the "missing table entry fails the build" rule would have failed on them. The fix turned the constants table into an implied-conditions table keyed by every event, most entries empty, with the four count values spelled out. The main thread fixed five minor problems:
- 004's form table gains a third outcome, a condition.
- The answer now says version-group tags are shipped as recorded and are not per-game fidelity.
- It now says outright that Espeon and Umbreon differ by time of day.
- Mothim now carries its male-only gender condition.
- Every condition now shows its value shape.

The main thread rebutted one minor problem. The decision report could not be in the diff, because the runner writes it after approval.

Round 2 returned APPROVE with a score of 8 and one minor problem. The Espeon and Umbreon claim had no cited row. The main thread fixed it after approval by citing PokeAPI's two gold-silver rows (friendship 160, day for Espeon, night for Umbreon). No minor problems were declined.

## Assumptions and open edges

- The ID scheme ticket is deciding in parallel. This answer assumes only that every referenced entity has a stable string ID.
- Item data (still unmapped) must include every evolution item: Peat Block, Linking Cord, Gimmighoul Coin and the Alcremie sweets.
- The nine-incense-baby check and the rock table (Leafeon moss, Glaceon ice) are small pkdex-owned tables. The pipeline and validation ticket owns where they live.
