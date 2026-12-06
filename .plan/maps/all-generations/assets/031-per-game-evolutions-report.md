# Decision report: Build per game evolutions (ticket 031)

Branch `t3/per-game-evolutions-h3` (forked from `-h2`, which forked from `-h1`). Auto mode, no grilling ticket. Council audit: full three seats, approved in round 2.

## Result

- `versionGroups` is now `recordedIn` and `current` is now `isDefault` on every evolution method. Meaning is unchanged.
- Each chain edge stores `absentIn: [vg]`, the groups where a source says the edge does not exist. It is filled from the Let's Go, BDSP and Legends: Arceus mods (`scripts/build/evolutionMods.ts`, `scripts/build/evolutions.ts`).
- `src/evolutionStatus.ts` holds the shared derivation: `evolutionStatus` (edge status in a group) and `evolutionAt` (status plus each method marked `recorded`). It is exported from `src/exports.ts`.
- Check 60: a mod drops an edge but a PokeAPI method on it is recorded in that group, so the build fails until excused. Check 61: a recorded method names an item, move or ability that is `absent` in that group, so the build fails until excused; an `unknown` reference passes. Both live in `scripts/checks/evolutions.ts` and excuse through `exceptions/history-conflicts.json`.
- `exceptions/evolution-source-errors.json` has the Feebas to Milotic trade tagged BDSP (Meteorite, `held_item_id` 537). It loads through `loadExceptions`, calls `allows` per row (the 055 constraint), and the build fails if the listed row vanishes upstream.
- Five evolution history facts in `tests/golden/history-facts.json`, checked by the new `evolution` kind in `scripts/checks/historyFacts.ts`: Feebas to Milotic (two facts, ORAS and BDSP), Eevee to Leafeon, Pikachu to Alolan Raichu, Pikachu to Raichu. The fixture build gate holds them.
- Tests: `tests/build/evolutionHistory.test.ts` (new), `tests/history/facts.test.ts`, plus updated build, schema and golden tests. 931 tests pass, `tsc` is clean, `bun run release fingerprint --check` passes. Docs: `docs/schema/evolution-chain.md`, `api/pkdex.d.ts`, `CONTEXT.md` terms Absent in and Evolution status.

## Decisions

1. **Edge status order.** Question: how are forme presence and `absentIn` ordered when an end's presence is unknown? Options: (a) spec literal, an unknown end gives `unknown` before mod pruning; (b) a mod drop beats an unknown end. Round 1 shipped (b). All three council seats flagged it as contradicting spec section 7. Choice: (a). Made by the council; implemented by the main thread. Edit in `src/evolutionStatus.ts`, its test and `CONTEXT.md`; `api/pkdex.d.ts` regenerated. Round 2 approved.
2. **Spec row 59 (mechanics key, Champions `not-in-sources`, prevo check).** The claude seat said it was missing from the diff. Rebutted: it is already in the base from the mechanics ticket (`tables/mechanics.json` holds 32 `evolution` entries including the Champions row at line 351; `scripts/checks/mechanics.ts:171` holds `mechanics:evolution-prevo`). This ticket only reads `group.mechanics.evolution`. The claude seat dropped it in round 2.
3. **Mod pruning from `evos` and `prevo`.** A forme the mod does not mention makes no claim. A drop is: the earlier forme's `evos` lacks the later one, or the later forme's `prevo` is another forme. Made by the implementer in earlier threads. Council raised no problem.
4. **Spritzee to Aromatisse Sachet row.** PokeAPI records the Sachet trade in Black and White, where Sachet is absent (Generation VI). Check 61 fires; the row is excused in `exceptions/history-conflicts.json` and ships as recorded. Made by the implementer.
5. **Showdown ID helper.** Mod species IDs use `toID` from `@pkmn/dex` (letters and digits only), not the repo's hyphenated `toId`. Fixes a lint failure. Made by the implementer.
6. **Feebas PokeAPI error.** Not filed and no question to the user, as the master's brief said. It is reported as a Surfaced item citing the exceptions row.
7. **Gap row 67.** Already covers every version group; no edit needed.

## Audit

| Round | Claude | Gemini | GPT | Outcome |
| --- | --- | --- | --- | --- |
| 1 | 5 (DISAPPROVE) | 7 (DISAPPROVE) | 7 (DISAPPROVE) | Status order raised by all three; row 59 raised by Claude |
| 2 | 8 (APPROVE) | 9 (APPROVE) | 10 (APPROVE) | APPROVE |

Declined minor problems: none. Skipped seats: none.

## For the master

- **Build report fact 66 is unconfirmed.** Spec row 66 expects 549 evolutions, 653 methods, 643 with one tag and 53 tagged `scarlet-violet`. Only fixtures were available here, so none of these counts were checked. The master's full-data build must confirm them.
- **More Sachet-style rows are likely.** A full-data build may hit more rows like Spritzee to Aromatisse Sachet that check 61 fails until excused in `exceptions/history-conflicts.json`.
- **Fingerprint.** `manifests/schema-fingerprint.json` was regenerated here and passes `--check`. Regenerate it after merging ticket 054 (schemaVersion 2): `bun run release fingerprint`.
- **Surfaced.** File the Feebas to Milotic BDSP Meteorite error with PokeAPI. The row is `exceptions/evolution-source-errors.json`, key `feebas>milotic|trade|[{"kind":"heldItem","item":"meteorite"}]|brilliant-diamond-shining-pearl`. Its `reason` says "Upstream issue: not filed yet", so update it with the link once filed.
- **Skipped gates (auto mode).** The commit gate question was skipped per the master's brief. Steps 6 and 7 (CI) were skipped; the master runs CI on the merged batch.
