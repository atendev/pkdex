---
type: task
blocked_by: [113]
claimed_by:
assets: [../assets/serebii-fills-report.md, ../assets/serebii-survey-report.md]
---

# Fill the Legends: Arceus crit ratio from Serebii's move pages

## Question

The Serebii survey (gap 3a) found a base critical hit rate in percent on each move's own page. Can it fill the 153 Legends: Arceus `critRatio` values that have no source, through a percent-to-stage rule that holds on the moves whose stage is known and unchanged?

## Answer

Yes. The user approved the fill and a larger pull (up to 170 page fetches for tickets 114 to 116 together).

- Rule: `critRatio` is `@pkmn`'s stage plus one. A rate of 4.17% (1 in 24) is 1, 12.5% (1 in 8) is 2, and None on a status move is 1. `CRIT_RATIO_OF_PERCENT` is that table and nothing else, so a 50% or 100% rate fails the build and needs a decision. None of the 153 pages has one.
- Check: the Sword and Shield block of each page, read through the rule, equals `@pkmn`'s Generation 8 value on 144 of 144 moves that game has. 148 of the 153 have the same rate in both blocks (125 with a rate, 23 None), 142 of those are in the shipped Generation 8 or 9 data, and the rule gives the shipped stage on 142 of 142. The build checks both (`serebii:crit-rule`).
- Filled: 150 of 153. 148 equal the shipped value (no overlay, no marker). Dragon Claw and X-Scissor read 12.5% in this game and get ratio 2. 23 of the 150 are status moves read through None.
- Left `no-source`: Spikes, Stealth Rock and Double Hit, where the page's category disagrees with the shipped one (the three conflicts of ticket 106). Their own pages repeat the list page, so the Double Hit row is not shifted. The three `exceptions/history-conflicts.json` entries now say so. No new conflict.
- Requests: 159 (robots.txt, the attacks page for the link names, 153 per-move pages, three first tried in the wrong folder, one 404 from a slug guessed without its hyphen). No 403 or 429.
- Fixture build `no-source`: 10,085 before, 9,935 after (`move.critRatio` for `legends-arceus` 153 to 3).

Details in [the report](../assets/serebii-fills-report.md) and [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md#update-2026-12-10-legends-arceus-crit-ratio-from-the-per-move-pages-ticket-114).
