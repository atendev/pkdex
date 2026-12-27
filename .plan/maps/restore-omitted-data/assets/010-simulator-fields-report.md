# Decision report: which simulator values get fields

Ticket: [010](../tickets/010-simulator-fields.md). The owner answered one round on 2026-12-27, then turned auto mode on. A grilling subagent (`opus`) answered two more rounds in the owner's place.

## Decisions by the owner

| Question | Options | Choice |
| --- | --- | --- |
| CAP content | own folder and lookup; mixed in with a label; leave out | own folder and lookup |
| Pokéstar and MissingNo. | own folder; with CAP; as normal Pokémon; leave out | own folder |
| Tiers | separate dated files; on the forme; both | separate dated files |
| Refresh | weekly from Showdown; with `@pkmn` updates; monthly | weekly from Showdown |

## Decisions in auto mode

| Question | Options | Choice | Reason |
| --- | --- | --- | --- |
| Formats | all with rule texts; ban lists only; none | all, 48 marked as incomplete | plain data, in scope, about 0.2 MB |
| Ability ratings | with the tiers; on the record | with the tiers | an opinion, and it changes by itself |
| Random-battle sets | leave out; ship; research first | research first | the main thread proposed leaving them out; the subagent showed the map's scope does not allow that reason |
| Move values | named fields; one raw group | named fields | readable, and history works per field |
| Legendary split | two tags beside `legendary`; replace; none | beside | existing filters keep working |
| Type immunities and Hidden Power | both; immunities only; neither | both | small, and a spread is labelled as one example |
| `immuneTo` words | pkdex words; codes already in the data | codes | a move's ailment can be tested against a type |
| Z-Crystal base move, Choice lock, True Past tag | all; without the tag | all | none follows from shipped data |
| CAP depth | everything; basic record | everything | the owner asked for all that was left out |
| Views | on `dex.at` too; main dex only | main dex only | no version group fits |
| ID clash | build fails; build fails with a way to rename | with a way to rename | a later official name must not block releases |
| `asOf` | commit read; last commit that changed the files | last commit that changed the files | otherwise every week changes bytes |
| Unknown Pokémon | leave out and report; fail | leave out only if `@pkmn` does not know it either | hides no broken match |
| Tiers per game | nine files; nine plus 14 real games | nine plus 14 | nine alone would drop Brilliant Diamond and others |
| Empty doubles tier | Showdown's fallback; leave out | leave out | the fallback puts singles tiers in a doubles field |
| Legendary with neither tag | build fails; report line | report line | the two flags come from two sources |
| ADR | yes; no | ADR 0009 | hard to reverse, and replaces the old rule that CAP never ships |

## Checks run

Against `@pkmn` 0.11.2 and Showdown at `3d04c821`:

- 26 mods have a `formats-data.ts`: 8 generations, 14 real games shipped, 2 fan modes, and `gen8legends` and `gen9legends`, which hold no tier.
- Generations 1 to 3 state no doubles tier, yet the resolved data shows 10 to 16 different ones. That is the fallback.
- All 16 Hidden Power spreads give their type by the IV and the DV formula.
- No CAP ID equals an ordinary ID, no move has two field effects, and every move that recharges has the `recharge` flag.
- Ability ratings differ from Generation 9 on 18 to 34 abilities in each of Generations 3 to 8.
- The 46 events and 48 formats with functions come from earlier findings and were not recounted.

## Audit

Council approved in round 2 of 5. Seats: Claude (`claude-opus-5-6`) and Gemini (`gemini-4-neon`), each 5 or 6 in round 1 and 9 in round 2. GPT was skipped because 17 Copilot credits were left.

| Problem | Raised by | Level | Outcome |
| --- | --- | --- | --- |
| Formes with an `Illegal` singles tier were left out, which dropped nearly 400 National Dex tiers in Generation 9 | both | blocking | fixed: `singles` is optional and `Illegal` is dropped per slot |
| `canHatch` was said to follow from shipped data | Gemini | blocking | fixed: a species field on 426 species, since Manaphy breaks the rule |
| Special entries had no height, colour or `sourceIds` | Gemini | minor | fixed |
| 17 type immunities | both | minor | fixed: 13 in Generation 9 |
| 12 tagged items, not 13 | both | minor | rebutted: the thirteenth, Berserk Gene, has number 0, and `scripts/build/items.ts` takes only positive numbers |
| Where weather lengths come from, and which `noPPBoosts` values are read | Gemini | minor | fixed |

No problem was declined.

The council's fixes were made in auto mode. Not checked: whether every item flag follows from shipped fields was judged from `@pkmn` data, not from a built `data/` tree, and four CAP pages that may hold reuse terms did not load.
