---
type: task
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796224875
assets: []
---

# Match unmatched PokeAPI form rows to formes for sprites

## Question

Surfaced by [Implement sprites](./032-sprites.md). The sprite gap list holds 49 formes. 45 of them have a same-named PokeAPI form row that no crosswalk entry matches (Arceus, Silvally, Genesect, Vivillon fancy and others). Add the crosswalk `map` entries so those formes get sprites and leave `exceptions/sprite-gaps.json`. The four Ogerpon Tera formes have no row and stay gaps. Do not reopen decisions. If an entry would break an ID rule, return STOPPED.

Done: the 45 formes get sprites or a cited reason to stay gaps, the gap list shrinks to match, and tests and `tsc` stay green.

## Stopped

Attempt 1 stopped before any change. Crosswalk `map` entries cannot give these formes sprites.

- All 45 formes already resolve by exact name to a non-default `pokemon-form` row (`arceus-bug`, `silvally-bug`, `vivillon-fancy` and the rest). A `map` entry would repeat the exact match. `species.ts` already uses the match to take numbers from the parent `pokemon` row.
- None of the 45 has a `pokemon` row. Spec 5.4 says a forme's `sourceIds.pokeapi` is a `pokemon` row, and spec 9.2 says a forme takes sprites from that row. The sprite step reads `forme.sourceIds.pokeapi` against `pokemon` rows only, so the formes stay gaps.
- All 45 form rows do carry sprite URLs in PokeAPI (checked in the fetched `formSprites` cache). The gap is the model, not missing art.
- Making the formes ship sprites needs one of: (a) amend spec 9.2 so a forme with no `pokemon` row reads sprites from its exactly matched non-default form row, with a sprite-step change and no `sourceIds` change; (b) put the form row name in `sourceIds.pokeapi`, which breaks the 5.4 ID rule. Both reopen a settled decision.
- Local note: a fresh `bun run build` fails on live PokeAPI drift (`ability row special-order has no match and no entry`), unrelated to this ticket.
