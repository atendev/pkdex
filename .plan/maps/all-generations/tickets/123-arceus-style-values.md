---
type: task
blocked_by: [121]
claimed_by: wfm-all-generations-master-1797223251
assets: []
---

# Fill Legends: Arceus Agile and Strong style values

## Question

The schema has no style dimension, so the Agile and Strong power, accuracy and speed values of Legends: Arceus moves have no place. Bulbapedia's List of moves in Pokémon Legends: Arceus and Serebii's move mastery page give Standard, Agile and Strong power and the accuracy of Strong. Design the smallest field (a per-style value under the move's Arceus history), add it, fill it, and check Bulbapedia's Standard values against the shipped Arceus power and accuracy (Serebii and PKHeX) on every move.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.

## Handoff

Branch t3/fill-legends-arceus-styles. Context limit hit (151k) at audit round 0; no council run yet. Usage limit is waived by the user for this run.

Design chosen: `Move.styles?: MoveStyles` (`{agile?: {power}, strong?: {power?, accuracy: number|'always'}}`), `@source bulbapedia > serebii`, only in the `legends-arceus` overlay; no-source marker where sources disagree; absent where the move has no style value. Speed values (Serebii Speed Value tables) NOT shipped: surface a follow-up ticket (speed/target speed, signed offsets, single source).

Done (uncommitted-then-wip-committed in this handoff commit):
- scripts/history/arceusStyles.ts: types, `readStyles` rule (Bulbapedia std power and std/agile accuracy must equal the shipped Serebii/PKHeX values; Serebii agile/strong power and strong accuracy must equal Bulbapedia; strong acc 0 skipped; dash = always).
- bulbapediaSource.ts: `extractArceusMoves` now returns `ArceusMoveRow` (adds `power[3]`, `accuracy[2]`), page version 2.
- serebiiSource.ts: `parseMasteryStyles`, `fetchSerebiiStyles`, cache entry `styles` (separate, only when `!deps.fetchSerebii` or `deps.fetchStyles`), `SerebiiData.arceus.styles?`. serebii.ts: `styleRow(id)`.
- moveOverlays.ts: `arceusStyles()` and the `styles` field in MOVE_HISTORY_FIELDS, handled for SEREBII_GROUP only.
- src/records.ts: `MoveStyles` and `Move.styles`.

Left, in order:
1. scripts/schema/moves.ts (`styles` zod, strict), mechanicTable.ts (`Move.styles` none), src/missing.ts Move list, scripts/docs/schema.ts if needed; run `bun run typecheck`.
2. Regenerate: `bun run generate`, `docs:schema`, `api-report`, `golden`, schema-fingerprint; fix tests that count fields (tests/history/bulbapedia.test.ts page list, fixtures have no arceus page so golden barely changes).
3. Tests: tests/history/arceusStyles.test.ts (readStyles cases: Fire Punch 75/60/90 acc 100/100; Poison Powder status strong acc 80->100; Swift never-miss; Swords Dance none; Struggle; conflicts), parseMasteryStyles, extractArceusMoves cells, overlay marker. Add 'bulbapedia' fixture cannot hold the Arceus page (leave).
4. Real-data check: fetch cache not in worktree. Earlier hand check (Bulbapedia rev 4682828 vs Serebii mastery page, 177 of 177 moves joined): the only differences are never-miss (Bulbapedia dash, Serebii 101), status moves (Serebii has no Power & Accuracy table, so strong accuracy of 8 status moves is Bulbapedia only: Poison Powder, Stun Spore, Sleep Powder, Thunder Wave, Hypnosis, Poison Gas, Spore, Dark Void, Baby-Doll Eyes), Struggle strong acc 0. So 0 power conflicts. Re-run through the real builder with a local `.cache/sources` (copy from /home/aten/projects/pkdex/.cache/sources, read only) and fetch Bulbapedia at one request per 5 s (robots first) and Serebii styles once, to count shipped and no-source moves.
5. Docs: docs/limitations.md (line 108 and 210 still say styles open: replace, and note speed not shipped, status-move strong accuracy has no cross-check), docs/maintaining.md line 145, ADR 0005 update, CHANGELOG, LICENSE-DATA, gaps.md row for speed if wanted.
6. Council audit round 1 (council-audit skill), fix up to five rounds; write report .plan/maps/all-generations/assets/123-arceus-style-values-report.md; commit, push no force, PR against wayfinder/all-generations-master; Timing close; resolution in ticket; return DONE with Decisions line and surfaced ticket (Arceus style speed values).

Read first: scripts/history/arceusStyles.ts, this ticket, scripts/history/moveOverlays.ts (arceusStyles and field loop), git show 58bae7f --stat (the Z-A cooldown wiring, the closest precedent).
