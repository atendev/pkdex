# Decision report: how random-battle sets ship

Ticket: [024](../tickets/024-random-battle-shape.md). Auto mode: a grilling subagent (`opus`) answered one round in the owner's place on 2026-12-27, and one more question after the first audit round.

## Decisions in auto mode

| Question | Options | Choice | Reason |
| --- | --- | --- | --- |
| Files | by ruleset and kind; by format ID; Showdown's names | ruleset and kind, folder `random-battles/` | formats rotate and share files; the main thread's `random-sets/` did not describe matchups |
| Pool shape | one shape; four source shapes | one shape | one reader for 18 files, nothing lost |
| Generation 1 repeats | keep; weight map | keep | lossless |
| Roles | Showdown's strings; slugs | strings | labels, not keys |
| Factory file | `pools` list; two shapes | `pools` list | one shape for tiered and untiered files |
| `Mono` | as a tier; own flag | `monotype: true` | the subagent's correction: it is not a tier |
| `limEevee` | `oneOfGroup`; `sharedLimit` | `sharedLimit` | no named group exists |
| `usage` | keep; merge into `weight` | merge | the generator uses them the same way |
| Factory set values | always lists; string or list | always lists | one type per field |
| Moves of a factory set | `moves`; `moveSlots` | `moveSlots` | `moves` is a flat list on trainers |
| Typed Hidden Power | move plus type; a string that is no move ID; a type list on the set | move plus type | every ID stays valid, and the type stays in its slot. The first draft wrongly took `hidden-power-fire` for a pkdex ID |
| No item | `null`; flag; leave out | `null` | keeps the alternative and its equal chance |
| Matchups | unpack; packed; both | unpack | 46 KiB for readable records |
| Hidden Power type | ship; drop | drop | unused in Generation 9 |
| Palafin (Hero) | as written; Palafin | Palafin | Hero cannot be brought to a battle |
| Nickname | ship; drop | drop | repeats the species name; ticket 019 dropped nicknames |
| Crosswalk | one scoped entry; follow Showdown's aliases; own table | one scoped entry | aliases include nicknames and would hide wrong names |
| Unknown name in a set | drop the set or matchup; drop the name; fail | drop the set or matchup | a trimmed set is one Showdown never wrote |
| Unknown key or field | fail; report | fail | silent loss is what this map undoes |
| Matchup ID | none; invented | none | the source has none |
| Format link | in the docs; in the data | in the docs | the link is in code and changes |
| ADR | new; line in ADR 0009 | line in ADR 0009 | same rule, more data |

## Trial conversion

A throwaway script turned all 28 files at Showdown `3d04c821` into these shapes, with `@pkmn/dex` 0.11.2 for names. It stops on any key, flag, nickname or packed field it does not know, on any alias, and on two keys for one forme. One rule turns typed Hidden Power names into the object.

- All 28 files converted. The crosswalk entry was used once. The only unknown name was `mysteria`.
- Counts match ticket 020: 146, 141, 220, 295, 388, 482, 574, 577, 449, 296, 509, 501, 373, 369, 245, 498 and 263 formes in the ordinary pools; 1,002, 1,686, 593 and 630 Battle Factory sets; 410, 250 and 364 BSS sets; 174 sets in 1v1; 663 matchups with 7,956 members. CAP has 40 of 41 formes, and 31 formes with 56 sets.
- Every forme, move, item and ability in the 26 ordinary files, 166,948 references, matches an ID in a built pkdex data tree. The CAP files have no built data to check against.
- Size: 4,462 KiB raw. Compressed with gzip -9: 595 KiB file by file, 582 KiB as one tar. Matchups alone: 189 KiB packed, 234 KiB as records.
- The files lack the header fields, so the size is an estimate.
- Defaults checked in code. Factory: `gen7`, `gen8` and `gen9/teams.ts` spread a set's EVs over zeros and its IVs over 31s, and Generation 6 writes `item || ''`. Matchups: `@pkmn/sim` `pokemon.js:149` fills missing EVs with 0, and `randomDraftFactoryTeam` in `gen9/teams.ts` sets `teraCaptain` from the nickname, reverts battle-only formes and passes no Hidden Power type.

## Audit

Round 1: Gemini approved (8), Claude disapproved (6). GPT was skipped for lack of Copilot credits.

| Problem | Seat | Kind | Result |
| --- | --- | --- | --- |
| Typed Hidden Power moves had no shape and no matching pkdex ID | Claude | blocking | fixed: move plus type |
| The trial let typed Hidden Power through without saying so | Claude | blocking | fixed: rule stated, and every ID checked against built data |
| `sharedLimit` described the intent, not what the generator does | Claude | minor | fixed |
| `megaOnly` and `zMoveOnly` had no meaning stated | Claude | minor | fixed |
| One nickname rule covered both factory sets and matchups | Gemini | minor | fixed: two rules |
| The crosswalk schema does not accept the new entry yet | Gemini | minor | fixed: noted for the build |

Round 2: both seats approved, Claude (9) and Gemini (10), with no problems. Nothing was declined.
