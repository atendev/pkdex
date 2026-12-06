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

1. An entry in `exceptions/history-conflicts.json` may carry `winner: "pokeapi"`. That is the field's only allowed value, and an entry without it means `@pkmn` wins. The entry is allowed only when a cited check agrees with PokeAPI's value and contradicts `@pkmn`'s. The build never reads the check's value; the check is only evidence. This is not 004's excluded vote. No rule counts sources, and the build never picks a winner by majority. A reviewed entry names one winner and cites its evidence, which is what 004 already requires of every entry, and today 26 of the 183 entries cite pret or PKHeX the same way to back `@pkmn`. The build cannot verify that the check agrees, so review enforces that part.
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

Branch `t3/settle-history-conflicts-checks`. Grilling is done in auto mode (2 rounds, `sonnet` subagent, all 10 recommendations accepted). The `## Answer` above and the [decision report](../assets/045-conflicts-against-checks-report.md) are written. The report's `## Audit` section is still a placeholder.

Council: 4 rounds used, so round 5 is the last.
- gpt: APPROVE 10 (r4).
- gemini: APPROVE 8 (r4). Its one minor ("183 entries cite pret and PKHeX") is fixed to "26 of the 183".
- claude (haiku): DISAPPROVE 7 (r4). Blocking: the report ranked `@pkmn` below "two agreeing sources", which counts sources (004 bars a vote). It is fixed after r4: the report's Why bullet now says nothing is decided by counting, and the evidence is the game's own data, which 004 names as exception-reason evidence. Minor: a check picks the winner through review. Rebut with 004's text: the reason "names the source that wins and the evidence for it", and pret and PKHeX are "cited as evidence in exception reasons".

Left, in order:
1. Round 5 goes to all three seats, because the r4 fixes changed hunks. Rebuild the brief from council-audit's Brief section and send each seat the diff against `6f967d7` for the two files.
2. On APPROVE, fill the report's Audit section (rounds, scores, ledger, declined minors: keep-`@pkmn` path is review-only; Ruby-Sapphire 95 has no pokeruby check, so the base stands). Then run the Timing close, commit with [skip ci], push and return DONE. Surfaced: "Let a conflict entry name PokeAPI as the winner" | task | none.

Read first: this ticket and the report.
