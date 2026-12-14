---
type: task
blocked_by: [119]
claimed_by: wfm-all-generations-master-1797223251
assets: [../assets/121-arceus-move-effects-report.md]
---

# Fill Legends: Arceus move effects from Serebii and Bulbapedia

## Question

Legends: Arceus moves have no `ailments`, `statChanges`, `drain`, `recoil`, `heal`, `multihit` or `ohko`. Serebii's new attacks page (`legendsarceus/newattacks.shtml`, 24 moves) and attacks page, and Bulbapedia's List of moves in Pokémon Legends: Arceus, give each move's effect as a sentence ("This may also leave the target with frostbite"). Fill the structured fields by a rule-based reading of the sentence, check the rule against the moves that exist in Generation 8 or 9 with a known value, and leave a move whose sentence the rule cannot read as `no-source`. Name frostbite and drowsy as the `status` of an `ailments` row where the sentence says so (the status record is a separate ticket). Serebii's accuracy `101` on status moves is probably a never-miss marker: confirm it before reading it.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.

## Answer

The Legends: Arceus move effects are read from the effect sentences of Serebii's attacks and new attacks pages and Bulbapedia's `List of moves in Pokémon Legends: Arceus` (API, page id `legends-arceus-moves`), and a move ships a value only where both sources list it and read the same.

- `scripts/history/arceusEffects.ts` reads a sentence into statuses (burn, paralysis, poison, frostbite, drowsy: `ailments` rows with a target and no chance) and into the effects it names without a number (`statChanges`, `drain`, `recoil`, `heal`, `multihit`, `ohko`), which stay `no-source`. A damaging move whose sentences name none gets none. A sentence the rule does not know leaves the move unread, so every field stays `no-source`. Status-category moves keep `no-source` for any field they do not name.
- Live read: 177 moves, both sites agree on all, 0 conflicts, 2 unread (Mystical Power, Spring-tide Storm). Against Gen 8 and 9 values: drain 172 of 177, recoil 173, heal 171, multihit 175, statChanges 158 agree; the rest are real Arceus changes. Accuracy 101 is the never-miss marker (seven sentences, Bulbapedia shows none). Ailments and `ohko` have no higher-tier comparison, so the ADR update says so.
- Serebii's row must match the shipped type and category (Spikes, Stealth Rock and Double Hit stay `no-source`). The effect rows are hashed into the Serebii manifest.
- Docs: ADR 0005 update 2026-12-14 (ticket 121), `LICENSE-DATA` Bulbapedia section (a notice with the licence name, not the full CC BY-NC-SA 2.5 deed text), `docs/maintaining.md`, `docs/limitations.md`, a gaps row for the magnitudes and chances.
- Two Bulbapedia tests updated for the one-page list. Suite 1506 pass, 0 fail; `tsc` clean.

Surfaced: PKHeX move table for effect magnitudes and chances; a build check that fails on a Serebii and Bulbapedia reading conflict.

Council: round 3 approved, claude 8, gemini 9 (gpt skipped, Copilot credits 18). Report: [the report](../assets/121-arceus-move-effects-report.md).

Timing: wall 24m, active 24m, user 0s, wait 1s, blocked 0s | implement 12m, audit 11m (2 rounds), gate 36s | tools 119 (5 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 147k | cost $4.09 sonnet-5-5 + $0.02 haiku-5-5
