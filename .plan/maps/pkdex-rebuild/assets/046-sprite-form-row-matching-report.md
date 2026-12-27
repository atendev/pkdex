# 046 decision report: match unmatched PokeAPI form rows to formes for sprites

Attempt 2, auto mode. Branch `t3/match-pokeapi-forms-sprites-2`, built from the handoff commit `76d60cc`. The master's council-audit choice was single-mode, so only the Claude seat ran.

## Decisions

### 1. How the 45 formes get sprites

- Question: crosswalk `map` entries can't give sprites to the 45 formes. Each one already resolves by exact name to a non-default `pokemon-form` row, but none has a `pokemon` row. Which model change should fix this?
- Options: (a) amend spec 9.2 so a forme with no `pokemon` row reads sprites from its exactly matched non-default form row. This changes the sprite step and leaves `sourceIds` alone. (b) Put the form row name in `sourceIds.pokeapi`. That breaks the spec 5.4 ID rule.
- Choice: (a).
- Made by: the master authorized reopening spec 9.2 for this ticket only. The grilling subagent (sonnet) accepted the main thread's recommendation.
- Audit: approved in round 1.

### 2. Which rows qualify

- Question: which form rows can a forme read?
- Options: any matched form row, or only an exact-name non-default row.
- Choice: only a primary, non-default row that resolves by exact name, and only when the forme has no `pokemon` row. Default rows and rows matched through a crosswalk entry never qualify. A `pokemon` row that PokeAPI adds later wins automatically.
- Made by: main thread recommended it, and the grilling subagent accepted.

### 3. Guard against borrowing

- Question: how does the build prove a forme shows its own art and not its parent's?
- Options: trust the data, or add a check.
- Choice: add check 11. The build fails when a forme's form-row path equals its parent `pokemon` row's path for the same (set, variant). The check skips a pair when only one side has it. Spec 9.5 now lists check 11 among the checks that fail the build.
- Made by: main thread recommended it, the grilling subagent accepted, and the subagent asked for one-sided pairs to be skipped.

### 4. Data flow

- Question: where does the sprite step find the row?
- Choice: the species step outputs `formeSpriteRows` (forme to `{row, parent}`), and `steps.ts` passes it to the sprite step. The forme record and the schema don't change.
- Made by: main thread. The grilling subagent accepted.

### 5. Gap list

- Choice: drop the 45 forme entries. The list keeps the 4 Ogerpon Tera formes, which have no row, and 14 items. It goes from 63 entries to 18, and `docs/limitations.md` is regenerated.
- Made by: main thread.

### 6. PokeAPI drift fix

- Question: a fresh build failed because the new PokeAPI ability row `special-order` (id 315) has no match.
- Choice: add a crosswalk `drop` like the one for `aura-guard`, and add the row to the ability fixture. The master asked for this in its own commit (`581f575`, `19a3ad3`). The manifests record the new snapshot.
- Made by: implementer, at the master's request.

## Verification

- `bun run build --offline` passes and leaves no diff in the tree. For example, `data/sprites/arceus.json` gives `arceus-bug` the stem `493-bug`, and the Silvally, Genesect, Vivillon, Cherrim, Pichu, Sinistea and Polteageist formes have their own stems.
- `tsc` passes. 557 tests pass and 9 skip. `docs:check` passes.
- Four new sprite tests: reading the form row, the gap without the row, the `pokemon` row winning, and the check 11 error.

## Audit

Council single-mode, Claude seat (haiku). Round 1: APPROVE, score 8. Gemini and GPT seats: n/a.

Rebutted minor problems:

1. The branch diff against `main` is large. The branch targets `wayfinder/pkdex-rebuild-master`, and against that branch the diff is 14 files.
2. The evidence showed the gap-list change only as a key summary. The evidence file listed all 18 remaining keys and all 45 removed keys.
3. The verification results were self-reported. The main thread ran the build, `tsc`, the tests and `docs:check` in this attempt and got the results above.

Declined minor problems: none.
