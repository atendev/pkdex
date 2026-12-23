---
type: grilling
blocked_by: []
claimed_by:
assets: [../assets/162-raticate-catch-rate-report.md, ../assets/172-japanese-groups-base-experience-report.md]
---

# Decide the Japanese groups' base experience

## Question

[Fix Raticate's catch rate in the Japanese groups](./162-raticate-catch-rate.md) surfaced this. `red-green-japan` and `blue-japan` ship the current base experience (Raticate 145, Red and Blue 116), and PKHeX `rb` differs from PokeAPI for 148 of 151 species. Decide what the two groups ship.

## Answer

**Both groups ship the Red and Blue base experience, PKHeX `rb`, for all 151 species.** Raticate is 116. It is the same borrow the groups already have for catch rate, and it covers these two fields only.

This is an inference. No approved source has a table labelled Japanese Red, Green or Blue, and none states that they equal Red and Blue. Decided in auto mode: a grilling subagent on `sonnet` answered three rounds, and a council checked the result ([report](../assets/172-japanese-groups-base-experience-report.md)). Nothing is built here.

### Why

- **The current value is wrong.** Bulbapedia dates the change of most base experience values to Generation V. The shipped value differs from `rb` for 148 of 151 species. Bulbasaur, Charmeleon and Metapod are equal.
- **The Red and Blue value did not move for years.** PKHeX's base experience is identical for all 151 in Red and Blue, Yellow, Gold and Silver, Crystal, Ruby and Sapphire, Emerald, FireRed and LeafGreen. pret's pokered agrees with `rb`. Six species first differ in Diamond and Pearl.
- **PKHeX reads Japanese saves with `rb`.** `SAV1.cs` (pinned commit, lines 43 and 55) picks the Yellow table for Yellow and `rb` for every other Generation 1 save, Japanese ones included. This is supporting evidence only: it does not say the bytes came from a Japanese cartridge.
- **No source read reports a Japanese difference.** Bulbapedia's page on the Generation 1 species structure notes none.

**Evidence against.** The `gen1jpn` mod shows that Japanese Generation 1 values can differ: Blizzard's freeze chance and Swift's accuracy do. Those are two move values. The mod says it holds Japanese mechanics, and it has no species table ([limitations](../../../../docs/limitations.md#rules-with-no-field-batch-e)), so it claims no species difference. The risk that remains is a species difference no source has reported, and the docs have to say so.

`blue-japan` is included although the `gen1jpn` values stop at Red and Green. There a source gave values that differ and did not say which games they cover, so Blue kept the generation's value. The generation's value is what both groups take here.

### Rules for the build

1. In `scripts/history/formeOverlays.ts`, `red-green-japan` and `blue-japan` take `baseExperience` from the `red-blue` row of the same forme. Reuse the group map of the catch rate borrow and rename it, since it now serves two fields.
2. Read no other field from `rb` for these groups. Their other species and forme history already equals `red-blue`.
3. `granularity` lists neither `forme.baseExperience` nor `species.catchRate` for the two groups. An unlisted field is documented as inferred, which is right here: the row belongs to Red and Blue. A borrowed table is not a group's own source. The rule also binds [Name the table-sourced species fields in `granularity` for the main games](./178-granularity-main-game-species-fields.md), which may list both fields for `red-blue`.
4. No marker, no row in `gaps.md`, no new provenance field and no entry in `exceptions/history-conflicts.json`. The build compares PKHeX's base experience with PokeAPI's at Scarlet and Violet only. Its other base experience check, PKHeX against pret, covers the games pret has, and the Japanese games are not among them.
5. `docs/limitations.md` replaces "take catch rate, and no other value" with both fields, says they are inferred, and gives the evidence above.
6. If a source labelled as Japanese is added later, its value wins for the species and fields it covers.

### Checks for the build

- A unit test that both groups give Raticate 116.
- A sweep that the 151 Generation 1 default formes resolve to the `rb` value in both groups, read from the same fixture the build uses.
- One before-and-after diff of `bun run build:fixtures`: 148 new `baseExperience` values in each group, and no other record changes, `version-groups.json` with its `granularity` maps included. A throwaway prototype gave exactly this and passed the fixture gate and the type check.

### Excluded

- Keeping the current value: known to be wrong.
- A `no-source` marker: it is for a value known to differ that no source supplies. Nothing here shows a difference from Red and Blue.
- Reading the whole `rb` row for the two groups: no output changes, and it claims a table the sources do not have.

Timing: wall 10m, active 10m, user 0s, wait 0s, blocked 0s | setup 30s, grill 1m, research 6m, audit 1m (2 rounds) | tools 49 (6 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 175k | cost $2.39 opus-5-6 + $0.01 haiku-5-5 + $0.09 sonnet-5-5
