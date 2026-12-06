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

Decided in auto mode. The main thread asked two rounds of questions, a grilling subagent on `sonnet` answered them, and a council audit checked the result. The full record is in [the decision report](../assets/045-conflicts-against-checks-report.md).

### What ships

PokeAPI wins the three keys where a cited check shows that `@pkmn`'s value is not the game's value for the group, and PokeAPI's value is the one the check shows:

- `move:nature-power:accuracy:firered-leafgreen` ships PokeAPI's null, which the history comparison reads as `always`, the same as a 0 (`scripts/history/compare.ts:134`). pret/pokefirered `ce6406d8` stores 0 in `src/data/battle_moves.h`, and its summary screen lists a 0 accuracy as `---` (`src/pokemon_summary_screen.c`). So the game's value is PokeAPI's, not `@pkmn`'s 95. pret/pokeruby `5784633c` and pret/pokeemerald `acea1ac9` store 95 for Ruby-Sapphire and Emerald. None of the three Gen 3 battle scripts checks Nature Power's own accuracy, so the groups differ in the stored and listed accuracy, not in battle behaviour. The field records that listed value. `@pkmn` holds one Gen 3 value, 95, and has no FireRed/LeafGreen mod, so it cannot show this group's difference.
- `species:toedscool:eggGroups:scarlet-violet` and `species:toedscruel:eggGroups:scarlet-violet` ship Grass. PKHeX `9b5f0cb6` `personal_sv` gives Grass only. Because scarlet-violet is the snapshot, the top-level value changes.

### Narrow override

[Decide source authority for historical values](./004-source-authority-and-conflicts.md) changes in one narrow way. A conflict entry can now name PokeAPI as the winner, where before every entry named `@pkmn`, and the 023 audit found no mechanism for anything else (spec 2.2). The rest of 004 stands: `@pkmn` stays the base, pret and PKHeX stay checks only, and there is still no vote. [Choose which fields carry history](./007-history-fields.md) is unchanged, and egg groups still compare like battle values. The change is one conflict decision, not a new source tier:

1. An entry in `exceptions/history-conflicts.json` may carry `winner: "pokeapi"`. That is the field's only allowed value, and an entry without it means `@pkmn` wins. The entry is allowed only when a cited check shows that `@pkmn`'s value is not the game's value for this group. That evidence is what takes `@pkmn` out for this key. Nothing is weighed or counted, and a check's agreement never selects a winner. PokeAPI then wins as the only other value source, on one condition: its value must be the value the check shows. If it is not, no value source holds the game's value, the override is not allowed, and the key is a gap under the map's gap rule, for whichever ticket finds it. No key is in that case today. The build never reads the check's value; the check is only evidence, which is how 004 already uses pret and PKHeX in exception reasons. A reviewed entry names one winner and cites its evidence, as 004 requires of every entry, and today 23 of the 183 entries cite pret or PKHeX the same way to back `@pkmn`. The build cannot verify the check, so review enforces that part.
2. Such an entry's reason starts `PokeAPI wins with <value>; @pkmn gives <value>.` and cites `pret/<repo> <sha>` or `PKHeX <sha>` and the file. The build checks the field value, the prefix and that a `pret/<repo> <sha>` or `PKHeX <sha>` citation is present. It does not fetch the check, and review enforces the file. The three flipped reasons name their files, for example `src/data/battle_moves.h` and `src/pokemon_summary_screen.c` in pret/pokefirered.
3. The override replaces only the keyed group's pre-mod value. It never becomes the generation's base. Every other group in the generation still takes the `@pkmn` base plus its own PokeAPI difference, which 004 computes from PokeAPI rows against the reference group's PokeAPI row and which the override does not touch. The generation base stays `@pkmn`'s 95 at every group, and at firered-leafgreen the override replaces it with PokeAPI's null. The difference is measured only between PokeAPI's own rows (`differenceFromReference`, `scripts/history/pokeapiDifference.ts:35`), so the override's value never enters it, and the reference row stays PokeAPI's firered-leafgreen null. PokeAPI holds null for Nature Power in every Gen 3 group (its one past value, at x-y, leaves accuracy unchanged), so Ruby-Sapphire's and Emerald's rows equal the reference row, there is no difference, and both take the base 95. PokeAPI's single Gen 3 null is right for firered-leafgreen only, which is why the override is keyed to that group. pret/pokeruby `5784633c` and pret/pokeemerald `acea1ac9` both store 95 in `src/data/battle_moves.c` and `src/data/battle_moves.h`, so the checks support that value for both groups. Only firered-leafgreen differs. In practice the override is a narrow amendment to 004's reference-group rule: at a keyed reference group, PokeAPI's row is the value rather than a difference.
4. Mods still go last, as in 004. A mod that sets this field in this group wins over the overridden value. 004's separate comparison of each mod with the PokeAPI difference is unchanged, so a disagreement there is still its own history conflict. None of the three keys has a mod today.
5. The existing closed-list checks cover overrides. An override whose key no longer conflicts, because PokeAPI and `@pkmn` now agree, fails the build as stale.
6. An entry may keep `@pkmn` against a contradicting check. Its reason must name the check and its pinned commit, state the contradiction, and give a cited reason the check does not apply, such as a different revision or a simulator device. No field marks this case, so only review enforces it.

### Scope

Only the three entries whose reasons record a contradicting check are in scope. The other 180 keep `@pkmn`. A sweep of every entry against the checks belongs to the validation work on whether checks run automatically. No gap row is added, because PokeAPI supplies each game value. Spec 2.2 gets amended to say PokeAPI can win by this route. The build lands as its own task:

- **Let a conflict entry name PokeAPI as the winner** (task, blocked by nothing open). Add the `winner` field and its gates, apply the override in the resolver at the keyed group before the reference-group diff, flip the three entries, and amend spec 2.2. Tests cover a valid override, a missing citation, a bad prefix, a stale override after the sources agree, and Nature Power staying 95 in Ruby-Sapphire and Emerald.

### Excluded

- Keeping `@pkmn` for the three keys, which ships values the evidence shows are wrong.
- A missing marker with a gap row for the three keys, which drops a game value that PokeAPI supplies.
- pret or PKHeX as a value source, or a build that fetches them.
- Changing the base for egg groups or for Gen 3 accuracy to PokeAPI for every group. The override changes the winner only at the three keyed groups.
- A separate overrides file, or a required `winner` on every entry.
- An override that beats mods or replaces the generation base.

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
