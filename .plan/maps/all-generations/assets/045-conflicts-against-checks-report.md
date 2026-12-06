# 045 Settle the history conflicts where a check contradicts the winner: decision report

Ticket: [045](../tickets/045-conflicts-against-checks.md). Mode: auto. The main thread wrote the questions and recommendations. A `sonnet` grilling subagent answered them in three rounds, and a council audit judged the result. Source: audit item L18 in the [023 ledger](./023-audit-ledger.md).

## Evidence in scope

In `exceptions/history-conflicts.json`, all 183 entries name `@pkmn` as the winner. Three reasons record a check that contradicts that winner:

| Key | `@pkmn` | PokeAPI | Check |
| --- | --- | --- | --- |
| `move:nature-power:accuracy:firered-leafgreen` | 95 | null | `BattleScript_EffectNaturePower` in `data/battle_scripts_1.s` runs no `accuracycheck` in pret/pokeruby `5784633c`, pret/pokeemerald `acea1ac9` or pret/pokefirered `ce6406d8`. Stored bytes, never read: 95, 95 and 0. |
| `species:toedscool:eggGroups:scarlet-violet` | Field | Grass | PKHeX `9b5f0cb6` `personal_sv` gives Grass only |
| `species:toedscruel:eggGroups:scarlet-violet` | Field | Grass | PKHeX `9b5f0cb6` `personal_sv` gives Grass only |

Gen 3's reference group is firered-leafgreen (`scripts/history/groups.ts`). The comparison runs there, and `@pkmn`'s Gen 3 data is Emerald-based. The comparison reads a null or 0 accuracy as `always` (`scripts/history/compare.ts:134`).

PokeAPI, read on 2026-12-06 from `https://pokeapi.co/api/v2/move/nature-power` (deploy `5787c890`): `accuracy` is null, and the one `past_values` entry, at x-y, has a null accuracy. So PokeAPI holds null in every Gen 3 group. PKHeX `9b5f0cb6` (committed 2026-12-03) keeps one `personal_sv` in `PKHeX.Core/Resources/byte/personal/` and no separate table for The Teal Mask or The Indigo Disk. That the one table also serves both DLCs is an inference from that absence. It also keeps one `personal_za` table for Legends: Z-A and no separate Mega Dimension table, so that `personal_za` also covers Mega Dimension is an inference from that absence. Read on 2026-12-06 with the layouts in `PKHeX.Core/PersonalInfo/Info/PersonalInfo9ZA.cs` and `PersonalInfo9SV.cs` (both 0x50-byte rows, egg groups at 0x10 and 0x11, present flag at 0x1C; Pikachu's row reads Field and Fairy as a sanity check), `personal_za` gives Toedscool (948) and Toedscruel (949) Grass and Grass and marks both not present, and `personal_sv` gives both Grass and Grass and marks both present.

## Decisions

| # | Question | Options | Choice | By |
| --- | --- | --- | --- | --- |
| 1 | What ships for the three keys? | keep `@pkmn`; PokeAPI's value; missing marker | PokeAPI's value | main thread recommended, grilling subagent accepted |
| 2 | How does this fit tickets 004 and 007? | narrow override chosen by cited check; checks become value sources; change the base for those fields | narrow override, a narrow amendment to 004: an entry can name PokeAPI as the winner. Checks stay evidence, there is no vote, and 007 is unchanged. The trigger was reworded in attempt 2 (row 11). | main thread, grilling subagent (added: a conflict decision, not a source tier) |
| 3 | Override shape | optional `winner: "pokeapi"`; separate overrides file; required `winner` on all entries | optional field | main thread, grilling subagent (added: stale rule stated) |
| 4 | Gate on an override | prefix and citation text check; reviewer only; fetch the check | text check on `winner`, the `PokeAPI wins with X; @pkmn gives Y.` prefix and a `pret/<repo> <sha>` or `PKHeX <sha>` citation | main thread, grilling subagent |
| 5 | Override scope | keyed group only; replaces the generation base | keyed group only. Superseded by row 15. | main thread, grilling subagent (added: ordering) |
| 6 | Re-audit the other 180 entries? | no; full research sweep | no. A new entry against a check takes the override or justifies keeping `@pkmn`. | main thread, grilling subagent |
| 7 | Where does the build land? | own task; fold into an overlay task | own task: "Let a conflict entry name PokeAPI as the winner" | main thread, grilling subagent (added: stale test) |
| 8 | Do mods still go last? | yes; override beats mods | yes | main thread, grilling subagent |
| 9 | Keeping `@pkmn` against a check | reason with a cited reason the check does not apply; forbid it | reason text, reviewer-enforced only | main thread, grilling subagent |
| 10 | Gap rows? | none; row for the disagreement | none | main thread, grilling subagent |
| 11 | What allows a `winner: "pokeapi"` entry? | a check that agrees with PokeAPI and contradicts `@pkmn`; a check that shows `@pkmn`'s value is not the game's, with PokeAPI's value required to match the check | the second. The check's evidence takes `@pkmn` out, PokeAPI wins as the only other value source, and the match is a condition, not a reason. If PokeAPI does not match, the key is a gap under the map's gap rule. | main thread, after the claude seat's blocking problem in attempt 1 round 5 |
| 12 | Ruby-Sapphire has no check behind its 95 | read pret/pokeruby; decline as disclosed | read pret/pokeruby `5784633c`: it stores 95 and its battle script has no accuracy check, as in Emerald and FRLG. Its reading is superseded by row 14. | main thread, after the claude seat's minor problem in round 5 |
| 13 | Add a `## Done when` section to the ticket? | add it; decline | decline. No ticket in this tracker has one; `.plan/README.md:27` defines a resolution as the decision, the reason and what was excluded. | main thread, after the claude seat's minor problem in round 5 |
| 14 | Which rule does `accuracy` follow? | battle behaviour (`always` when never rolled); stored or listed value; leave it unstated | battle behaviour. The Memento, Nightmare, Odor Sleuth and Mimic entries already follow it, and 004 classes accuracy as a battle value. All three Gen 3 scripts skip Nature Power's own roll, so it is `always` in every Gen 3 group. The reason names all three pret repos and SHAs. | main thread recommended, grilling subagent accepted (added: the citation), after the gemini seat's minor problem in attempt 2 round 1 |
| 15 | What does an override replace? | keyed reference group only; the generation base for that entity and field; entries at non-reference keys | the generation base for one entity and field. Each group then applies its own PokeAPI difference, and mods still go last. The comparison still runs on `@pkmn`'s value, so the stale rule holds. Grass ships in every Gen 9 group and `always` in every Gen 3 group. Groups with no check follow the swapped base (row 17). Entries at non-reference keys fail as stale. | main thread recommended, grilling subagent accepted (added: the reason says it covers the generation; presence is unchanged), after the gemini seat's blocking problem in attempt 2 round 1 |
| 16 | Add a build gate that PokeAPI matches the check? | decline; fetch the check | decline. 004 bars fetching checks. The build checks the field, the prefix and the citation, and review enforces the reason, as it does for the 23 entries that cite pret or PKHeX. | main thread recommended, grilling subagent accepted, after the claude seat's minor problem in attempt 2 round 1 |
| 17 | Do groups with no check (Colosseum, XD, Champions) need one before they follow the swapped base? | require a check per group; follow the base under 004's rule; key them out of the override | follow the base. They held `@pkmn`'s value only as the generation base, which no check backed either. 004 never asks for a check per group, and a group leaves the base only through its PokeAPI difference or a mod. The swap changes only which source fills the base. Legends: Z-A turned out to have a check, and Mega Dimension one by inference, since PKHeX keeps no separate table for it: `personal_za` gives Grass and marks both species not present. | main thread, rebutting the claude seat's blocking problem in attempt 2 round 2; the Z-A read answers its blocking problem in round 4 |
| 18 | Cite the PokeAPI read and the DLC coverage of `personal_sv` | cite both; label them as inferences | cite both: the PokeAPI read with its date and deploy hash, and the PKHeX directory at `9b5f0cb6`, which holds one `personal_sv` and no DLC table. The DLC coverage is labelled as an inference from that absence. `personal_za` is read (row 17). The Z-A test became The Indigo Disk, since neither species is present in Z-A or Champions. After round 5, Mega Dimension's coverage by `personal_za` is labelled as an inference too, and `PersonalInfo9SV.cs` is cited for the `personal_sv` read. | main thread, after the claude seat's two minor problems in attempt 2 round 2, two in round 3 and one in round 4; the claude and gemini seats' shared minor and one gemini minor in round 5 |

## Why

- Nothing is decided by counting sources, and a check's agreement never selects a winner. A check can only show that `@pkmn`'s value is not the game's value for a group. Here that evidence is the game's own data, read through a disassembly or PKHeX, and 004 names those checks as the evidence that exception reasons cite. That takes `@pkmn` out for the key. PokeAPI then wins as the only other value source, provided its value is the one the check shows; otherwise the key is a gap.
- For Nature Power, `accuracy` records battle behaviour, the same as the Memento and Nightmare entries. No Gen 3 battle script rolls Nature Power's own accuracy, so the game's value is `always` in every Gen 3 group, and the stored 95, 95 and 0 are never read. PokeAPI's null reads as `always`. `@pkmn`'s 95 is a simulator roll.
- For the egg groups, PKHeX reads `personal_sv` from the game's own data and gives Grass only. No cause for `@pkmn`'s Field is known. PKHeX keeps no separate table for the DLC groups, so Field is not the game's value for scarlet-violet or its DLC groups, and PokeAPI's Grass is.
- The build checks the field, the prefix and that a citation is present. Whether the cited check really agrees with PokeAPI is enforced by review, as is the keep-`@pkmn`-against-a-check path.
- The override is a narrow amendment to 004. An entry can now name PokeAPI as the winner, and then PokeAPI's reference-group row replaces `@pkmn`'s value as the generation base for that one entity and field. Everywhere else `@pkmn` stays the base. The checks-only rule, the no-vote rule, mods going last and 007 are unchanged. Every reason already has to name a winner and its evidence. The check never supplies a value, and the build never reads it.
- The override swaps the generation base for one entity and field, because the reference group stands for its generation. Changing only the keyed group would ship a false history change, with Grass at scarlet-violet and Field in the DLC groups, and 95 in Ruby-Sapphire and Emerald against their own scripts. PokeAPI's per-group difference still applies on top, and mods still go last. Groups with no check of their own follow the swapped base, because they held `@pkmn`'s value only as the base, which no check backed, and 004 never asks for a check per group.

## Surfaced

- **Let a conflict entry name PokeAPI as the winner** | task | blocked by none open. It adds the field and its gates, the generation-base swap, the stale rule, the three entry flips, the spec 2.2 amendment, and tests for a valid override, a missing citation, a bad prefix, a stale override, Nature Power `always` in Ruby-Sapphire and Emerald, and Toedscool Grass in The Teal Mask and The Indigo Disk.

## Audit

Gate: the runner's council audit (the repo defines no ticket loop of its own).

- Attempt 1: five rounds, no approval. Round 5: claude 6, gemini 9, gpt 9. Its problems became rows 11 to 13.
- Attempt 2: five rounds. Round 5: claude 8, gemini 8, gpt 10, all APPROVE. Its problems became rows 14 to 18. Two round 5 minors (one raised by claude and gemini) were fixed after that round.
- Attempt 3, round 1 (confirming): APPROVE. claude 8, gemini 9, gpt 10.

Declined minor (claude, attempt 3 round 1): the egg-group bullet states that Mega Dimension ships Grass without the inference label. That bullet describes what the build ships from the swapped base, which holds whether or not `personal_za` covers Mega Dimension. Point 3 labels the check's coverage as an inference.
