# 045 Settle the history conflicts where a check contradicts the winner: decision report

Ticket: [045](../tickets/045-conflicts-against-checks.md). Mode: auto. The main thread wrote the questions and recommendations. A `sonnet` grilling subagent answered them in two rounds, and a council audit judged the result. Source: audit item L18 in the [023 ledger](./023-audit-ledger.md).

## Evidence in scope

In `exceptions/history-conflicts.json`, all 183 entries name `@pkmn` as the winner. Three reasons record a check that contradicts that winner:

| Key | `@pkmn` | PokeAPI | Check |
| --- | --- | --- | --- |
| `move:nature-power:accuracy:firered-leafgreen` | 95 | null | pret/pokefirered `ce6406d8` stores 0, and the battle script has no accuracy check. pret/pokeemerald `acea1ac9` stores 95. |
| `species:toedscool:eggGroups:scarlet-violet` | Field | Grass | PKHeX `9b5f0cb6` `personal_sv` gives Grass only |
| `species:toedscruel:eggGroups:scarlet-violet` | Field | Grass | PKHeX `9b5f0cb6` `personal_sv` gives Grass only |

Gen 3's reference group is firered-leafgreen (`scripts/history/groups.ts`). The comparison runs there, and `@pkmn`'s Gen 3 data is Emerald-based.

## Decisions

| # | Question | Options | Choice | By |
| --- | --- | --- | --- | --- |
| 1 | What ships for the three keys? | keep `@pkmn`; PokeAPI's value; missing marker | PokeAPI's value | main thread recommended, grilling subagent accepted |
| 2 | How does this fit tickets 004 and 007? | narrow override chosen by cited check; checks become value sources; change the base for those fields | narrow override, a narrow amendment to 004: an entry can name PokeAPI as the winner. Checks stay evidence, there is no vote, and 007 is unchanged. | main thread, grilling subagent (added: a conflict decision, not a source tier) |
| 3 | Override shape | optional `winner: "pokeapi"`; separate overrides file; required `winner` on all entries | optional field | main thread, grilling subagent (added: stale rule stated) |
| 4 | Gate on an override | prefix and citation text check; reviewer only; fetch the check | text check on `winner`, the `PokeAPI wins with X; @pkmn gives Y.` prefix and a `pret/<repo> <sha>` or `PKHeX <sha>` citation | main thread, grilling subagent |
| 5 | Override scope | keyed group only; replaces the generation base | keyed group only, other groups keep the `@pkmn` base plus their own PokeAPI difference. Ruby-Sapphire and Emerald keep 95 (pret/pokeemerald checked; no pret/pokeruby check was read). | main thread, grilling subagent (added: ordering) |
| 6 | Re-audit the other 180 entries? | no; full research sweep | no. A new entry against a check takes the override or justifies keeping `@pkmn`. | main thread, grilling subagent |
| 7 | Where does the build land? | own task; fold into an overlay task | own task: "Let a conflict entry name PokeAPI as the winner" | main thread, grilling subagent (added: stale test) |
| 8 | Do mods still go last? | yes; override beats mods | yes | main thread, grilling subagent |
| 9 | Keeping `@pkmn` against a check | reason with a cited reason the check does not apply; forbid it | reason text, reviewer-enforced only | main thread, grilling subagent |
| 10 | Gap rows? | none; row for the disagreement | none | main thread, grilling subagent |

## Why

- Nothing is decided by counting sources. The question for each key is whether there is evidence that `@pkmn`'s value is wrong for that group. Here the evidence is the game's own data, read through a disassembly or PKHeX, and 004 names those checks as the evidence that exception reasons cite. For Nature Power the agreement is in behaviour: pret's stored 0, with no accuracy check in the battle script, means the move never rolls accuracy itself, and that is what PokeAPI's null means. `@pkmn` holds one Gen 3 value, which matches pret/pokeemerald's 95, and it has no FireRed/LeafGreen mod, so it cannot show the group's difference. For the egg groups, PKHeX reads `personal_sv` from the game's own data. No cause for `@pkmn`'s Field is known. The game data shows Grass, so Field is wrong for scarlet-violet, and PokeAPI is the only value source that holds the game's value.
- The build checks the field, the prefix and that a citation is present. Whether the cited check really agrees with PokeAPI is enforced by review, as is the keep-`@pkmn`-against-a-check path.
- The override is a narrow amendment to 004. An entry can now name PokeAPI as the winner, and at that keyed reference group PokeAPI's row is the value rather than a difference. The `@pkmn` base, the checks-only rule, the no-vote rule, mods going last and 007 are unchanged. Every reason already has to name a winner and its evidence. The check never supplies a value, and the build never reads it.
- Scoping the override to the keyed group keeps per-group history right. Overriding the Gen 3 base would contradict pret/pokeemerald, the check that supports keeping 95 elsewhere.

## Surfaced

- **Let a conflict entry name PokeAPI as the winner** | task | blocked by none open. It adds the field and its gates, the resolver ordering, the stale rule, the three entry flips, the spec 2.2 amendment, and tests for a valid override, a missing citation, a bad prefix, a stale override and Nature Power 95 in Ruby-Sapphire and Emerald.

## Audit

See below, filled after the council.
