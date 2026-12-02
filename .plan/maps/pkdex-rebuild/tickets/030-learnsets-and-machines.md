---
type: task
blocked_by: [029-core-entities, 041-moves-and-abilities]
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T10:00:00Z
assets: []
---

# Implement learnsets and machines

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md sections 7, 13.3 (grouping), 19.2 G1. Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement the learn record model per version group (27 groups, PokeAPI methods, `machine` attribute from the `machines` table), owned and borrowed learnsets through `revertsTo`/`changesFrom` with marked borrowed copies, egg and event handling, the mega-row rule, the report-only @pkmn Gen 9 cross-check with its allowlist, and `machines.json`. Remove the old `E`/`R`/`D` decode bug along with the old learnset code.

Done: learnsets build per forme, the machine join and mega-row checks are errors in the validator, the cross-check reports, golden records include a TM learn and a mega. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.

## Handoff

Branch `t3/learnsets-and-machines`, base 2cca9dd, tip = the `wip:` commit after it. Audit round 0 (no council yet, no seat scores). Context-check tag `wfm-pkdex-rebuild-030-1796188013`.

**Done (uncompiled, untested):**
- `scripts/pipeline/sources.ts` LEARNSET_SELECTION and `rawTypes.ts` gained `order`, `enhancement_level`. The refetch is already in this worktree's `.cache/sources` (665,810 rows, all fields). Copy from `/home/aten/.t3/worktrees/pkdex/t3-d004a0d2/.cache/sources` (it also holds the other seeds except natures/types).
- `scripts/schema/learnset.ts` rewritten to spec 13.3: on-disk `{versionGroups:{vg:{method:[entry]}}, borrowedFrom:{vg:[ids]}}`, tuple entries, `encodeLearnEntry`/`decodeLearnsetFile`, `LearnsetRecords` type. `integrity.ts` and `tests/schema/schema.test.ts` fixture updated.
- `scripts/build/learnsets.ts` rewritten: pure `buildLearnsets(input)` (rows→formes, machines, enhancement/duplicate/conflict checks, pointer cycle check, battle-only row match with exceptions key `<forme>:<vg>`, borrowed copies, `learnsetFrom`, findings) plus `checkMachineJoin`. Old E/R/D decode is gone from it.

**Left, in order:**
1. `bunx tsc` (NODE_OPTIONS=--max-old-space-size=12000) and fix `learnsets.ts`.
2. Cross-check module `scripts/build/learnsetCrossCheck.ts`: @pkmn `9L/9M/9E/9R` vs PokeAPI `scarlet-violet` own rows, delta-only formes resolved through `changesFrom`, skip battle-only/borrowing formes, delta kinds only-showdown / only-pokeapi / methods / level, allowlist file `exceptions/learnset-cross-check.json` (keys `forme:move:kind`, wildcard `forme:*:kind`), report findings plus a markdown artifact written by `build.ts` to `.cache/reports/learnset-cross-check.md`.
3. Wire steps (append-only): `species-formes` output `formes` becomes `formesBase`; new `learnsets` step (inputs formesBase, rawLearnsets, rawMachines, moves, items; outputs learnsets, machines, formes, learnsetFindings, learnsetCrossCheck text); delete old `learnsets`/`learnset-supplement` steps; `OUTPUT_FILES.machines='machines.json'`; `stubValidate` adds findings from outputs named `*Findings` and `checkMachineJoin`. Delete `buildLearnsetSupplement`/`mergeLearnsetSupplement` in `supplement.ts`.
4. Exceptions `exceptions/learnset-battle-only-rows.json`: 15 mismatches found by analysis (forme@vg): pinsir-mega@lets-go-pikachu-lets-go-eevee, camerupt-mega@sun-moon and @ultra-sun-ultra-moon, castform-rainy/snowy/sunny @black-2-white-2 and @sun-moon, greninja-ash@scarlet-violet, zygarde-mega@legends-za, mimikyu-busted and mimikyu-busted-totem @sun-moon, necrozma-ultra@ultra-sun-ultra-moon, morpeko-hangry@champions. Generate reasons from the diff. All 467 other battle-only groups match their targets. Spec says the exception "lists the forme"; keying by forme+group is a decision to report.
5. Tests (`tests/build/learnsets.test.ts`, fixtures small), golden records with a TM learn and a mega, real `--offline --only learnsets` run, count borrowed bytes, `git checkout data manifests`.
6. Council audit single-mode, decision report `assets/030-learnsets-and-machines-report.md` (unslop), Timing close, resolution, PR against `wayfinder/pkdex-rebuild-master`.

**Data facts:** all 1,294 PokeAPI pokemon names resolve (1,224 exact, 70 map, 16 drop, minior non-primary merge rows). No duplicate keys. Non-level-up rows carry level 0 (dropped). `order` set on about 41k rows. `enhancement_level` only in legends-za (level-up, reminder) and legends-arceus (level-up). 83 formes have no rows (34 gmax, 38 Arceus/Silvally types, 5 transformation, 6 with none and no pointer).
