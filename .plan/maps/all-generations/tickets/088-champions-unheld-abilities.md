---
type: grilling
blocked_by: [086-champions-ability-marks]
claimed_by: wfm-all-generations-master-1796787581
assets: [../assets/086-champions-ability-marks-report.md, ../assets/088-champions-unheld-abilities-report.md]
---

# Decide whether Champions reads abilities no present forme has

## Question

All 318 abilities read `present` in `champions`, and 81 of them belong to no present forme, because the mod marks none absent. Should they stay `present`, read `unknown`, or read `absent`, and what source supports it? The gap row is in [gaps.md](../assets/gaps.md). Found by [Read the Champions mod's ability marks in presence](./086-champions-ability-marks.md).

## Answer

The Champions abilities no present or unobtainable Champions forme carries read `unknown`. The `champions` abilities coverage cell becomes `partial`, source `@pkmn/mods`. Its scope is the abilities that a present or unobtainable Champions forme carries, plus any ability whose row in the mod's own `Abilities` table sets a non-null `isNonstandard` mark (a missing key counts as no mark). Today the mod's 20 ability rows hold no such mark: seven set `isNonstandard: null` and thirteen have no key (counted on this branch), so the scope is exactly the carried abilities. Inside the scope the mod's verdict stands through `verdictOf`, so the carried abilities read `present` and a marked ability reads what its mark says. Outside the scope the abilities read `unknown`. A cited `exceptions/presence-unknown.json` entry sets its cell before the scope is tested, as it does in every group (`scripts/presence/rosters.ts` lines 100 to 104), so it needs no place in the scope note. That is 81 abilities on this branch's base and 90 once [Make a Champions battle forme read absent when the formes it battles from are absent](./087-champions-battle-forme-absence.md) is merged, since its ten formes were the only present carriers of nine abilities. Special Order keeps its cited entry `ability:special-order:champions:present` and reads present. The seven abilities ticket 086 added (Aura Guard, Dragonize, Eelevate, Fire Mane, Mega Sol, Piercing Drill and Spicy Spray) are all carried, counted on this branch.

The scope follows the forme roster, so ticket 087 and each roster update move it with no new entries. This is not the carrier rule ticket 086 excluded. That rule turned a forme into an ability's presence. This one only marks where the ability source is trusted, the way Shadow moves bound Colosseum's move scope, and it never makes an ability present or absent.

Rule: a present ability that no present or unobtainable forme carries reads `present` only where a game-data source confirms the game's ability table. Scarlet-violet (37 such abilities) and sword-shield (24) have one and stay `sourced`: PKHeX `cd20cbed02fb817663cd52ee711418a5d4563a4c`, `PKHeX.Core/Legality/Legal.cs` lines 100 and 135, sets `MaxAbilityID_8_R2 = 267` and `MaxAbilityID_9_T2 = Ability.PoisonPuppeteer` (310 in `PKHeX.Core/Game/Enums/Ability.cs` line 318), which match `@pkmn`'s present counts for those generations. That confirms the game's ability ID range, not each ID. Champions has no such source. Gens 3 to 7 mainline groups have no uncarried abilities.

Why not the other two answers:

- `present` would rest on a source that never marks abilities absent. `@pkmn` marks no real ability `Past` in any generation (each generation's one `Past` entry is the number-0 placeholder), and the champions mod in `@pkmn/mods` 0.11.2 has 20 ability rows whose only `isNonstandard` values are seven `null`s. Its `present` for an ability nothing in the game carries says the ability exists in Gen 9, not that Champions has it.
- `absent` fails the evidence rule of [Let a presence exception say absent](./068-presence-exception-absent.md). "No present forme carries it" is an inference from the roster, not a positive statement or a closed game table. The roster also grows by update: Champions 1.3.0 (2026-12-02) added 23 species, per [Check the Champions dex species the Champions roster has as absent](./080-champions-dex-absent-species.md).

Nothing else speaks to these abilities. Upstream Showdown `data/mods/champions/abilities.ts` (sha `412331b93fce9a8d4d1678a7eca0279de6df6661`, 2026-12-02) has the same seven `isNonstandard: null` rows and no absent mark. PokeAPI `abilityflavortext` for `champions` (checked 2026-12-08) has rows for only the eight Champions-new abilities, and PokeAPI has no ability presence table. No PKHeX or pret source covers Champions.

The build lands in a surfaced `task` ticket, "Read Champions abilities no present forme carries as unknown":

- The `champions` abilities cell in `tables/presence-coverage.json` becomes `partial` with the scope note above.
- `createScope` gains the `champions` abilities scope: carried by a present or unobtainable forme, or marked by a non-null `isNonstandard` in the mod's own ability row. It needs the group's forme presence, so the forme roster is built first and passed in. A test gives a fixture an uncarried ability with a `Past` mod row and expects `absent`.
- A test that Special Order still reads present through its entry, and that the seven new abilities read present.
- Golden and roster tests for the `unknown` cells, with the count taken after ticket 087's merge.
- [gaps.md](../assets/gaps.md) row 82 says the abilities ship `unknown`, still `confirmed`, and names the three sources checked with the check date.
- One sentence on the Presence coverage term in `CONTEXT.md` and in the presence schema docs: a `partial` scope may follow another kind's roster, and only `champions` abilities do so.

Ticket 086's test that a carried ability never reads absent stays. This ticket leaves `gaps.md` unchanged, since ticket 087 edits row 82 in the same batch.

The rule also reaches groups this ticket does not settle. Their ability presence reads the generation's table while their forme roster is narrower, and no game-data table is cited. Counted from the presence verdicts on this branch: Let's Go 108 uncarried abilities (its `abilities` mechanic is `absent`, yet the verdict reads 233 abilities present), Legends: Arceus 134 (mechanic `not-in-sources`), Brilliant Diamond and Shining Pearl 14 before ticket 089 reads its nine marks. Legends: Z-A and Mega Dimension were not counted, since their formes need the Z-A mod. A surfaced grilling ticket decides them.

Excluded: `present` or `absent` for these abilities, 81 or 90 per-ability exception entries, any change to scarlet-violet or sword-shield, a build check or report that counts uncarried abilities, and pre-written entries for a later mod mark. A later absent mark in the champions mod's ability rows, from a `@pkmn/mods` upgrade that carries an upstream Showdown mark, puts that ability in the scope and reads through `verdictOf` with no code change. A mark anywhere else, such as in the Generation 9 table, does not reach an uncarried ability, which stays `unknown` until a cited entry or a scope change says otherwise.

## Handoff

Branch `t3/champions-abilities-auto-mode-decision-2`. The `## Answer` above is current (unknown via a partial carrier scope, plus abilities with a non-null mod `isNonstandard` mark). Report written at `../assets/088-champions-unheld-abilities-report.md`; add the round 5 row and the final verdict.

Council, 4 rounds used. Round 4: gpt APPROVE 9, gemini APPROVE 10 (both closed). claude DISAPPROVE 7: blocking, "moves no cell today" lacked evidence on the other 13 mod ability rows. Fixed: Answer line 16 now says 13 rows have no `isNonstandard` key and 7 are `null` (counted with a bun script on `PKMN_MODS.champions.data.Abilities`). claude minor: missing key vs null, fixed in the same sentence. claude minor: "317/81" is not in the Answer (it was in the brief), rebut.

Left, in order: round 5 (last) with the claude seat only on the line 16 hunk, or with all three if the cap rules need it; then the timing close (`wf-time.py close --slug all-generations --ticket 088`), delete this section, commit with the report, push, open a PR against `wayfinder/all-generations-master`, return DONE with the two surfaced tickets listed in the report. Do not edit `gaps.md` (ticket 087 edits row 82).

Read first: this ticket, the report.
