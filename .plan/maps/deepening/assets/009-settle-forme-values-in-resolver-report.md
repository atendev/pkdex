# Decision report: Settle forme and species values in the resolver

Implemented by the implementation sub-agent. No user interview. Commit gate skipped as the master's brief says.

| Decision | Options | Choice | By |
| --- | --- | --- | --- |
| Where do table, fill and unsourced values go? | inside the layering loop; a second pass | a second pass, `settleOwn`, so the disagreements come from the unchanged first pass | implementer |
| What do writer unit tests drive? | hand-built settled values; the real readers | `settleOwn` over the readers, so the old writer tests still cover precedence | implementer |
| How does the writer get the snapshot's table values and a new Z-A Mega's yield? | a second result field; scarlet-violet entries | scarlet-violet entries, told apart by source | implementer |
| Table and Z-A species fields | whole row, as before; field by field | field by field, in the ticket's order; built data is the same | implementer |
| Granularity notes for formes and species | derive from sources; keep the existing notes | kept, since the shipped value must not change and only the move ticket asks to derive it | implementer |
| "`@pkmn` and a fill both speak" test | move fill (next ticket); test `fillPlace` | test `fillPlace`, the function every forme and species fill goes through: none of these fields has both today | implementer |
| Z-A hidden-ability flag | ask whether the datamine is loaded; ask the group | ask the group, since the writer no longer reads the datamine | implementer |

## Checks

- Two `--offline` builds on one filled cache, `8eb8e71` against this branch: `data/` and manifests identical; report findings, missing, stale exceptions and history equal. The main checkout's cache fails the unchanged build (five learnset errors), so the cache was a copy of another session's.
- `tsc --noEmit` clean, `bun test tests` 0 fail, `docs:check` passes after `compile`, fingerprint current.
- `deslop` was checked by hand against its list; the skill was not loaded, to stay under the context limit.

## Audit

Single mode (Gemini weekly quota used up, Copilot 17 credits), Claude seat (`haiku`).

- Round 1: DISAPPROVE, 6. Rebutted: the Legends: Arceus yield marker (no layered path sets `evYield`, so only a table can precede it) and the imports in `steps.ts` (other steps use them). Fixed: the forme test now shows the lower layer differs from the snapshot.
- Round 2: APPROVE, 8.

Declined minor problems:
- The Z-A flag branch no longer needs the datamine loaded. The pipeline always loads it.
- The new forme test does not say where `dark` comes from. It is `@pkmn`'s type for Absol, in a place that is not unsourced.
