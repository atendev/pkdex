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

## Answer

Legends: Arceus moves get `Move.styles`: `{ agile?: { power }, strong?: { power?, accuracy: number | 'always' } }`, a `@history` field in the `legends-arceus` overlay only, `@source bulbapedia > serebii`. Bulbapedia's list (API, page `legends-arceus-moves`, extract version 2, `community-compiled`) is read first, and a style value ships only where its Standard power and accuracy equal the shipped values and, where Serebii's move mastery page has the move's Power & Accuracy table, its Agile power, Strong power and Strong accuracy agree. Anything else is a `no-source` marker.

- Live read: Bulbapedia revision 4682828 (177 rows) and 148 Serebii mastery tables, 0 power or accuracy conflicts. Of 153 Arceus-group moves, 133 ship styles (126 agile, 133 strong, 126 strong power, 7 strong accuracy `always`), 3 are `no-source` (Spikes, Stealth Rock, Double Hit) and 17 ship none.
- Agile accuracy has no field (it equals the Standard accuracy in Bulbapedia's shared column). Speed values are not shipped. A damaging move with no Serebii mastery row reads `no-source`, and an empty styles cache fails the build.
- Seven status moves (Dark Void, Hypnosis, Poison Gas, Poison Powder, Sleep Powder, Stun Spore, Thunder Wave) ship Bulbapedia's Strong accuracy alone, and Struggle's (Serebii 0) is Bulbapedia-only too: no higher-tier check.
- Docs: ADR 0005 update 2026-12-14 (ticket 123), `docs/limitations.md` "Style values", `LICENSE-DATA`, `CHANGELOG.md`, `docs/schema/move.md`, `api/pkdex.d.ts`, a gaps row for the speed values. Suite 1586 pass, `tsc` clean.
- Not caused by this ticket: the real build fails 10 `golden:moves` differences on Arceus-group moves and 5 `presence:22` errors from a stale PokeAPI cache.

Surfaced: Arceus style speed values (task, blocked by this ticket).

Council: rounds 1 to 5, two seats (gpt skipped, Copilot credits 18). Gemini 6 then 9 APPROVE (rounds 1, 2); claude 7, 6, 6 (rounds 3, 4, 5). Round 5 claude 6 stood open on one point, the docs' claim that PKHeX's Arceus table gives PP only; the master resolved it by ticket 132's evidence (the pinned `MoveInfo8a` holds the PP array and dummied moves, no power, accuracy or effects). The audit was not approved. Report: [the report](../assets/123-arceus-style-values-report.md).

Timing: wall 2h00m, active 1h07m, user 0s, wait 52m, blocked 0s | setup 47s, implement 51m, audit 1h07m (3 rounds) | tools 215 (14 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 154k | cost $6.68 sonnet-5-5 + $0.04 haiku-5-5
