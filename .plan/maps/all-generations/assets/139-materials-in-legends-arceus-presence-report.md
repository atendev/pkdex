# Ticket 139 decision report: the 26 drop materials in Legends: Arceus

## Decisions

1. **Which source shows the 26 are items in the game.** Options: PKHeX's Legends: Arceus bag list (`PKHeX.Core/Items/ItemStorage8LA.cs`), Serebii's items carried page. Choice: PKHeX. All 26 item numbers are in its `General` array at the pinned commit cd20cbed; the numbers were matched to names through `text_Items_en.txt` (names only, nothing copied). Made by: main thread. Reason: a presence exception accepts a pinned PKHeX statement and not a scraped page, and the list is numbers. Serebii's page says a Pokémon drops them, which was not needed.
2. **Presence value.** Choice: `present`, with no `unobtainable` mark (that mark is `@pkmn`'s label). Made by: main thread.
3. **How the cell is filled.** Options: 26 cited presence exceptions under a `partial` items cell; a new verdict that reads a committed list; a full PKHeX item roster. Choice: the exceptions. `legends-arceus` items goes from `not-in-sources` to `partial` with source `pkhex` (new value of the coverage source list) and an empty scope, so every item with no entry reads `unknown`. Made by: main thread. Reason: this is the existing mechanism for a cited cell and needs no new fetch or pin.
4. **The rest of the bag list.** Choice: not read. Made by: main thread. Reason: the ticket asks for the 26; a full roster needs a committed join from PKHeX item numbers to pkdex ids. Surfaced as a ticket.
5. **`tables/side-game-fields.json`.** Choice: hand edit of the legends-arceus row (`presence.items` from missing to own). Made by: main thread. Reason: the generator needs a full build, and the cached sources are stale for Bulbapedia. The granularity step adds `presence.<kind>` for any cited exception, which is what the edit states. Not verified against a full build.

## Checks

`bun test tests` 1651 pass, 12 skip, 0 fail; `bun run typecheck` clean; `docs:check` ok. A scratch run of the roster builder over the committed coverage and exceptions gives 26 present for legends-arceus and `potion` unknown. No full data build was run.

## Audit

Two seats (claude haiku, gemini-4-neon); gpt skipped, 17 Copilot credits. Two rounds, APPROVE: claude 8, gemini 10.

- Round 1: claude 7 DISAPPROVE, gemini 8 APPROVE.
  - claude, blocking: `docs/limitations.md` still said the 26 are not in the presence list. Fixed.
  - claude, minor: short PKHeX hash in the coverage reason. Fixed.
  - claude, minor: `side-game-fields.json` hand edit unverified against a build. Declined: the granularity step and the generator give exactly this edit, and no full build could run.
  - gemini, minor: no committed `buildRosters` test for a present exception outside a partial scope. Fixed.
  - gemini, minor: the diff file was older than the docs fix. Fixed by round 2.
- Round 2: both APPROVE.
  - claude, minor: the round 2 hunks left out the code files, which were unchanged since round 1. Declined.

## Commit gate

Auto mode under wayfinder-master: committed with no question. No merge.
