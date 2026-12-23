---
type: task
blocked_by: [119]
claimed_by: wfm-all-generations-master-1798013448
assets: []
---

# Add the Shadow Pokémon rosters for Colosseum and XD

## Question

The 48 Colosseum and 83 XD Shadow Pokémon (species, level, up to four moves, the moves learned on purification, heart gauge, catch rate) are read from Almar's Guides but not shipped, because no record holds them. Bulbapedia's List of Shadow Pokémon gives a second source. Add the smallest record, fill it from both, and report the 10 XD rows where Almar's and Altissimo disagree on a fourth move.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.
