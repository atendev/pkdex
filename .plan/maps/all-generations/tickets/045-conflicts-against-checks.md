---
type: grilling
blocked_by: [023-version-group-sources]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Settle the history conflicts where a check contradicts the winner

## Question

Some entries in `exceptions/history-conflicts.json` ship a value that a check source contradicts. Nature Power accuracy in FireRed/LeafGreen ships `@pkmn`'s 95 while `pret/pokefirered` stores 0. Toedscool and Toedscruel ship `@pkmn`'s Field egg group while PKHeX and PokeAPI give Grass. [Decide source authority for historical values](./004-source-authority-and-conflicts.md) and [Choose which fields carry history](./007-history-fields.md) fix the winner, and `pret` and PKHeX are checks only. Do these stay, or does one of those decisions change? See audit item L18 in the [ledger](../assets/023-audit-ledger.md).

## Answer

Decided in auto mode. The main thread asked three rounds of questions, a grilling subagent on `sonnet` answered them, and a council audit checked the result. The full record is in [the decision report](../assets/045-conflicts-against-checks-report.md).

### What ships

PokeAPI wins the three keys. For each one, a cited check shows that `@pkmn`'s value is not the game's value, and PokeAPI's value is the one the check shows:

- `move:nature-power:accuracy:firered-leafgreen` ships PokeAPI's null, which the history comparison reads as `always` (`scripts/history/compare.ts:134`). The `accuracy` field records battle behaviour: the accuracy the battle rolls for the move's own hit check, or `always` when the battle never rolls it. The Memento, Nightmare, Odor Sleuth and Mimic entries in `exceptions/history-conflicts.json` already follow this rule, and 004 classes accuracy as a battle value. In pret/pokeruby `5784633c`, pret/pokeemerald `acea1ac9` and pret/pokefirered `ce6406d8`, `BattleScript_EffectNaturePower` in `data/battle_scripts_1.s` runs no `accuracycheck`, and the called move rolls its own accuracy. So no Gen 3 game rolls Nature Power's own accuracy, and the stored bytes (95 in Ruby-Sapphire and Emerald, 0 in FireRed/LeafGreen) are never read. `@pkmn`'s Gen 3 mod sets 95 and rolls it before it calls Swift, which is simulator behaviour, not the game's. Through the override, every Gen 3 group ships `always`.
- `species:toedscool:eggGroups:scarlet-violet` and `species:toedscruel:eggGroups:scarlet-violet` ship Grass. PKHeX `9b5f0cb6` `personal_sv` gives Grass only. At that commit, `PKHeX.Core/Resources/byte/personal/` holds `personal_sv` and no separate table for The Teal Mask or The Indigo Disk. That the one table also serves both DLCs is an inference from that absence. Through the override, every Gen 9 group ships Grass. Because scarlet-violet is the snapshot, the top-level value changes.

### Narrow override

[Decide source authority for historical values](./004-source-authority-and-conflicts.md) changes in one narrow way. A conflict entry can now name PokeAPI as the winner. Before this, every entry named `@pkmn`, and the 023 audit found no mechanism for any other winner (spec 2.2). The rest of 004 stands: `@pkmn` stays the base everywhere else, pret and PKHeX stay checks only, and there is still no vote. [Choose which fields carry history](./007-history-fields.md) is unchanged, and egg groups still compare like battle values. The change is one conflict decision, not a new source tier:

1. An entry in `exceptions/history-conflicts.json` may carry `winner: "pokeapi"`. That is the field's only allowed value, and an entry without it means `@pkmn` wins. The entry is allowed only when a cited check shows that `@pkmn`'s value is not the game's value for this key. That evidence takes `@pkmn` out for the key. Nothing is weighed or counted, and a check's agreement never selects a winner. PokeAPI then wins as the only other value source, on one condition: its value must be the value the check shows. If it is not, no value source holds the game's value, the override is not allowed, and the key is a gap under the map's gap rule, for whichever ticket finds it. No key is in that case today. The build never reads the check's value. The check is only evidence, which is how 004 already uses pret and PKHeX in exception reasons. A reviewed entry names one winner and cites its evidence, as 004 requires of every entry, and today 23 of the 183 entries cite pret or PKHeX the same way to back `@pkmn`. The build cannot verify the check, so review enforces that part.
2. Such an entry's reason starts `PokeAPI wins with <value>; @pkmn gives <value>.` It cites `pret/<repo> <sha>` or `PKHeX <sha>` and the file, and it says that the override covers the whole generation. The build checks the field value, the prefix and that a `pret/<repo> <sha>` or `PKHeX <sha>` citation is present. It does not fetch the check, and review enforces the file. Nature Power's reason names all three pret repos with their SHAs, says that `BattleScript_EffectNaturePower` in `data/battle_scripts_1.s` has no `accuracycheck`, and adds the FireRed/LeafGreen stored 0 from `src/data/battle_moves.h`.
3. The override swaps the base for one entity and one field in one generation. Every group of that generation takes PokeAPI's reference-group row as its base in place of `@pkmn`'s value. Then each group applies its own PokeAPI difference from that row, which is the 004 step, unchanged: it is measured only between PokeAPI's rows (`differenceFromReference`, `scripts/history/pokeapiDifference.ts:35`). Mods come last. The comparison at the reference group still runs on `@pkmn`'s value, so the entry stays live and the stale rule still works.
   - Nature Power: PokeAPI holds null in every Gen 3 group. Read on 2026-12-06 from `https://pokeapi.co/api/v2/move/nature-power` (PokeAPI deploy `5787c890`): `accuracy` is null, and the one `past_values` entry, at x-y, has a null accuracy, so no past value changes it. No group differs from the reference row, so Ruby-Sapphire, Emerald, FireRed/LeafGreen, Colosseum and XD all ship `always`. The pret scripts support that value for the first three.
   - Egg groups: PokeAPI keeps no history of them, and no difference is ever applied (`scripts/history/compare.ts:224-238`). So scarlet-violet, The Teal Mask, The Indigo Disk, Legends: Z-A, Mega Dimension, and any other Gen 9 group all ship Grass.
   - Legends: Z-A and Mega Dimension have a check: PKHeX `9b5f0cb6` keeps one `personal_za` table and no separate Mega Dimension table. Read on 2026-12-06 with the layout in `PKHeX.Core/PersonalInfo/Info/PersonalInfo9ZA.cs` (0x50-byte rows, egg groups at 0x10 and 0x11, present flag at 0x1C), it gives Toedscool (948) and Toedscruel (949) Grass and Grass, and it marks both as not present in the game. So the check agrees with the swapped base there, and whether Z-A carries the record is a presence question for 005.
   - No check covers Colosseum, XD or Champions, and none is needed. Those groups held `@pkmn`'s value only because it was the generation base, and no check backed it there either. 004 never asks for a check per group: the base stands for the generation, and a group leaves it only through its own PokeAPI difference or a mod. The swap changes only which value source fills the base, so these groups follow it under that same rule. A mod that sets the field still wins, and none does today (Champions marks Toedscool and Toedscruel `Past` and sets no egg group).
   - The override swaps only a value that the base already ships. Whether a group carries the record at all is presence, from [Model what exists in each game](./005-presence-per-game.md), and the override does not change it.
   - A narrower scope fails. If only the keyed reference group changes, Toedscool ships Grass at scarlet-violet and Field in the DLC groups, which is a false history change. Ruby-Sapphire and Emerald would keep 95 against their own pret scripts. Entries keyed to other groups get no comparison, so they fail the build as stale.
4. Mods still go last, as in 004. A mod that sets this field in a group wins over the swapped base. 004's separate comparison of each mod with the PokeAPI difference is unchanged, so a disagreement there is still its own history conflict. None of the three keys has a mod today.
5. The existing closed-list checks cover overrides. If PokeAPI and `@pkmn` come to agree at the reference group, the key no longer conflicts, and the override fails the build as stale.
6. An entry may keep `@pkmn` against a contradicting check. Its reason must name the check and its pinned commit, state the contradiction, and give a cited reason the check does not apply, such as a different revision or a simulator device. No field marks this case, so only review enforces it.

### Scope

Only the three entries whose reasons record a contradicting check are in scope. The other 180 keep `@pkmn`. A sweep of every entry against the checks, including the accuracy rule above, belongs to the validation work on whether checks run automatically. No gap row is added, because PokeAPI supplies each game value. Spec 2.2 gets amended to say PokeAPI can win by this route. The build lands as its own task:

- **Let a conflict entry name PokeAPI as the winner** (task, blocked by nothing open). Add the `winner` field and its gates. In the resolver, swap the base for the keyed entity and field across the generation before the PokeAPI difference. Flip the three entries and amend spec 2.2. Tests cover a valid override, a missing citation, a bad prefix, a stale override after the sources agree, Nature Power `always` in Ruby-Sapphire and Emerald, and Toedscool Grass in The Teal Mask and The Indigo Disk.

### Excluded

- Keeping `@pkmn` for the three keys, which ships values the evidence shows are wrong.
- A missing marker with a gap row for the three keys, which drops a game value that PokeAPI supplies.
- pret or PKHeX as a value source, or a build that fetches them, including a gate that fetches the check to confirm PokeAPI's value. 004 bars fetching, and review enforces each reason.
- A stored-or-listed rule for `accuracy`. It ships bytes the battle never reads, against the Memento and Nightmare precedent.
- An override keyed to the reference group alone, which ships a false history change in the generation's other groups. Entries at non-reference keys are excluded too, since they fail as stale.
- Changing the base for a whole field, such as every egg group or every Gen 3 accuracy, to PokeAPI. The override swaps the base for one entity and one field only.
- A separate overrides file, or a required `winner` on every entry.
- An override that beats mods.

## Handoff

Branch `t3/settle-history-conflicts-checks-a2`. Attempt 2 of the council: rounds 1 and 2 of 5 used, 3 left. Report `## Audit` is still a placeholder (on APPROVE fill both attempts; attempt 1 ended at round 5 with claude 6, gemini 9, gpt 9).

Done in round 2 fixes: `accuracy` follows battle behaviour (report row 14), the override swaps the generation base for one entity and field (row 15), and the PokeAPI-match gate is declined (row 16). The pret facts are verified: no `accuracycheck` in `BattleScript_EffectNaturePower` in pokeruby (line 2394), pokeemerald (2288) or pokefirered (2283). Do not re-derive them.

Round 2 seats: gpt APPROVE 9. claude DISAPPROVE 6. gemini APPROVE 8 with one minor (item 4).

Open, in order:
1. Blocking (claude): Colosseum, XD, Z-A, Mega Dimension and Champions follow the swapped base as an "accepted inference" with no check. Plan: rebut. Those groups held `@pkmn`'s value only as the generation base, which no check backs either. The swap changes only which value source fills the base, and 004 never asks for a check per group. Put that reason into point 3.
2. Minor (claude): cite the PokeAPI read for Nature Power's null in every Gen 3 group (`https://pokeapi.co/api/v2/move/nature-power`, `past_values`, with a date).
3. Minor (claude): `personal_sv` covering The Teal Mask and The Indigo Disk is uncited. Cite it or label it as an inference.

4. Minor (gemini): report line 44 still says PokeAPI's row is the value "at that keyed reference group" and the `@pkmn` base is unchanged, which contradicts line 45 and point 3. Fix the wording.

Next round goes to claude, then a confirming round for gemini if a fix touches its hunks, then a confirming round if rounds allow. Read first: this ticket, then the report.
