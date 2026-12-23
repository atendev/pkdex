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

## Answer

Full table: [129-bulbapedia-list-cross-check.md](../assets/129-bulbapedia-list-cross-check.md). Nothing was filled or changed.

- Experience type matches in every game. Gender ratio differs only for Oinkologne. The Champions species roster matches (254 species; the page intro's 231 and 79 disagree with its own tables).
- Catch rate differs in Legends: Z-A and Mega Dimension (41 species, za-textport over shipped), Japanese Red/Green and Blue (Raticate), Yellow (Pikachu, Kadabra, tiers disagree), and four later games where PKHeX backs the shipped value.
- Base friendship differs in Legends: Z-A and Mega Dimension (85 species, za-textport and page agree on 50) and Legends: Arceus (PKHeX backs shipped).
- No value is marked `no-source`. Z-A, Mega Dimension and Champions inherit unsourced values unmarked.

Fills and decisions to surface are listed under "Tickets to surface" in the asset.

Timing: wall 58m, active 55m, user 0s, wait 2m, blocked 0s | setup 55m, audit 2m (4 rounds) | tools 112 (3 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 208k | cost $2.88 sonnet-5-6 + $0.02 haiku-5-5
