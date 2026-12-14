---
type: task
blocked_by: [119]
claimed_by: wfm-all-generations-master-1797223251
assets: []
---

# Add Legends: Z-A move cooldown values

## Question

Legends: Z-A moves have a cooldown and no PP or accuracy. Bulbapedia's List of moves in Pokémon Legends: Z-A gives power, duration, cooldown, wind-up and execution frames, and a range (minimum, maximum and effective) for each move, for the Plus Move variants (ID plus 1000) and the Rogue Mega Evolution variants. Design the smallest field under the move's Z-A history, fill it, and check the power against the za-textport dump. State how the Plus and Rogue variants appear, or that they do not.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.
