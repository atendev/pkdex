---
type: task
blocked_by: [119]
claimed_by:
assets: [../assets/128-shadow-pokemon-rosters-report.md]
---

# Add the Shadow Pokémon rosters for Colosseum and XD

## Question

The 48 Colosseum and 83 XD Shadow Pokémon (species, level, up to four moves, the moves learned on purification, heart gauge, catch rate) are read from Almar's Guides but not shipped, because no record holds them. Bulbapedia's List of Shadow Pokémon gives a second source. Add the smallest record, fill it from both, and report the 10 XD rows where Almar's and Altissimo disagree on a fourth move.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.

## Answer

The Shadow Pokémon ship as `Forme.shadowPokemon` (`ShadowPokemon`: game, level, heart gauge, catch rate, moves, purification moves, `eReader`), 134 rows. Bulbapedia's List of Shadow Pokémon fills them. PKHeX's encounter lists check level, heart gauge, purified moves and which species each game has, and the build fails on a disagreement. Almar's differences are build reports. It is not merged into the values, because it is the same tier as Bulbapedia.

No higher tier checks the Shadow moves or catch rate, or the heart gauge of the 3 e-Reader rows. Excluded: Suicune's Hydro Pump variant and PKHeX's second Murkrow entry.

The 10 XD rows that differ on the fourth move, and Togepi, are listed in the [report](../assets/128-shadow-pokemon-rosters-report.md).

Council: APPROVE in round 2 (claude 8, gemini 9, gpt skipped, 3 minor points declined).

Timing: wall 37m, active 36m, user 0s, wait 1m, blocked 0s | setup 33s, implement 28m, audit 7m (2 rounds) | tools 91 (2 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 198k | cost $2.61 sonnet-5-6 + $0.02 haiku-5-5
