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
