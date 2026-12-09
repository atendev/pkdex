# Decision report: Check the Champions battle formes that read present while their base forme is absent

Date: 2026-12-08. Research ticket, auto-mode. No source code changed.

## Decisions

1. **Which side is wrong for the six species?** Options: battle forme, base forme, neither. Choice: the battle forme. The base rows are explicit `Past`, the battle formes have no row, and none of the six is in the PokeAPI `champions` dex. Made by: main thread.
2. **Is Floette the same case?** Options: base wrong, formes wrong, neither. Choice: neither. `floette-eternal` and `floette-mega` have rows of their own, and `floette-mega` battles from `floette-eternal`. Made by: main thread, overruling the research subagent, which called plain Floette likely wrong.
3. **How should the fix work?** Options: a rule that follows `battleOnly`, ten hand-written exceptions, or nothing. Choice: the rule, left to a task. Exceptions would go stale with the next Champions update. Made by: main thread.
4. **Gap row?** Options: add one or not. Choice: none, since no data is missing. Made by: main thread.

## Audit

Full council. Verdicts and scores are in the runner's final report.

| Seat | Problem | Handling |
|---|---|---|
| claude | The 0.11.2 result rested on an old dataset and an uncited subagent pass (blocking) | fixed: committed `085-scan.ts` and its output |
| claude | Upstream formats-data claim had no citation | fixed: pinned commit and line numbers |
| gpt | The dex claim rested on a cached build | fixed: fetched the dex URL |
| gemini | The proposed rule could promote an `absent` forme (blocking) | fixed: the rule only demotes |
| gemini | List-valued `battleOnly` unhandled; `floette-mega` cited wrongly | fixed |
| claude | Second pass and other-group scan have no output; dex version not in the scan header; no line numbers for the validator; species-level verdicts not printed | declined: the answer rests on the printed scan, the dex version is stated at the top, and species presence is the CONTEXT.md rule |
| claude | Reverse-case formes not checked one by one; the Bulbapedia claim comes from a search summary | declined: both are stated limits and neither changes the answer |

## Timing

See the ticket file.
