---
type: task
blocked_by: [119]
claimed_by: wfm-all-generations-master-1797223251
assets: []
---

# Add the Legends: Arceus effort level rules

## Question

Legends: Arceus uses effort levels, not effort values. Bulbapedia's Effort level and Grit pages give the rules: the starting level comes from the IV (31 gives 3, 26 to 30 gives 2, 20 to 25 gives 1, below 20 gives 0), the Grit items raise it (Grit Dust 0 to 2, Grit Gravel 3 to 5, Grit Pebble 6 to 8, Grit Rock 9), and the multiplier table (0, 2, 3, 4, 7, 8, 9, 14, 15, 16, 25) feeds the stat formula. Decide whether this is a table in `tables/` with a doc page or a schema record, check the formula against PKHeX's Arceus stat code if it is readable, and record it. Also check the docs' present text (`docs/limitations.md`, batch E) against the page and fix any wrong claim.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.
