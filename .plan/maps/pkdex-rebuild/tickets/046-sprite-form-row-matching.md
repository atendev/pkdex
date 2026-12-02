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

## Handoff

Attempt 2. Branch `t3/match-pokeapi-forms-sprites`, wip sha 37b1f33. Council rounds used in attempt 2: 0 (no audit run yet).

Done:
- 581f575 and 19a3ad3: PokeAPI drift fix. `special-order` (ability 315, no @pkmn ability) gets a crosswalk `drop` like `aura-guard`, manifests record the new snapshot, and the ability fixture has the row.
- Grilling settled option (a), see [assets/046-sprite-form-row-matching-grilling.md](../assets/046-sprite-form-row-matching-grilling.md).
- 37b1f33: `species.ts` outputs `formeSpriteRows`, `sprites.ts` reads the form row and runs check 11, `steps.ts` wires it, gap list 63 → 18 entries, spec 9.2, 9.5 and the supersession table amended, `docs/limitations.md` regenerated, 4 new sprite tests.
- Verified: `bun run build --offline` green (cache in `.cache/sources`), `tsc` clean, 566 tests pass, `docs:check` ok. `data/sprites/arceus.json` has `arceus-bug` with stem `493-bug`.

Left, in order:
1. Council audit (single-mode, Claude seat) of the diff `wayfinder/pkdex-rebuild-master..HEAD`, ticket question, map Notes and Decisions. Up to 5 rounds.
2. Decision report at `assets/046-sprite-form-row-matching-report.md`, unslop, commit.
3. Timing close, `## Answer` in this ticket (and remove the `## Stopped` and `## Handoff` sections), commit, push, PR against `wayfinder/pkdex-rebuild-master`.

Read first: this ticket, the grilling asset, `git diff wayfinder/pkdex-rebuild-master -- scripts tests .plan/maps/pkdex-rebuild/spec.md`.
