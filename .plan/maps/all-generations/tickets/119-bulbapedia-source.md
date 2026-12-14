---
type: task
blocked_by: []
claimed_by:
assets: [../assets/119-bulbapedia-source-report.md]
---

# Add Bulbapedia as a community-compiled source

## Question

The user approved reading Bulbapedia through its API for the data gaps nothing else fills. Add it as a source: an ADR 0005 update (what is read, numbers and rules only, no prose, the CC BY-NC-SA 2.5 license and why facts-only reading is the same approach the GPL sources use, the 5 second crawl delay), an entry in the source manifest and `SOURCE_TRUST` (tier `community-compiled`, updates `manual`, a one-line basis), a fetch helper that sends one request per 5 seconds with a generic client name and caches each page, the fixture build, and a note in `NOTICE`. Add no fills: the tickets that read a page do that.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.

Pages already known to exist (checked 2026-12-14): List of moves in Pokémon Legends: Arceus, List of moves in Pokémon Legends: Z-A, Shadow move, List of Shadow Pokémon, Status condition, Effort level, Grit, Plus Move, List of Pokémon in Pokémon Champions, Sinnoh Route 201 and the other Brilliant Diamond and Shining Pearl route pages, Grand Underground, and the catch rate, friendship, experience type and gender ratio lists.


## Answer

Bulbapedia is a `community-compiled`, `manual` source, read through its MediaWiki API only, one request every 5 seconds, numbers and rules only, with no fill and `BULBAPEDIA_PAGES` empty.

- Helper `scripts/history/bulbapediaSource.ts`: checks robots.txt first (stops if the API is disallowed or the delay asked for is over 5 s), one throttle chain for the whole process, client name `pkdex-data-build`, a prose guard on every extract, a per-page cache of the extract and revision id only (never the wikitext). Wired into sources, steps, build, the fixture build and `trim-fixtures`.
- `bulbapedia` entry in the source manifest (site, API, licence CC-BY-NC-SA-2.5, terms checked 2026-12-14, empty `pages`) and in `SOURCE_TRUST`; the build manifest pins the new source manifest hash. Its `NOTICE` and `meta.json` file hashes are not refreshed by hand (the NOTICE one was already stale before this ticket), so the next CI or release build must refresh them.
- ADR 0005 update (what is read, why facts-only reading matches the GPL sources, the delay), ADR 0006 table, `docs/maintaining.md`, `NOTICE`.
- Tests: 22 in `tests/history/bulbapedia.test.ts`; `bun test tests` 1494 pass, typecheck and `docs:check` clean. Live check 2026-12-14: robots.txt `Crawl-delay: 5` in the `*` group, one `Shadow move` read, nothing kept.
- The request asks for `rvprop=ids|content` (adds the revision id for the pin), a superset of the ticket's `rvprop=content`.

Council: round 2 approved, claude 9, gemini 9 (gpt skipped, Copilot credits 18). Details in [the report](../assets/119-bulbapedia-source-report.md) and [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md).

Timing: wall 13m, active 12m, user 0s, wait 1m, blocked 0s | implement 6m, audit 5m, fix 46s | tools 82 (5 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 155k | cost $3.03 sonnet-5-5 + $0.01 haiku-5-5
