---
type: grilling
blocked_by: []
claimed_by:
assets: [../assets/171-arceus-moves-without-pkmn-entry-report.md, ../assets/174-arceus-effect-text-moves-without-pkmn-entry-report.md]
---

# Decide the Legends: Arceus effect texts of the 24 moves with no `@pkmn` entry

## Question

[Fill the numbers of the Legends: Arceus moves with no `@pkmn` entry](./171-arceus-moves-without-pkmn-entry.md) surfaced this. In Legends: Arceus the 24 moves show the top-level `effect` and `shortEffect`. Decide what they ship.

## Answer

All 24 moves ship a `no-source` marker for `effect` and `shortEffect` in their `legends-arceus` history. Not built yet.

**Why.** [Spec](../spec.md) section 2.1 rule 5 names both texts of Legends: Arceus moves among the values known to differ, which hold `no-source` and never the base value. The other 153 moves of the game already do. The 24 miss the rule only because `buildMoveHistory` skips the text fields of a move with no `@pkmn` entry. The text they show describes Scarlet and Violet. It contradicts the Legends: Arceus sources on 15 of the 24, 11 of them against a value pkdex ships in the same overlay (Shelter's text says Defense by 2 stages, its overlay says Defense and Special Defense by 1). No allowed source has a text for this game.

**Rules for the build.**

- All 24 moves, both fields. The nine moves with no contradiction found are marked too: rule 5 goes by field and game, not by move.
- A redacted text still leaves no field and no marker.
- `legends-arceus` only. In Legends: Z-A and Mega Dimension every move with a text already holds the marker.
- `type`, `category`, `priority`, `target` and `flags` keep the base value, which rule 5 gives a field not known to differ.

**Trial.** In `buildMoveHistory`, letting an unlisted move through for every field of `UNSOURCED_MOVE_FIELDS` changed exactly these 24 move files in a fixture build, and only by the two markers (plus `manifest.json`). The trial edit was reverted.

**Excluded.** Keeping the Scarlet and Violet text, sentences written by pkdex, prose from Serebii or Bulbapedia, and marking only the moves shown to contradict.

**Surfaced.** Ship `no-source` effect texts for the 24 Legends: Arceus moves with no `@pkmn` entry (task): the builder condition, a unit test, a row in `tests/golden/history-facts.json`, and the sentence in `docs/limitations.md` that says their texts are the snapshot's.

Timing: wall 6m, active 6m, user 0s, wait 0s, blocked 0s | grill 6m, audit 31s (1 round) | tools 42 (3 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 153k | cost $1.79 opus-5-6 + $0.01 haiku-5-5 + $0.10 sonnet-5-5
