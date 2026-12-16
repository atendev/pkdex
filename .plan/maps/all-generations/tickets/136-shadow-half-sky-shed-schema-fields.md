---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1797425899
claimed_at: 2026-12-16T13:05:00Z
assets: [../assets/125-shadow-move-effects-report.md]
---

# Add schema fields for Shadow Half's HP cut, Shadow Sky's weather and Shadow Shed's screen removal

## Question

[Fill the five Shadow move effects from Bulbapedia](./125-shadow-move-effects.md) reads these three effects from Bulbapedia's sentences but the move record has no field to hold them. Add fields for the HP cut, the weather and the screen removal, fill them from the Shadow move page the build already reads, and cover them with tests and schema docs.

## Handoff

Branch `t3/shadow-half-sky-shed-schema-fields`, tag `wfm-all-generations-136-1797425899`. Audit rounds used: 0 (council not yet run). Context hit 151k at the first checkpoint after the build.

**Done (committed as `wip:`):**
- `src/records.ts`: new `HpCut` interface (`target: 'user' | 'all'`, `fraction`, `of: 'current' | 'max'`); `ShadowMove` gains `hpCut`, `weather: { id; turns }`, `removesScreens: MoveId[]`, each `| Missing`. ShadowMove only; its `history` stays `never` (the three moves are XD-only). `scripts/schema/moves.ts` zod matches.
- `scripts/history/bulbapediaShadow.ts`: `ShadowRow` loses `turns`, gains `hpCut`, `weather`, `removesScreens: true`; `readSentence` rules; `readEffectText` + `checkEffectText` hold the page to PokeAPI's effect text (Shed's list comes from PokeAPI); page version 2. Half's `of: 'current'` is the rule's reading, cited to Bulbapedia's own Shadow Half (move) page (no source on the Shadow move page or PokeAPI names the base).
- `scripts/build/shadow.ts`: three fields added to the marker and effect lists; the four unnumbered moves fill them and throw on disagreement; Shadow End keeps `hpCut` and `recoil` markers for tickets 143 and 144.
- `tests/fixtures/pipeline/bulbapedia.json.gz` regenerated for `shadow-moves` only (revision 4371142 unchanged). New tests in `tests/history/bulbapediaShadow.test.ts` and `tests/build/shadow.test.ts` pass (23).

**Left, in order:**
1. `bun test tests` (takes over 2 minutes: run in background and wait) and `bun run typecheck`. Not run since the build change.
2. Regenerate: `bun run api-report`, `manifests/schema-fingerprint.json` (see `scripts/release.ts` and `tests/release/`), `tests/golden/moves.json` (`bun run golden`), run `bun run docs:schema` then `docs:check`. Expect marker-count changes in golden and `tests/pipeline` tests.
3. Docs: `docs/limitations.md` line 176 (drop "have no field", say what is filled and the `of: current` citation), `docs/maintaining.md` lines 112 and 145 (`readSentence` now reads weather and screens, page version 2, PokeAPI text check), `CHANGELOG.md` (additive ShadowMove fields and `HpCut`), `CONTEXT.md` if a term is needed.
4. `deslop` on the diff against `wayfinder/all-generations-master`, then `council-audit` round 1.
5. Decision report to `assets/136-shadow-half-sky-shed-schema-fields-report.md`, `## Answer` in this ticket, run the Timing close, push, open a PR against `wayfinder/all-generations-master`. Delete this section in that commit.

**Open for the report:** ticket 137's note asked for a per-version-group history field. ShadowMove has no history (spec 9.2), so ticket 144 must decide how Colosseum's Shadow Rush differs from XD's. Surface that if the council agrees.

**Read first:** `scripts/history/bulbapediaShadow.ts`, `scripts/build/shadow.ts` (lines 100 to 140), the ShadowMove block of `src/records.ts`.
