# 045 Settle the history conflicts where a check contradicts the winner: decision report

Ticket: [045](../tickets/045-conflicts-against-checks.md). Mode: auto. The main thread wrote the questions and recommendations. A `sonnet` grilling subagent answered them in two rounds, and a council audit judged the result. Source: audit item L18 in the [023 ledger](./023-audit-ledger.md).

## Evidence in scope

In `exceptions/history-conflicts.json`, all 183 entries name `@pkmn` as the winner. Three reasons record a check that contradicts that winner:

| Key | `@pkmn` | PokeAPI | Check |
| --- | --- | --- | --- |
| `move:nature-power:accuracy:firered-leafgreen` | 95 | null | pret/pokefirered `ce6406d8` stores 0 (`src/data/battle_moves.h`) and lists it as `---` (`src/pokemon_summary_screen.c`). pret/pokeruby `5784633c` (`src/data/battle_moves.c`) and pret/pokeemerald `acea1ac9` (`src/data/battle_moves.h`) store 95. No Gen 3 battle script checks Nature Power's own accuracy. |
| `species:toedscool:eggGroups:scarlet-violet` | Field | Grass | PKHeX `9b5f0cb6` `personal_sv` gives Grass only |
| `species:toedscruel:eggGroups:scarlet-violet` | Field | Grass | PKHeX `9b5f0cb6` `personal_sv` gives Grass only |

Gen 3's reference group is firered-leafgreen (`scripts/history/groups.ts`). The comparison runs there, and `@pkmn`'s Gen 3 data is Emerald-based. The comparison reads a null or 0 accuracy as `always` (`scripts/history/compare.ts:134`).

## Decisions

| # | Question | Options | Choice | By |
| --- | --- | --- | --- | --- |
| 1 | What ships for the three keys? | keep `@pkmn`; PokeAPI's value; missing marker | PokeAPI's value | main thread recommended, grilling subagent accepted |
| 2 | How does this fit tickets 004 and 007? | narrow override chosen by cited check; checks become value sources; change the base for those fields | narrow override, a narrow amendment to 004: an entry can name PokeAPI as the winner. Checks stay evidence, there is no vote, and 007 is unchanged. The trigger was reworded in attempt 2 (row 11). | main thread, grilling subagent (added: a conflict decision, not a source tier) |
| 3 | Override shape | optional `winner: "pokeapi"`; separate overrides file; required `winner` on all entries | optional field | main thread, grilling subagent (added: stale rule stated) |
| 4 | Gate on an override | prefix and citation text check; reviewer only; fetch the check | text check on `winner`, the `PokeAPI wins with X; @pkmn gives Y.` prefix and a `pret/<repo> <sha>` or `PKHeX <sha>` citation | main thread, grilling subagent |
| 5 | Override scope | keyed group only; replaces the generation base | keyed group only, other groups keep the `@pkmn` base plus their own PokeAPI difference. Ruby-Sapphire and Emerald keep 95, which pret/pokeruby and pret/pokeemerald both store (row 12). | main thread, grilling subagent (added: ordering) |
| 6 | Re-audit the other 180 entries? | no; full research sweep | no. A new entry against a check takes the override or justifies keeping `@pkmn`. | main thread, grilling subagent |
| 7 | Where does the build land? | own task; fold into an overlay task | own task: "Let a conflict entry name PokeAPI as the winner" | main thread, grilling subagent (added: stale test) |
| 8 | Do mods still go last? | yes; override beats mods | yes | main thread, grilling subagent |
| 9 | Keeping `@pkmn` against a check | reason with a cited reason the check does not apply; forbid it | reason text, reviewer-enforced only | main thread, grilling subagent |
| 10 | Gap rows? | none; row for the disagreement | none | main thread, grilling subagent |
| 11 | What allows a `winner: "pokeapi"` entry? | a check that agrees with PokeAPI and contradicts `@pkmn`; a check that shows `@pkmn`'s value is not the game's, with PokeAPI's value required to match the check | the second. The check's evidence takes `@pkmn` out, PokeAPI wins as the only other value source, and the match is a condition, not a reason. If PokeAPI does not match, the key is a gap under the map's gap rule. | main thread, after the claude seat's blocking problem in attempt 1 round 5 |
| 12 | Ruby-Sapphire has no check behind its 95 | read pret/pokeruby; decline as disclosed | read pret/pokeruby `5784633c`: it stores 95 and its battle script has no accuracy check, as in Emerald and FRLG. The FRLG reason now rests on the stored and listed 0, which the comparison reads as `always`, not on battle behaviour. | main thread, after the claude seat's minor problem in round 5 |
| 13 | Add a `## Done when` section to the ticket? | add it; decline | decline. No ticket in this tracker has one; `.plan/README.md:27` defines a resolution as the decision, the reason and what was excluded. | main thread, after the claude seat's minor problem in round 5 |

## Why

- Nothing is decided by counting sources, and a check's agreement never selects a winner. A check can only show that `@pkmn`'s value is not the game's value for a group. Here that evidence is the game's own data, read through a disassembly or PKHeX, and 004 names those checks as the evidence that exception reasons cite. That takes `@pkmn` out for the key. PokeAPI then wins as the only other value source, provided its value is the one the check shows; otherwise the key is a gap.
- For Nature Power, pret/pokefirered stores 0 and lists it as `---`, and the comparison reads a 0 or null accuracy as `always`, so PokeAPI's null is the game's value. All three Gen 3 battle scripts skip Nature Power's own accuracy check, so the groups differ in the stored and listed accuracy, not in battle behaviour, and the field records the listed value. `@pkmn` holds one Gen 3 value, 95, which pret/pokeruby and pret/pokeemerald store, and it has no FireRed/LeafGreen mod, so it cannot show the group's difference.
- For the egg groups, PKHeX reads `personal_sv` from the game's own data and gives Grass only. No cause for `@pkmn`'s Field is known. Field is not the game's value for scarlet-violet, and PokeAPI's Grass is.
- The build checks the field, the prefix and that a citation is present. Whether the cited check really agrees with PokeAPI is enforced by review, as is the keep-`@pkmn`-against-a-check path.
- The override is a narrow amendment to 004. An entry can now name PokeAPI as the winner, and at that keyed reference group PokeAPI's row is the value rather than a difference. The `@pkmn` base, the checks-only rule, the no-vote rule, mods going last and 007 are unchanged. Every reason already has to name a winner and its evidence. The check never supplies a value, and the build never reads it.
- Scoping the override to the keyed group keeps per-group history right. Overriding the Gen 3 base would contradict pret/pokeruby and pret/pokeemerald, the checks that support keeping 95 elsewhere.

## Surfaced

- **Let a conflict entry name PokeAPI as the winner** | task | blocked by none open. It adds the field and its gates, the resolver ordering, the stale rule, the three entry flips, the spec 2.2 amendment, and tests for a valid override, a missing citation, a bad prefix, a stale override and Nature Power 95 in Ruby-Sapphire and Emerald.

## Audit

See below, filled after the council.
