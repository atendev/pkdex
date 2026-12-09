---
type: grilling
blocked_by: [086-champions-ability-marks]
claimed_by: wfm-all-generations-master-1796787581
assets: [../assets/086-champions-ability-marks-report.md]
---

# Decide whether Champions reads abilities no present forme has

## Question

All 318 abilities read `present` in `champions`, and 81 of them belong to no present forme, because the mod marks none absent. Should they stay `present`, read `unknown`, or read `absent`, and what source supports it? The gap row is in [gaps.md](../assets/gaps.md). Found by [Read the Champions mod's ability marks in presence](./086-champions-ability-marks.md).

## Answer

The 81 abilities stay `present` in `champions`. The supporting source is the one the kind already reads: the generation's `@pkmn` ability table with the `@pkmn/mods` 0.11.2 champions mod's marks. Ability presence means the group's ability source lists the ability. A present ability does not need a present forme that carries it, in any group.

This settles how the Presence term reads for abilities. `CONTEXT.md` defines presence as whether an entity "is in one version group's games and can be used there, as the presence source for its kind says". For abilities, the source's listing is the whole test: an ability is in the games when the ability source lists it, and "can be used" is not checked against forme carriers, since presence never depends on another kind. An ability with no present carrier is in the game but has no route to use there. Scarlet-violet already reads 37 such abilities present under the same term. The surfaced task ticket writes this reading into the term.

Why:

- The project defines presence "as the presence source for its kind says", and that source says present. `@pkmn` never marks a real ability `Past` in any generation (each generation's one `Past` entry is the number-0 placeholder), so its ability table only ever says "introduced by this generation". The champions mod in `@pkmn/mods` 0.11.2 has 20 ability rows, and its only `isNonstandard` values are seven `null`s, so it marks no ability absent.
- Every group already works this way. Counted from `@pkmn`, present abilities that no present or unobtainable forme carries: 0 in Gens 3 to 7, 24 in Gen 8 (sword-shield data), 37 in Gen 9 (scarlet-violet), 81 in Champions.
- `absent` fails the evidence rule. "No present forme carries it" is an inference from the forme roster, not a positive statement or a complete whole-game ability table. Champions also grows its roster by update (update 1.3.0 on 2026-12-02 added 23 species, per [Check the Champions dex species the Champions roster has as absent](./080-champions-dex-absent-species.md)), so an unheld ability may be carried later.
- `unknown` (a `partial` scope or 81 exception entries) would treat Champions unlike scarlet-violet and sword-shield with no coverage rule behind it, and turn a source's verdict into `unknown`.
- Nothing else speaks to the 81. Upstream Showdown `data/mods/champions/abilities.ts` (sha `412331b93fce9a8d4d1678a7eca0279de6df6661`, 2026-12-02) has seven `isNonstandard: null` rows and no absent mark, as `@pkmn` 0.11.2 does. PokeAPI `abilityflavortext` for `champions` (checked 2026-12-08) has rows for only the eight Champions-new abilities, and PokeAPI has no ability presence table. No PKHeX or pret source covers Champions.

Gap row 82 stays `confirmed` and is reworded: no source says which abilities Champions' game data holds, so the 81 read present by the source's meaning. It names the three sources checked and the check date. The row is not widened to scarlet-violet or sword-shield, because PKHeX gives their games an ability ID range that matches `@pkmn`'s present count: `PKHeX cd20cbed02fb817663cd52ee711418a5d4563a4c` `PKHeX.Core/Legality/Legal.cs` lines 100 and 135 set `MaxAbilityID_8_R2 = 267` and `MaxAbilityID_9_T2 = Ability.PoisonPuppeteer` (310 in `PKHeX.Core/Game/Enums/Ability.cs` line 318). Champions has no such source. The 81 follows the current forme roster and will move when [Make a Champions battle forme read absent when the formes it battles from are absent](./087-champions-battle-forme-absence.md) lands.

The wording lands in a surfaced `task` ticket: one sentence on the Presence term in `CONTEXT.md` and in the ability and presence schema docs (a present ability may have no present forme carrying it, with the 24, 37 and 81 counts as a known property, not a Champions bug), plus the row 82 rewording. Ticket 086's test that a carried ability never reads absent stays as is.

Excluded: a rule that derives ability presence from carriers (086 excluded it too), `unknown` or `absent` for the 81, widening the gap row, a build check or report on unheld abilities (the count moves with each roster update), and pre-written exception entries for a later mod mark. A later `@pkmn` or Showdown absent mark is read through `verdictOf` on upgrade with no code change, and row 82 is revised then.

## Handoff

Branch `t3/champions-abilities-auto-mode-decision`, WIP `0d50855`. The `## Answer` above is stale: it says `present`. Rewrite it to grilling round 2.

Grilling (sonnet subagent, 2 rounds), final: Q7 (b) the 81 read `unknown` through a `partial` champions abilities coverage cell. Scope: abilities a present or unobtainable Champions forme carries, plus cells a cited `presence-unknown.json` entry sets. The scope follows the forme roster, so 087 and roster updates move it with no entries. This is not 086's excluded carrier rule: it sets scope only. Q8 (a) SV and SwSh stay `sourced`: PKHeX `cd20cbed` `Legal.cs` lines 100 and 135 confirm the ability ID range (267, 310), not each ID. Rule: an uncarried ability reads present only where a game-data source confirms the game's ability table. Q9: the surfaced ticket becomes a build task "Read Champions abilities no present forme carries as unknown": coverage cell `partial` with scope note, carrier scope in `createScope` after forme presence, keep Special Order's cited present entry (test it still reads present), check the seven new abilities are carried or get PokeAPI-cited entries, golden and tests, gap row 82 value `unknown` (still `confirmed`), and a CONTEXT.md and schema sentence. Q3-Q6 stand.

Evidence kept in the Answer: 0/24/37/81 unheld counts, `@pkmn` never marks a real ability Past, the mod's 20 ability rows with seven `null` marks, upstream Showdown `412331b9`, PokeAPI text rows for 8 abilities, ticket 080's 1.3.0 citation.

Council, 2 rounds used: gpt r1 APPROVE 9. claude r1 DISAPPROVE 7 (fixed), r2 APPROVE 8, minor: the "present" reading strains "can be used there"; moot under unknown. gemini r1 DISAPPROVE 6: blocking, rejecting unknown contradicted the PKHeX split (now taken); minor 1.3.0 citation (fixed); minor 24/37 wording should say present or unobtainable carriers. Next: rewrite the Answer, start a new council at round 3 with the full diff, then report, timing close and DONE.

Read first: this ticket, 086's Answer, `scripts/presence/sources.ts`.
