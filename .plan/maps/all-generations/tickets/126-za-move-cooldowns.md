---
type: task
blocked_by: [119]
claimed_by: wfm-all-generations-master-1797223251
assets: [../assets/126-za-move-cooldowns-report.md]
---

# Add Legends: Z-A move cooldown values

## Question

Legends: Z-A moves have a cooldown and no PP or accuracy. Bulbapedia's List of moves in Pokémon Legends: Z-A gives power, duration, cooldown, wind-up and execution frames, and a range (minimum, maximum and effective) for each move, for the Plus Move variants (ID plus 1000) and the Rogue Mega Evolution variants. Design the smallest field under the move's Z-A history, fill it, and check the power against the za-textport dump. State how the Plus and Rogue variants appear, or that they do not.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.

## Answer

A Z-A move's cooldown ships as `Move.cooldown?: number`, a `@history` field with no snapshot value. It exists only in the `legends-za` and `mega-dimension` overlays: the page's number, else a `no-source` marker. The page states no unit, so the field says none.

- `scripts/history/zaMoves.ts` reads Bulbapedia's `List of moves in Pokémon Legends: Z-A` (API, page id `legends-za-moves`) and keeps three numbers per base row (move number under 1000, power, cooldown). `zaCooldowns` ships a cooldown only where the page power equals the za-textport dump's power for the same move number. A move the dump lacks ships none. The cooldown has no higher-tier check (the dump has no cooldown column), and the docs say so.
- Live read: revision 4682830, 340 base rows, 340 dump moves, all numbers match, 0 power conflicts.
- Plus Move (ID plus 1000) and Rogue Mega Evolution variants do not appear: their rows are not read. Duration, frames and range are not shipped. Both are gaps rows and surfaced tasks.
- Field and docs: `src/records.ts`, `scripts/schema/moves.ts`, `MOVE_HISTORY_FIELDS`, `OVERLAY_ONLY_PLACES`, schema docs (`bulbapedia` source tag), `docs/schema/*`, `api/pkdex.d.ts`, schema fingerprint, `tests/golden/moves.json`, ADR 0005 update (ticket 126), limitations, maintaining, `LICENSE-DATA`, CHANGELOG, gaps row.
- `tables/side-game-fields.json` is not regenerated: it needs a real build's `version-groups.json` and missing counts, so the release build regenerates it (it will add `move.cooldown`).
- Tests: `tests/history/zaMoves.test.ts` added, the Bulbapedia page-list test updated. All test directories pass (gate 91, history 386, build and schema 369, pipeline 168, client 133, presence 107, release 98 with 1 skip, ids 57, transform 87, docs 17). `tsc` clean.

Surfaced: Add Plus Move and Rogue Mega Evolution variants of Z-A moves; Add Z-A duration, frame and range columns.

Council: round 1 approved, claude 8, gemini 8 (gpt skipped, Copilot credits 18). Six minor problems declined. Report: [the report](../assets/126-za-move-cooldowns-report.md).

Timing: wall 20m, active 18m, user 0s, wait 1m, blocked 0s | implement 15m, audit 3m (1 round) | tools 135 (4 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 157k | cost $4.11 sonnet-5-5 + $0.01 haiku-5-5
