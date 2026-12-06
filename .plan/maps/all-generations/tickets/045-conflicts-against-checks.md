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

PokeAPI wins the three keys where a check contradicts `@pkmn` and agrees with PokeAPI:

- `move:nature-power:accuracy:firered-leafgreen` ships PokeAPI's null (never misses on its own), normalised by the existing accuracy transform rule. pret/pokefirered `ce6406d8` stores 0, and the move's battle script has no accuracy check, so the move never rolls accuracy itself. That is the behaviour PokeAPI's null describes. `@pkmn` holds one Gen 3 value, 95, which matches pret/pokeemerald `acea1ac9`. It has no FireRed/LeafGreen mod, so it cannot show this group's difference.
- `species:toedscool:eggGroups:scarlet-violet` and `species:toedscruel:eggGroups:scarlet-violet` ship Grass. PKHeX `9b5f0cb6` `personal_sv` gives Grass only. Because scarlet-violet is the snapshot, the top-level value changes.

### Narrow override

[Decide source authority for historical values](./004-source-authority-and-conflicts.md) changes in one narrow way. A conflict entry can now name PokeAPI as the winner, where before every entry named `@pkmn`, and the 023 audit found no mechanism for anything else (spec 2.2). The rest of 004 stands: `@pkmn` stays the base, pret and PKHeX stay checks only, and there is still no vote. [Choose which fields carry history](./007-history-fields.md) is unchanged, and egg groups still compare like battle values. The change is one conflict decision, not a new source tier:

1. An entry in `exceptions/history-conflicts.json` may carry `winner: "pokeapi"`. That is the field's only allowed value, and an entry without it means `@pkmn` wins. The entry is allowed only when a cited check agrees with PokeAPI's value and contradicts `@pkmn`'s. The build never reads the check's value; the check is only evidence. This is not 004's excluded vote. No rule counts sources, and the build never picks a winner by majority. A reviewed entry names one winner and cites its evidence, which is what 004 already requires of every entry, and today 23 of the 183 entries cite pret or PKHeX the same way to back `@pkmn`. The build cannot verify that the check agrees, so review enforces that part.
2. Such an entry's reason starts `PokeAPI wins with <value>; @pkmn gives <value>.` and cites `pret/<repo> <sha>` or `PKHeX <sha>` and the file. The build checks the field value, the prefix and that a `pret/<repo> <sha>` or `PKHeX <sha>` citation is present. It does not fetch the check, and review enforces the file. The three flipped reasons name their files, for example `src/data/battle_moves.h` and the Nature Power battle script in pret/pokefirered.
3. The override replaces only the keyed group's pre-mod value. It never becomes the generation's base. Every other group in the generation still takes the `@pkmn` base plus its own PokeAPI difference, which 004 computes from PokeAPI rows against the reference group's PokeAPI row and which the override does not touch. So Ruby-Sapphire and Emerald keep the Gen 3 base 95. pret/pokeemerald `acea1ac9` supports that value for Emerald, and no check was read for Ruby-Sapphire. Only firered-leafgreen differs. In practice the override is a narrow amendment to 004's reference-group rule: at a keyed reference group, PokeAPI's row is the value rather than a difference.
4. Mods still go last, as in 004. A mod that sets this field in this group wins over the overridden value. 004's separate comparison of each mod with the PokeAPI difference is unchanged, so a disagreement there is still its own history conflict. None of the three keys has a mod today.
5. The existing closed-list checks cover overrides. An override whose key no longer conflicts, because PokeAPI and `@pkmn` now agree, fails the build as stale.
6. An entry may keep `@pkmn` against a contradicting check. Its reason must name the check and its pinned commit, state the contradiction, and give a cited reason the check does not apply, such as a different revision or a simulator device. No field marks this case, so only review enforces it.

### Scope

Only the three entries whose reasons record a contradicting check are in scope. The other 180 keep `@pkmn`. A sweep of every entry against the checks belongs to the validation work on whether checks run automatically. No gap row is added, because each value has two sources that agree. Spec 2.2 gets amended to say PokeAPI can win by this route. The build lands as its own task:

- **Let a conflict entry name PokeAPI as the winner** (task, blocked by nothing open). Add the `winner` field and its gates, apply the override in the resolver at the keyed group before the reference-group diff, flip the three entries, and amend spec 2.2. Tests cover a valid override, a missing citation, a bad prefix, a stale override after the sources agree, and Nature Power staying 95 in Ruby-Sapphire and Emerald.

### Excluded

- Keeping `@pkmn` for the three keys, which ships values the evidence shows are wrong.
- A missing marker with a gap row, which throws away a value two sources agree on.
- pret or PKHeX as a value source, or a build that fetches them.
- Changing the base for egg groups or for Gen 3 accuracy to PokeAPI for every group. The override changes the winner only at the three keyed groups.
- A separate overrides file, or a required `winner` on every entry.
- An override that beats mods or replaces the generation base.

## Handoff

Branch `t3/settle-history-conflicts-checks-r5`. Grilling is done in auto mode (2 rounds, `sonnet` subagent, all 10 recommendations accepted). The `## Answer` above and the [decision report](../assets/045-conflicts-against-checks-report.md) are written. The report's `## Audit` section is still a placeholder.

Attempt 1 used all 5 council rounds and stopped without APPROVE. Round 5: gpt APPROVE 9, gemini APPROVE 9, claude (haiku) DISAPPROVE 6. A new attempt starts a new council with 5 rounds.

Open (claude seat):
- Blocking: Narrow override point 1 triggers `winner: "pokeapi"` when "a cited check agrees with PokeAPI's value and contradicts `@pkmn`'s", so the seat reads the winner as picked by two sources agreeing against one, the vote 004 excludes. The report's "nothing is decided by counting" bullet did not change its view. A likely fix: make the trigger "a cited check shows `@pkmn`'s value is not the game's value for this group", with PokeAPI's value required to match the check as a consistency condition, not as the reason PokeAPI wins.
- Minor: the ticket has no `## Done when` section, so the seat could not check one.
- Minor: Ruby-Sapphire keeps 95 with no pokeruby check read, and the planned test asserts it. The Answer discloses this.

Fixed in round 5: point 1 now says 23 of the 183 entries cite a check to back `@pkmn` (26 cite one; 3 are the flipped keys).

Read first: this ticket and the report.
