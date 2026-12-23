---
type: research
blocked_by: [119]
claimed_by: wfm-all-generations-master-1798013448
assets: []
---

# Check shipped values against Bulbapedia's list pages

## Question

Compare the shipped catch rate, base friendship, experience type and gender ratio with Bulbapedia's four list pages, and the Champions roster with its List of Pokémon in Pokémon Champions page (231 species and 79 Megas). Report every disagreement, which side the higher tier supports, and any value the page fills that is `no-source` today (Colosseum, Z-A and Mega Dimension are the likely ones). Fill nothing: surface a ticket for each fill that holds.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.
