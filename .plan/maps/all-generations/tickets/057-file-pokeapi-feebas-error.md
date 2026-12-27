---
type: task
blocked_by: [031-per-game-evolutions]
claimed_by:
assets: [assets/031-per-game-evolutions-report.md]
---

# File the PokeAPI Feebas evolution error

## Question

PokeAPI tags the Feebas to Milotic trade with Meteorite as `brilliant-diamond-shining-pearl` (raw row 705, `held_item_id` 537). [Build per game evolutions](./031-per-game-evolutions.md) excuses it in `exceptions/evolution-source-errors.json` with the text "Upstream issue: not filed yet". Ask the user whether to file the issue upstream. If the user agrees, file it, citing that row and the raw data, then replace the row's "not filed yet" text with the issue link. Filing is outward-facing, so do not file without the user's answer.

## Ruled out

The user chose not to file the upstream PokeAPI issue. The exception text in `exceptions/evolution-source-errors.json` stays "Upstream issue: not filed yet".
