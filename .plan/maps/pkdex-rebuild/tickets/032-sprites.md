---
type: task
blocked_by: [029-core-entities, 042-items]
claimed_by: wfm-pkdex-rebuild-master-1796212438
claimed_at: 2026-12-02T11:55:00Z
assets: [assets/032-sprites-report.md]
---

# Implement sprites

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md section 9, 13.2 (sprites path), 19.2 G2. Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement the sprite model: PokeAPI/sprites tree at the pinned commit as the only source, file stems per (set, variant) under the pkdex vocabulary, derived URLs, sprite-gap listing, item sprites from PokeAPI item rows, build checks 1 to 7, 9 and 10, and a compact on-disk encoding that keeps every file under 1 MB (record the choice in the ticket Answer). Delete the 11.3 MB `sprites.json` and `scripts/utils/sprites.ts` as they are replaced.

Done: sprite data builds, the checks run, no file exceeds 1 MB. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.

## Answer

Sprites are built. `bun run build` writes `data/sprites/{speciesId}.json`: 1,025 files, 5.7 MB in total and 25 KB at most per file. The 11.3 MB `data/sprites.json`, `src/types/sprite.ts`, the old client sprite methods and `SpriteFilter` are deleted.

**Encoding choice.** Each entry is `{stem, sets, stems?}`: the most common stem once, the variants present per set, and only the stems that differ. A file is `{species, formes, appearances}`. `decodeEntry` rebuilds the set, variant and stem map. `tables/sprite-vocabulary.json` (61 sets, 247 key rows, one item folder) holds folder and extension, and `spriteUrl` derives each URL from it. Build checks 1 to 7, 9 and 10 fail the build, and check 8 reports. Items carry a single stem from their PokeAPI rows. `exceptions/sprite-gaps.json` lists 49 formes (45 have an unmatched same-named PokeAPI form row, 4 Ogerpon Tera have no row) and 14 items. Spec 9.5 check 5 ("today four Koraidon and Miraidon rows") is stale. The README still documents the removed `getSprites`; tickets 036 and 037 own it. Tests: 439 pass, `tsc` clean. Audit: single-mode council, approved in round 3 with score 8. Report: [assets/032-sprites-report.md](../assets/032-sprites-report.md).

Timing: wall 14m, active 13m, user 36s, wait 0s, blocked 0s | setup 36s, implement 11m, audit 1m (1 round), fix 49s | tools 123 (7 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 154k | cost $4.55 sonnet-5-5 + $0.02 haiku-5-5
