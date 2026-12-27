# Decision report: which species and item facts get fields

Ticket: [009](../tickets/009-species-item-fields.md). Interviewed the owner on 2026-12-27 in two rounds. The owner took the recommended option each time.

## Decisions by the owner

| Question | Options | Choice |
| --- | --- | --- |
| Pokémon Conquest | all in its own folder; Pokémon data only; leave out | all, own folder |
| Contest data layout | move plus lookup file; all on the move; separate file | move plus lookup file |
| PokeAPI's 210 fling powers | fill gaps; keep out | fill gaps, and Flower Sweet becomes 10 |
| Ride builds and Minior meteors | appearances with height; full formes; looks without height | appearances with height |
| PokeAPI's `forms_switchable` | only the new part; as given; leave out | only the new part |
| Simple facts (habitat, gender differences, mother, Dynamax, male-only hidden abilities, berries, nature flavours, boosts, Klutz, Pokéathlon, Battle Palace, event details) | accept all; accept without side modes | accept all |
| `eventOnly` and `@pkmn` wild catches | both, labelled; `eventOnly` only; neither | both, labelled |
| Xerneas's two modes | add both looks; skip | add both looks |
| Switch flag on Koraidon and Miraidon | yes, by a checked-in list; PokeAPI's only | yes, by a list |
| Conquest link limits | by warrior with zeros; by species with zeros; by warrior without zeros | by warrior, zeros kept |

## Decisions by the agent

| Question | Choice | Reason |
| --- | --- | --- |
| IDs and defaults for looks `@pkmn` lacks | PokeAPI's form identifier, default named in the crosswalk | The existing rule needs a `baseForme`, which these formes lack |
| Pokéathlon values that differ between appearances | the appearance carries its own | PokeAPI gives Burmy three different sets and Unown two |
| Hopo and Roseli berries | no `berry` | Their rows are empty of berry data |
| Which facts are history | male-only hidden ability and fling only | The others describe one game system or do not vary in the sources |
| `@pkmn` entries that belong to an appearance | the appearance holds its event, event-only flag or simulator encounter | One Vivillon and one Gastrodon entry had nowhere to go |
| Conquest evolution and transformation keys | one optional key per source column | The council asked for exact shapes |
| Reverse combos | not stored | Can be worked out |
| "Event distribution" in the glossary | widened | `@pkmn` also lists fixed in-game Pokémon there |

## Checks run

Against `@pkmn/dex` in the main checkout and PokeAPI's CSV files at commit `acf7a9d3`:

- Event sources: 32 `gen8bdsp`, 17 `gen8legends`, 6 `gen9legends`. Emerald eggs: 19.
- `maleOnlyHidden` counted 39 in each of Gen 3, 4 and 5 and 0 in Gen 6. The findings say 22, 31 and 39; this count includes species from later generations. Gen 5 agrees.
- All six other sweets have fling power 10 in `@pkmn`; Flower Sweet has 0.
- Contest rows: 467 moves, 354 with both effects, 113 with a super contest effect only.

## Audit

Round 1: Claude 7, Gemini 8. GPT was skipped: 17 Copilot credits left.

| Problem | Seat | Result |
| --- | --- | --- |
| Conquest `energy` has no values | Claude, blocking | fixed, and the research finding corrected |
| `archetype` missing on 38 warriors | Claude, minor | fixed |
| Evolution, transformation, skill, kingdom and episode shapes not spelled out | Claude and Gemini, minor | fixed |
| Vivillon (Pokéball) event and event-only entry unplaced | Gemini, minor | fixed, with the same place for Gastrodon (East Sea) |
| `maxLinks` clashes with the glossary's "link limit" | Gemini, minor | renamed `linkLimits` |
| Contest effect keys not stated | Gemini, minor | fixed |

Round 2: Claude 7, Gemini 9.

| Problem | Seat | Result |
| --- | --- | --- |
| Four events on Gastrodon (East Sea) had no place | Claude, blocking | fixed. A count over every `@pkmn` entry gives 1,513 events: 1,462 shipped, 46 on CAP or Pokéstar, 4 and 1 on the two appearances |

Round 3: Claude 9, Gemini 9. Approved. No problems declined.
