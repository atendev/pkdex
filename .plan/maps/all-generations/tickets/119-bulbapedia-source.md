---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1797223251
assets: []
---

# Add Bulbapedia as a community-compiled source

## Question

The user approved reading Bulbapedia through its API for the data gaps nothing else fills. Add it as a source: an ADR 0005 update (what is read, numbers and rules only, no prose, the CC BY-NC-SA 2.5 license and why facts-only reading is the same approach the GPL sources use, the 5 second crawl delay), an entry in the source manifest and `SOURCE_TRUST` (tier `community-compiled`, updates `manual`, a one-line basis), a fetch helper that sends one request per 5 seconds with a generic client name and caches each page, the fixture build, and a note in `NOTICE`. Add no fills: the tickets that read a page do that.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.

Pages already known to exist (checked 2026-12-14): List of moves in Pokémon Legends: Arceus, List of moves in Pokémon Legends: Z-A, Shadow move, List of Shadow Pokémon, Status condition, Effort level, Grit, Plus Move, List of Pokémon in Pokémon Champions, Sinnoh Route 201 and the other Brilliant Diamond and Shining Pearl route pages, Grand Underground, and the catch rate, friendship, experience type and gender ratio lists.
