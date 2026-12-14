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

Branch t3/fill-legends-arceus-styles, SHA 390fe09 (no work commits yet).
Limit reset: 2026-12-14T09:30:00.000Z

Done: nothing. Ticket claimed by master. Only the wfm tag was printed and the runner skill loaded. The usage notice hit before the ticket was read.
Left, in order:
1. Read the ticket, the map Notes and Decisions, then run context-check with tag wfm-all-generations-123-1797223251.
2. Rename the thread to the ticket name.
3. Check cached Bulbapedia extracts in the repo first. Then at most one request per 5 seconds from one process.
4. Implement the Agile and Strong style values.
5. Run the council audit (round 1 next, no rounds used).
6. Write the decision report to .plan/maps/all-generations/assets/123-arceus-style-values-report.md, commit, push without force, open a PR against wayfinder/all-generations-master. Skip CI.
7. Run the Timing close, record the resolution, return DONE.
Council: no audit run yet. No open problems.
Read first: this ticket file, .plan/maps/all-generations/map.md.
