# Decision report: Locations scope

Ticket: [011-locations-scope](../tickets/011-locations-scope.md). Grilling ticket, resolved in auto mode on 2026-12-01.

## How it was run

- Mode: wayfinder-runner auto mode as a child of wayfinder-master. Nobody interviewed the user. The main thread ran `grilling` and `domain-modeling`, wrote each question with options and a recommendation, and sent them to one grilling subagent (Sonnet). That subagent made the decisions over three rounds.
- Audit: `council-audit` in single mode, with one Claude seat (Haiku). Round 1 returned APPROVE 8 with two minor problems. Round 2 returned APPROVE 8 with one minor problem. The Gemini and GPT seats were skipped because the user asked for single mode.
- Gates skipped by the brief: the step 5 commit question (the brief says commit every time), and CI in steps 6 and 7 (the master runs CI on the merged batch). The Jev audit was skipped because the parent session ran it.
- Facts checked live against `graphql.pokeapi.co/v1beta2` on 2026-12-01 by the main thread. PokeAPI has 1,104 locations, and 91 of them have no region. It has 1,541 location areas, and 1,434 of them have encounter rows. Every other figure comes from the [002 PokeAPI coverage asset](./002-pokeapi-coverage.md), section 3, and from [review note 02](./review/02-ingestion-secondary.md).

## Decisions

Each entry gives the question, the options, the choice, and who made it. "Grilling subagent" means the subagent accepted or picked the option. "Main thread" means the main thread wrote the question and recommendation.

### Round 1

**Q1. Scope.** Options: (a) ship every version with PokeAPI encounter rows and state the gaps, (b) drop locations and encounters, (c) ship places only and defer encounters until Gen 9 data exists. Choice: (a). Encounters are facts about a game, not per-gen values, so the Gen 9 snapshot rule doesn't conflict with them. Dropping them would throw away 117,585 rows from the only licensed source. New upstream data arrives with the next build. Made by the grilling subagent, on the main thread's recommendation.

**Q2. Which locations exist.** Options: (a) every PokeAPI location as a gazetteer, (b) only locations with encounters. Choice: (a). Evolution conditions such as Magnezone at Mt. Coronet need their location to resolve, and Paldea and Hisui places need ids before their encounter data exists. Made by the grilling subagent.

**Q3. Gap filling.** Options: (a) PokeAPI only, with contributors pointed upstream, (b) add datamines, Serebii or hand curation. Choice: (a). The map's source policy names PokeAPI for game data. A second source brings the licensing problem that got Bulbapedia dropped, and it doubles the reconciliation work. Made by the grilling subagent.

**Q4. Entity shape.** Options: (a) keep encounters nested in locations and areas, (b) separate Location, Location area and Encounter entities, one version per encounter. Choice: (b). Lookups by area and by species both need to be cheap, and one version per encounter fixes the double counting the review found (F-21). Nesting and indexes go to the distribution ticket. Made by the grilling subagent. The subagent also added that rates get summed per version, which became Q9.

The subagent then raised six missing questions. The main thread folded them into round 2.

### Round 2

**Q5. Coverage record.** Options: states `none | partial | complete` or `none | partial | present`, at version or location granularity. Choice: `none | partial | present` per game version, with gap notes that cite upstream issues or pull requests. `none` is derived from zero rows. `partial` comes from a small curated file. Cross-game gaps (trades #1451, single-encounter pokemon #695) mean no game can honestly be called complete. Curating coverage for about 1,500 areas by hand isn't practical. Made by the grilling subagent.

**Q6. "No data" against "not found here".** Options: (a) a three-way contract carried by the lookup, (b) a README note only. Choice: (a). For each version a lookup covers, it reports the coverage status. `none` means no data. `present` with no rows means not found in that game per PokeAPI. `partial` with no rows means not listed and possibly a gap. A README coverage table is generated from the same record. The return shape goes to the client API contract ticket. The subagent rejected (b) because it leaves empty lists ambiguous. Made by the grilling subagent.

**Q7. Methods and conditions.** Options: (a) PokeAPI slugs verbatim as build-generated unions, (b) slugs plus a coarse category, (c) a hand-written enum that fails on unmapped values. Choice: (a). No `other` bucket, and encounters with different condition sets never merge. Nothing in the sources supports a coarse category, and one can be added later without a break. The subagent added a check that new upstream slugs show up as a diff. Made by the grilling subagent.

**Q8. Version duplication.** Options: (a) one row per version, (b) rows per version group with overrides. Choice: (a). PokeAPI stores rows per version, Sword and Shield rows already differ, and (b) would make every consumer apply a merge rule. Size goes to the distribution ticket. Made by the grilling subagent.

**Q9. Encounter identity and rate.** Options: one encounter per (area, version, forme, method, condition set, level range) with summed rarity, or one row per raw slot. Choice: the summed key, which fixes the Goldeen case of 17 + 17 = 34. The subagent added two things: sort the condition set before keying, and check rate totals. Made by the grilling subagent.

**Q10. References.** Choice: the PokeAPI pokemon to forme mapping must be total, and an unmapped slug fails the build. Evolution `location` resolves to a gazetteer id. Both are requirements handed to the domain model, ID scheme and evolution model tickets. Made by the grilling subagent.

**Q11. `Location.games[]`.** Options: (a) drop it, (b) keep it as "versions with data here", (c) keep it as "versions where the place exists". Choice: (a). PokeAPI doesn't record (c) reliably. Dropping the field leaves coverage in one place, which removes the ambiguity the subagent raised. `region` is nullable. Made by the grilling subagent.

### Round 3

**Q12. Rate-total check.** The main thread pushed back on the subagent's round 2 suggestion to fail the build when rates in a group pass 100. Swarm, radio and time conditions replace slots, so valid data can pass 100. Choice: a build warning that lists the groups, not a gate. Accepted by the grilling subagent.

**Q13. Other encounter fields.** Choice: an encounter carries only its key fields and the summed rate. There are no raw slot ids, because they are upstream internals that change. There is no max-chance field, because a consumer can compute it. Held items belong to the pokemon, so they go to the field inventory fog with the SwSh gap #1697. Accepted by the grilling subagent.

**Q14. Area ids and names.** Options: a fallback name for unnamed areas, or leave them nameless. Choice: slug ids from PokeAPI names, never numeric ids. An unnamed area takes its parent location's English name, because otherwise every consumer would write that same fallback. Stability across upstream renames goes to the ID scheme ticket. Accepted by the grilling subagent.

**Q15. Gifts, statics, trades.** Choice: the scope claim is "every encounter PokeAPI lists". Trades and single-encounter pokemon are dataset-wide gap notes, and nobody curates to fill them. Accepted by the grilling subagent.

**Q16. Mirror versions.** Choice: Japanese Red/Green/Blue, Colosseum, XD and Let's Go are each their own version. The Game entity needs an id for every version with encounter rows, and the build fails otherwise. That requirement goes to the domain model and ID scheme tickets. Accepted by the grilling subagent.

**Q17. Stale curated coverage.** Choice: each build prints per-version row-count deltas against the previous snapshot. A `partial` version whose count changes is flagged for review. A `none` version that gains rows fails the build. Changes to `partial` and `present` versions aren't gated, because upstream adds data every week. Accepted by the grilling subagent.

The subagent reported no further questions after round 3.

## Glossary

The main thread created `CONTEXT.md` at the repo root with a Locations section. It defines location, location area, encounter, encounter method, encounter condition, encounter coverage and coverage gap. The domain model ticket runs in parallel and will probably create `CONTEXT.md` too. When the branches merge, keep both sections.

## Audit

| Round | Verdict | Score | Problems |
| --- | --- | --- | --- |
| 1 | APPROVE | 8 | 2 minor |
| 2 | APPROVE | 8 | 1 minor |

Round 1 problems:

1. Minor. ORAS was marked `partial` but cited no upstream issue. Fixed: a gap note can now cite an issue or a pull request. ORAS cites its row count and pull requests #1542 and #1732, and the note says no open issue tracks the rest.
2. Minor. The linked decision report wasn't in the diff. Rebutted: this report is written after approval and committed with the answer. The round 2 seat dropped the problem.

Round 2 problem, declined:

1. Minor. The ORAS row counts, the reading of #1542 and #1732, the "no open issue" claim and the #1454 description stand on the author's word. Declined because each one comes from the [002 asset](./002-pokeapi-coverage.md), section 3. That section has the row table, the ORAS note and the list of open issues, and the ticket's question already links it. The seat could read only the diff.

## Surfaced tickets

None. The cross-ticket requirements in the Answer go to tickets that already exist: domain model, ID scheme, evolution model, pipeline and validation, distribution shape, client API contract, and the field inventory fog.
