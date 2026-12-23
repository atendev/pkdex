# Decision report: Champions catch rate and friendship (ticket 165)

Auto mode. The main thread asked, a grilling subagent on `sonnet` answered in one round, a council audited.

## Evidence

- `scripts/history/formeOverlays.ts` writes no `champions` overlay for either field, so a view reads the generation value.
- `docs/limitations.md`, "Side-game inferred fields": both fields are in Champions' inferred column.
- `@pkmn/mods` 0.11.2 `build/champions/index.js`: no match for happiness, catch rate or friendship.
- Bulbapedia API, read 2026-12-23. Catch rate (revision 4668262) and Friendship (4675949) do not contain "Champions". The wikitext of Pokémon Champions (4685364) has zero matches for "catch", "caught", "captur", "friendship", "happiness" or "affection". It describes permanent recruiting with Teammate Tickets from the Roster Ranch, visits from Pokémon HOME, and stat points in place of effort values.
- Serebii's Champions species pages (`/pokedex-champions/<species>/`), read by hand 2026-12-23: Venusaur, Pikachu, Garchomp and Gholdengo, 4 of 254. No page mentions friendship or happiness. The base blocks list classification, height and weight, with no capture rate. The three Mega blocks (Venusaur, Garchomp twice) have a "Capture Rate" heading over an empty cell. The other 250 pages were not read for this; the build's extract keeps only their abilities.

## Decisions

| Question | Options | Choice | Who |
|---|---|---|---|
| What do the fields hold? | generation value, unmarked; `no-source`; `did-not-exist` | generation value: ticket 004 answer 5 covers it and nothing shows a difference | main thread recommended, grilling subagent accepted |
| Same answer for both? | yes; split | yes, the evidence is the same | same |
| Add a `capture` or `friendship` mechanics key? | yes; no | no: no source states the absence, and it needs a row in all 32 groups | same |
| Where is it recorded? | docs and gaps row; code or data | `docs/limitations.md` paragraph and a `gaps.md` row | same; the subagent asked that the text not say Champions uses the values |
| What reopens it? | - | an approved source with a Champions value, or one stating the mechanic is absent | same; the subagent noted that a Champions dump would fill all inferred fields together |

Cost of the choice: a reader of the data alone cannot tell "probably unused" from "unknown". The docs paragraph is the only warning.

## Checks

Type check passes. Tests: 1706 pass, 12 skip, 0 fail. `docs:check` passes once `tsc -p tsconfig.build.json` has written `dist`; `bun run compile` itself stops at `generate`, which needs built data this worktree does not have. No CI run and no real-source build, since no code or data changed.

## Surfaced

`granularity` names `species.catchRate` and `species.baseFriendship` only for the Z-A groups (`scripts/history/compare.ts:358`). Colosseum (Almar's Guides), XD (Pokemon-XD-Code), and Let's Go, BDSP and Legends: Arceus (PKHeX) also have game-specific tables for them, but `tables/side-game-fields.json` and the limitations table list the fields as inferred there. Other table fields may have the same fault. Not fixed here.

## Audit

APPROVE in round 2, two-seat auto mode (gpt skipped: 17 Copilot credits, the seat needs more than 20).

- Round 1: claude 8 APPROVE, gemini 7 DISAPPROVE. Fixed: Serebii's Champions pages were not checked (gemini, blocking). Rebutted: "never mentions" is overstated (gemini, minor); the page's wikitext has zero matches, and gemini dropped it.
- Round 2: claude 8 APPROVE, gemini 9 APPROVE.
- Declined, both minor and from claude: the `gaps.md` row for a value that ships unmarked (the log already holds such rows, and the seat accepted this in round 2), and the test counts not being shown in the diff (they are from the local run).
