# 018 Item data scope: decision report

Auto mode, child of wayfinder-master. The main thread measured the sources, wrote two grilling rounds and drafted the Answer. A Sonnet grilling subagent answered every question. A single-mode council (Claude seat, Haiku) audited the result: DISAPPROVE 6 in round 1, APPROVE 8 in round 2, APPROVE 9 in round 3. Details and evidence are in the [grilling log](./018-item-data-scope-grilling.md). The census script is in [018-item-data-scope-scripts/](./018-item-data-scope-scripts/).

## Decisions

| # | Question | Options | Choice | Made by |
|---|---|---|---|---|
| 1 | Which items get a record? | every PokeAPI row plus every @pkmn item; @pkmn plus referenced items; all minus `unused` | Every PokeAPI row and every non-CAP @pkmn item, 2,241 records | main thread, accepted by grilling subagent |
| 2 | Item IDs | the Canonical ID scheme as written; keep PokeAPI names for renames | ID scheme as written. 32 crosswalk rows: 29 Z-crystal `--held` rows, Leek, Pretty Feather, and a merge for the duplicate Roseli Berry row | main thread; the duplicate came from council round 1 |
| 3 | Category scheme | PokeAPI category and pocket verbatim; plus an override table; a pkdex enum; today's enum | PokeAPI verbatim, closed sets generated from the snapshot, no override table | main thread, refined by grilling subagent (cited reasons in the 19-row table) |
| 4 | Field sources | the proposed list; plus raw @pkmn flags | The proposed list: @pkmn for name, effect, fling, natural gift, type and users; PokeAPI for category, pocket and attributes; `num` and prices dropped | main thread; grilling subagent required predicates for absent fields |
| 5 | Availability on PokeAPI-only items | @pkmn items only; derive from PokeAPI; all `standard` | @pkmn items only. Absent means "not classified by @pkmn", never `standard` | main thread, wording from grilling subagent |
| 6 | Battle links | item-owned facts only; also reverse links | `type` and `users` only. Reverse links stay on formes | main thread, accepted |
| 7 | Item sprites | gap list; fail on a missing PokeAPI sprite | Gap list, same as formes. itemMap.ts and item-sprites.json go | main thread, accepted |
| 8 | Reference checks | every item reference | Every item reference, plus item `users`, `type`, `category` and `pocket` | main thread, extended by grilling subagent |
| R2-1 | `introducedIn` fallback | game indices then exceptions; flavor-text version group | Game indices, then two exceptions entries (Oak's Parcel, Hopo Berry) | main thread, accepted |
| R2-2 | Machine items | plain records; carry their move | Plain records. The move stays in `machines.json`, and every machine item must appear there | main thread, check added by grilling subagent |
| R2-3 | `pocket` | store it with a check; store only `category` | Store it. The check guards the transform step | main thread, accepted |
| R2-4 | Absence rules | predicate per conditional field | `effect` absent only on PokeAPI-only rows with no English effect text. `fling`, `naturalGift`, `type`, `users` and `availability` are conditional | grilling subagent |
| R2-5 | Duplicate guard | the @pkmn-only table checked both ways; a crosswalk count | The table, checked both ways | main thread, both-ways check from grilling subagent |

The Answer also gives `fling` @pkmn's own shape, `{power, status?, volatileStatus?}`, in place of the log's `{power, effect?}`. The main thread made that change while drafting, and the council accepted it.

## Audit

- Round 1, DISAPPROVE 6. The counts didn't reconcile, which led to the duplicate `roseli-berry` row and the corrected totals (2,241 records, 1,661 PokeAPI-only). The council also flagged a dead link to this report. The main thread rebutted it, because the runner writes this report after approval and commits it with the Answer. The other fixes: the effect source stated as settled, the `pocket` check's purpose, the log's `fling` shape, the 7% gap against the 2,100 estimate, and the BSD-3 citation.
- Round 2, APPROVE 8. The seat found one minor arithmetic slip in the log, and the main thread fixed it.
- Round 3, APPROVE 9, no problems.
- Declined minor problems: none.

## Assumptions left to other tickets

- Tag sources decides item tags, from `category`, `attributes` or @pkmn fields.
- Copyrighted content decides whether item flavor text ships. If it rules that @pkmn effect lines that repeat game text can't ship, those lines leave the output. The effect source stays the same.

## Surfaced tickets

None. Removing `itemMap.ts`, `item-sprites.json` and `itemTags.ts` is implementation work that follows the spec.
