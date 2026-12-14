---
type: task
blocked_by: [119]
claimed_by: wfm-all-generations-master-1797223251
assets: []
---

# Add Legends: Z-A move cooldown values

## Question

Legends: Z-A moves have a cooldown and no PP or accuracy. Bulbapedia's List of moves in Pokémon Legends: Z-A gives power, duration, cooldown, wind-up and execution frames, and a range (minimum, maximum and effective) for each move, for the Plus Move variants (ID plus 1000) and the Rogue Mega Evolution variants. Design the smallest field under the move's Z-A history, fill it, and check the power against the za-textport dump. State how the Plus and Rogue variants appear, or that they do not.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.

## Handoff

Branch `t3/za-move-cooldown-values`, SHA in the `wip:` commit. Audit round: 0 (council not yet run). Tag `wfm-all-generations-126-1797223251`. Thread one hit the 150k context limit.

**Done (committed in the wip commit):**
- `scripts/history/zaMoves.ts`: `extractZaMoves` (rows of 10 cells; base rows under 1000 only; keeps num, power, cooldown) and `zaCooldowns` (ships a cooldown only where power equals the za-textport dump's power). Page entry `legends-za-moves` added to `BULBAPEDIA_PAGES`.
- Field `Move.cooldown?: number` (`@source bulbapedia`, `@history`): `src/records.ts`, `scripts/schema/moves.ts`, `MOVE_HISTORY_FIELDS`, `OVERLAY_ONLY_PLACES` (`src/missing.ts`), `mechanicTable.ts`, `scripts/docs/records.ts` and `schema.ts` (bulbapedia as a source tag). The overlay exists only in `legends-za` and `mega-dimension`: a number, else a `no-source` marker (`moveOverlays.ts`).
- Regenerated: `docs/schema/*`, `api/pkdex.d.ts`, `manifests/schema-fingerprint.json`, `tests/golden/moves.json` (`bun run golden --write --fixtures`).
- Docs: ADR 0005 update (ticket 126), limitations, maintaining, LICENSE-DATA, CHANGELOG, gaps.md row. Tests: `tests/history/zaMoves.test.ts`; the page-list test in `bulbapedia.test.ts` updated.
- Live check (scratch): revision 4682830, 340 base rows, dump 340 moves, all numbers match, 0 power conflicts.

**Left, in order:**
1. Run tests per directory (`bun test tests/<dir>`, never all of `tests` at once, it hangs; do not use `pkill -f "bun test"`, it kills your own shell). Passed so far: client 133, docs 17, build and schema 369, history 386 (ciFixture fixed by the golden rewrite). Not yet run: gate (slow, over 280s under load: run it alone), golden, ids, pipeline, presence, release, transform.
2. `bun run typecheck 2>&1 | tail -30`.
3. `tables/side-game-fields.json` is not regenerated (needs a real build). Check whether a test reads it; say in the report that the release build regenerates it.
4. Write the Decisions line and Resolution into this ticket (delete this Handoff section), run the Timing close, write `.plan/maps/all-generations/assets/126-za-move-cooldowns-report.md` (decisions: cooldown-only field, unit not stated, variants not shipped, power gate against the dump, `no-source` for gaps, `@source bulbapedia`).
5. Council audit (up to 5 rounds), commit, push, PR against `wayfinder/all-generations-master`.

**Surfaced:** Add Plus Move and Rogue Mega Evolution variants of Z-A moves | task | -; Add Z-A duration, frame and range columns | task | -.
