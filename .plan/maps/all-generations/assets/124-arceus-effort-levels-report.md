# Ticket 124 report: Legends: Arceus effort level rules

Audit: APPROVE at round 3 (auto, two-seat: claude 8, gemini 9, gpt skipped because Copilot credits were 18, at or under 20). Three minor problems declined.

## Decisions

1. **Table or schema record?** Options: a table in `tables/` with a doc page, or a schema record. Chosen: a schema record, `effort-levels.json` (`EffortLevelRules`, `dex.effortLevels`). By the implementer. Reason: the data is a small set of rules (starting level by IV, Grit bands, multiplier per level) with typed fields and cross-checks, not rows of species. Audit: accepted in all rounds.
2. **Ship the stat formula?** Options: a field, or documentation only. Chosen: documentation only (`docs/limitations.md`, `EffortLevelRules` JSDoc). By the implementer. Reason: pkdex ships base stats and no calculated stats, so a formula field would have nothing to compute on. The formula states the Arceus base formulas for HP and the other stats, then the bonus `round((sqrt(base) * multiplier + level) / 2.5)`.
3. **Higher-tier check.** Options: trust Bulbapedia alone, or cross-check against PKHeX. Chosen: cross-check against PKHeX `IGanbaru.cs` at the pinned commit (multiplier, IV thresholds, highest level); the build fails if they differ. The Grit bands have no higher tier (PKHeX holds no item band), so the two Bulbapedia pages are checked against each other and the record says `community-compiled` with no higher-tier check. By the implementer; council seats accepted.
4. **Formula versus `PA8.cs`.** The ticket asked to check the formula against PKHeX's Arceus stat code. Done by hand against `GetGanbaruStat`, `GetStatHp` and `GetStat` at the pinned commit. Round 1 and round 2 (claude) raised it as unverified. Fixed by recording the lines, the pinned commit and the blob hashes in `.plan/maps/all-generations/assets/124-pkhex-effort-formula-check.md`, and by running `decodeGanbaru` on the real `IGanbaru.cs`. The extractor guards only the page's bonus fraction and its `+ ELB` term, and the docs say so. No code is kept (ADR 0005).
5. **Grit items as drop materials.** `buildEffortLevels` takes the set of drop materials from `tables/serebii-names.json`, because a Grit item may also be a drop. The real item set has none.
6. **Wrong claims in the docs.** Checked batch E against the page: the Grit bands (Serebii's overlap at 20 and the bands) and the claim that other games have no effort values were wrong and are fixed. Other games keep their own training values; `evYield` for Legends: Arceus stays `no-source`.
7. **Source access.** Bulbapedia through its API only, one request per 5 seconds from one process, client name `pkdex-data-build`, `robots.txt` read first, each page cached on its own. Numbers only.

## Audit rounds

- Round 1 (claude 6, gemini 7, DISAPPROVE): blocking problems were the unverified PKHeX claim (rebutted, then evidenced), the JSDoc "usual formula" wording and a docs line saying other games have no effort values (both fixed). Minor: wrong `@source` path and docs overstating the extractor guard (both fixed).
- Round 2 (claude 6, gemini 9): claude kept the PKHeX claim as blocking because no artifact held the check. Fixed with the evidence note.
- Round 3 (claude 8, gemini 9): APPROVE.

## Minor problems declined (one seat each)

- The evidence note rests on the author's own transcription and cannot be re-run from the repo: the file is GPL code and is not kept; the note names the commit and the blob hashes so anyone can re-run it.
- "All three were wrong" for Serebii's claims has no recorded recheck of Serebii: the docs state the Bulbapedia evidence, which is the source of record for this ticket.
- The Grit `@source bulbapedia` has no `@crosscheck` and the schema does not repeat the no-higher-tier caveat: `limitations.md` and ADR 0005 say so.

## Skipped gates

Confirmation gates were skipped under the auto-mode override. The commit gate was answered by the master's brief (commit with no question). CI was not run: the master runs CI on the merged batch. `build-manifest.json` is stale by design (ticket 130). `docs:check` fails here only because `dist/` needs `data/`.

## Checks

`bun run typecheck` clean. `bun test tests`: 1583 tests, 0 fail.
