---
type: task
blocked_by: [029-core-entities, 042-items]
claimed_by: wfm-pkdex-rebuild-master-1796212438
claimed_at: 2026-12-02T11:55:00Z
assets: []
---

# Implement sprites

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md section 9, 13.2 (sprites path), 19.2 G2. Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement the sprite model: PokeAPI/sprites tree at the pinned commit as the only source, file stems per (set, variant) under the pkdex vocabulary, derived URLs, sprite-gap listing, item sprites from PokeAPI item rows, build checks 1 to 7, 9 and 10, and a compact on-disk encoding that keeps every file under 1 MB (record the choice in the ticket Answer). Delete the 11.3 MB `sprites.json` and `scripts/utils/sprites.ts` as they are replaced.

Done: sprite data builds, the checks run, no file exceeds 1 MB. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.

## Handoff

Branch `t3/sprites-pipeline-032-h2` (from `c6bd46b`, the old branch is held by another worktree). Last council round: 0 (no audit yet). Context hit 138k in thread 2. Tag `wfm-pkdex-rebuild-032-1796212438`. Worktree has `bun install` done and `.cache` copied. Keep reads lean; never print big JSON.

**Done and committed (wip):**
- `scripts/build/sprites.ts` rewritten: `transformSprites` (checks 1-7, 9, 10, check 8 reports), `attachItemSprites`, `encodeEntry`/`decodeEntry`, `spriteUrl`, `SpriteVocabularySchema`. `scripts/schema/sprite.ts` has `SpriteEntrySchema` (`{stem, sets, stems?}`), file = `{species, formes, appearances}`.
- `steps.ts`: items step (inputs rawItemSprites, rawSpriteTree; outputs items, itemSpriteFindings) and sprites step wired; `OUTPUT_FILES.sprites='sprites/'`; `build.ts` expands a dir output to `sprites/{id}.json`. `exceptions/sprite-gaps.json`: 49 formes (45 have an unmatched same-named PokeAPI form row, 4 Ogerpon Tera have none) + 14 items.
- Deleted `data/sprites.json`, `src/types/sprite.ts`, legacy client sprite methods, `SpriteFilter`. `tables/sprite-vocabulary.json` has `item` folder/ext.
- `bun run build` passes: 1025 files in `data/sprites/` (5.7 MB, max 25 KB each). Tests 420 pass. `tsc` was clean.

**Left, in order:**
1. DO NOT commit `data/` outputs or `manifests/` (build rewrites tracked data files; run `git checkout -- data manifests` after any full build, then `git rm`-style deletion of sprites.json stays). Stage explicit paths only.
2. Add `tests/build/sprites.test.ts`: fixtures for each check (1 to 7, 9, 10), encode/decode round trip, `spriteUrl`, item attach.
3. Re-run `NODE_OPTIONS=--max-old-space-size=12000 npx tsc --noEmit -p tsconfig.json` and the `bun test` line from package.json.
4. CONTEXT.md only if a term changes (likely no). README still documents removed `getSprites`; leave and mention in report.
5. Council audit single-mode, then report `assets/032-sprites-report.md` (unslop), ticket Answer with encoding choice, timing close, Decisions line, push, PR to `wayfinder/pkdex-rebuild-master`.

**Notes for report:** Spec check 5 says "today four Koraidon and Miraidon form rows"; real gaps today are the 49 formes and 14 items above (stale text, not a blocker). Surface a ticket: match the 45 unmatched form rows (Arceus, Silvally, Genesect, Vivillon fancy, etc.) to their formes so they get sprites and leave the gap list.
