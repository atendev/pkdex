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
- `species:toedscool:eggGroups:scarlet-violet` and `species:toedscruel:eggGroups:scarlet-violet` ship Grass. PKHeX `9b5f0cb6` `personal_sv` gives Grass only, and that table also covers The Teal Mask and The Indigo Disk, because they use the same game data. Through the override, every Gen 9 group ships Grass. Because scarlet-violet is the snapshot, the top-level value changes.

### Narrow override

[Decide source authority for historical values](./004-source-authority-and-conflicts.md) changes in one narrow way. A conflict entry can now name PokeAPI as the winner. Before this, every entry named `@pkmn`, and the 023 audit found no mechanism for any other winner (spec 2.2). The rest of 004 stands: `@pkmn` stays the base everywhere else, pret and PKHeX stay checks only, and there is still no vote. [Choose which fields carry history](./007-history-fields.md) is unchanged, and egg groups still compare like battle values. The change is one conflict decision, not a new source tier:

1. An entry in `exceptions/history-conflicts.json` may carry `winner: "pokeapi"`. That is the field's only allowed value, and an entry without it means `@pkmn` wins. The entry is allowed only when a cited check shows that `@pkmn`'s value is not the game's value for this key. That evidence takes `@pkmn` out for the key. Nothing is weighed or counted, and a check's agreement never selects a winner. PokeAPI then wins as the only other value source, on one condition: its value must be the value the check shows. If it is not, no value source holds the game's value, the override is not allowed, and the key is a gap under the map's gap rule, for whichever ticket finds it. No key is in that case today. The build never reads the check's value. The check is only evidence, which is how 004 already uses pret and PKHeX in exception reasons. A reviewed entry names one winner and cites its evidence, as 004 requires of every entry, and today 23 of the 183 entries cite pret or PKHeX the same way to back `@pkmn`. The build cannot verify the check, so review enforces that part.
2. Such an entry's reason starts `PokeAPI wins with <value>; @pkmn gives <value>.` It cites `pret/<repo> <sha>` or `PKHeX <sha>` and the file, and it says that the override covers the whole generation. The build checks the field value, the prefix and that a `pret/<repo> <sha>` or `PKHeX <sha>` citation is present. It does not fetch the check, and review enforces the file. Nature Power's reason names all three pret repos with their SHAs, says that `BattleScript_EffectNaturePower` in `data/battle_scripts_1.s` has no `accuracycheck`, and adds the FireRed/LeafGreen stored 0 from `src/data/battle_moves.h`.
3. The override swaps the base for one entity and one field in one generation. Every group of that generation takes PokeAPI's reference-group row as its base in place of `@pkmn`'s value. Then each group applies its own PokeAPI difference from that row, which is the 004 step, unchanged: it is measured only between PokeAPI's rows (`differenceFromReference`, `scripts/history/pokeapiDifference.ts:35`). Mods come last. The comparison at the reference group still runs on `@pkmn`'s value, so the entry stays live and the stale rule still works.
   - Nature Power: PokeAPI holds null in every Gen 3 group (its one past value, at x-y, leaves accuracy unchanged). No group differs from the reference row, so Ruby-Sapphire, Emerald, FireRed/LeafGreen, Colosseum and XD all ship `always`. The pret scripts support that value for the first three.
   - Egg groups: PokeAPI keeps no history of them, and no difference is ever applied (`scripts/history/compare.ts:224-238`). So scarlet-violet, The Teal Mask, The Indigo Disk, Legends: Z-A, Mega Dimension, and any other Gen 9 group all ship Grass.
   - No check covers Colosseum, XD, Legends: Z-A, Mega Dimension or Champions. Those groups held `@pkmn`'s value only because it was the generation base, so they follow the swapped base the same way. This is an accepted inference from the reference group. A mod that sets the field still wins, and none does today (Champions marks Toedscool and Toedscruel `Past` and sets no egg group).
   - The override swaps only a value that the base already ships. Whether a group carries the record at all is presence, from [Model what exists in each game](./005-presence-per-game.md), and the override does not change it.
   - A narrower scope fails. If only the keyed reference group changes, Toedscool ships Grass at scarlet-violet and Field in the DLC groups, which is a false history change. Ruby-Sapphire and Emerald would keep 95 against their own pret scripts. Entries keyed to other groups get no comparison, so they fail the build as stale.
4. Mods still go last, as in 004. A mod that sets this field in a group wins over the swapped base. 004's separate comparison of each mod with the PokeAPI difference is unchanged, so a disagreement there is still its own history conflict. None of the three keys has a mod today.
5. The existing closed-list checks cover overrides. If PokeAPI and `@pkmn` come to agree at the reference group, the key no longer conflicts, and the override fails the build as stale.
6. An entry may keep `@pkmn` against a contradicting check. Its reason must name the check and its pinned commit, state the contradiction, and give a cited reason the check does not apply, such as a different revision or a simulator device. No field marks this case, so only review enforces it.

### Scope

Only the three entries whose reasons record a contradicting check are in scope. The other 180 keep `@pkmn`. A sweep of every entry against the checks, including the accuracy rule above, belongs to the validation work on whether checks run automatically. No gap row is added, because PokeAPI supplies each game value. Spec 2.2 gets amended to say PokeAPI can win by this route. The build lands as its own task:

- **Let a conflict entry name PokeAPI as the winner** (task, blocked by nothing open). Add the `winner` field and its gates. In the resolver, swap the base for the keyed entity and field across the generation before the PokeAPI difference. Flip the three entries and amend spec 2.2. Tests cover a valid override, a missing citation, a bad prefix, a stale override after the sources agree, Nature Power `always` in Ruby-Sapphire and Emerald, and Toedscool Grass in The Teal Mask and Legends: Z-A.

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

Branch `t3/settle-history-conflicts-checks-r5`. Attempt 2 of the council: 1 of 5 rounds used, 4 left. Grilling is done; the Answer and the [decision report](../assets/045-conflicts-against-checks-report.md) are written, and the report's `## Audit` section is still a placeholder (fill it on APPROVE with both attempts; attempt 1 ended at round 5, claude 6, gemini 9, gpt 9).

Done in attempt 2: the override trigger is now "a cited check shows `@pkmn`'s value is not the game's value", with PokeAPI matching the check as a condition (report row 11). pret/pokeruby `5784633c` read: stores 95 (row 12). Done when declined, `.plan/README.md:27` (row 13). Point 3 now derives Ruby-Sapphire and Emerald 95: PokeAPI holds null in every Gen 3 group (live API: one past value at x-y, accuracy unchanged), so no difference from the reference row.

Round 1 seats: gpt APPROVE 9 (stale after the point 3 fix), claude DISAPPROVE 6, gemini DISAPPROVE 6.

Open, in order:
1. Blocking (gemini): scoping the egg-group override to scarlet-violet leaves Toedscool and Toedscruel with `@pkmn`'s Field in the other Gen 9 groups (Z-A groups, `scripts/history/compare.ts:17,197,225-238` passes only the reference and no difference), a false history change. Check which Gen 9 groups carry egg groups, then cover them or justify.
2. Minor (gemini): "the field records the listed value" conflicts with `exceptions/history-conflicts.json:825,845,850`, where Memento and Nightmare ship `always` from battle scripts despite a stored 100. If behaviour is the precedent, all Gen 3 Nature Power never rolls its own accuracy, which could mean `always` for Ruby-Sapphire and Emerald too. Settle which rule the field follows and make the Answer match.
3. Blocking (claude): the RS/E derivation. Fixed in point 3; send that hunk back for a re-check.
4. Minor (claude): PokeAPI matching the check has no build gate. Plan: decline, since 004 bars fetching checks and review enforces every reason.

Next round goes to all three seats. Read first: this ticket, the report, then `scripts/history/compare.ts` around lines 17, 134, 197 and 225.
