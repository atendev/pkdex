# Decision report: Choose which fields carry history

Ticket: [Choose which fields carry history](../tickets/007-history-fields.md). Run in auto mode on 2026-12-02. The main thread drafted two rounds of questions with options and a recommendation each. A grilling subagent on `sonnet` answered them. The council audit ran in single mode with only the Claude seat (`haiku`). It disapproved in rounds 1 to 3 and approved in round 4 with a score of 8. The Gemini and GPT seats were skipped.

## Measurements

The main thread ran these scripts against `@pkmn/dex` 0.10.11 (`/tmp/wf007/size.cjs`, `pergen.cjs`, `fields.cjs`, `names.cjs`). It also queried the live PokeAPI GraphQL endpoint.

- These Gen 1 to 8 values differ from Gen 9 for the same ID. Moves: power 336, flags 321, PP 153, accuracy 144, type 132, category 127, target 38, priority 37. Species: abilities 1,355, base stats 338, types 85, egg groups 44. Weight, height, gender ratio and colour: 0. Items: Natural Gift 171, Fling 3. Names: 0 apart from Hidden Power's simulator suffix.
- Older effect text covers 311 moves, 107 abilities and 65 items. That is 1,003 distinct texts of about 317k characters. The snapshot text is about 352k characters. The 1.6 MB raw figure counts each changed text once per group of its generation. It uses the group counts per generation 4, 2, 5, 3, 2, 2, 3, 5 and 6 (32 groups), plus 60 bytes of overhead per entry.
- PokeAPI effect-change prose has 80 rows and about 15k characters. `itemprice` has 291 rows for 24 items, with no duplicate (item, group) pairs, and every row is in Pokédollars. 14 items have a scarlet-violet row. `purchase_price` is null on unsold items, and `sell_price` is 0 on 6 rows.

## Decisions

| # | Question | Options | Choice | Made by |
|---|---|---|---|---|
| 1 | What makes a field a history field | (a) a source can give a different value by group, (b) only observed differences, (c) every field | (a), with a gap row when a value is known or likely to differ and no source supplies it | main thread recommended, grilling subagent accepted |
| 2 | Forme fields | the proposed split | accepted: `types`, `baseStats`, `abilities`, `evYield` carry history. Height, weight and base experience are current-only with gap rows. Events, held items and sprites are keyed elsewhere | grilling subagent accepted |
| 3 | Shape of the unreleased hidden ability mark | (a) a separate boolean field, (b) `abilities.H` as an object, (c) a list of slots | (a) `hiddenAbilityUnreleased`, present only when true, never `false` | grilling subagent accepted and added the "never false" rule |
| 4 | Species fields | the proposed split | `eggGroups` carries history from `@pkmn` and is checked against PokeAPI at reference groups. A new gap row covers hatch cycles | grilling subagent accepted |
| 5 | Move fields | the proposed split | accepted. Effect chance sits inside `statChanges` and `ailments` | grilling subagent accepted and asked about effect chance, which round 2 settled |
| 6 | Ability fields | the proposed split | `effect`, `shortEffect` and `flags` carry history | grilling subagent accepted |
| 7 | Type, nature and item fields | the proposed split | `damageTaken`, item `effect`, `shortEffect`, `fling` and `naturalGift` carry history. A new gap row covers the bag pocket | grilling subagent accepted |
| 8 | Item price | (a) add a history field, (b) gap row only | (a) `price?: { buy?: number; sell: number }`. It is absent in groups with no row and absent from the snapshot for 10 items | grilling subagent chose (a) with checks, and the main thread checked duplicates and zero prices |
| 9 | Effect text per era | (a) `@pkmn` per generation, (b) snapshot only, (c) PokeAPI prose only | (a). The schema reference states that the granularity is per generation | grilling subagent accepted |
| 10 | PokeAPI effect-change prose | (a) do not ship, (b) a separate field, (c) a fallback | (a). A gap row covers splits inside a generation | grilling subagent accepted |
| 11 | Copyright for prose per era | (a) the redaction key stays and removes the field in every overlay, (b) the key gains a version group | (a) | grilling subagent accepted |
| 12 | SV patch-state mods | (a) drop as value sources, (b) keep as conflict evidence, (c) cited evidence only | (a). `gen8dlc1` gets the same rule, and NOTICE and the manifest do not change | grilling subagent accepted |
| 13 | Name history | (a) current-only with a gap row, (b) no row | (a) for moves, abilities and items. Other names are current-only with no row | grilling subagent accepted, and the main thread added the basis after audit round 2 |
| 14 | Event distributions | (a) settle here as not a history field, (b) leave as fog | (a). The map's fog item is settled | grilling subagent accepted |
| 15 | Marking history fields | (a) an `@history` TSDoc tag, (b) a table file, (c) leave to 010 | (a). A tagged field that no overlay uses does not fail the build | grilling subagent accepted and added that rule |
| 16 | Obsolete gap rows | (a) append only and list obsolete rows for 014, (b) edit now | (a) | grilling subagent accepted |
| R2-1 | Price absence | as proposed | an overlay may add a field the snapshot lacks | grilling subagent |
| R2-2 | Overlay reading rule | as proposed | a field missing from an overlay means the snapshot value applies. An explicit absent marker is distinct from an empty value, and 010 decides its form | grilling subagent accepted |
| R2-3 | Records keyed elsewhere | as proposed | learnsets, encounters, dexes, locations, sprites and evolutions are not history fields | grilling subagent accepted |
| R2-4 | `introducedIn` against presence | as proposed | the check belongs to 005 or 012 | grilling subagent accepted |
| R2-5 | Effect chance | fail when a move has both fields, or fail only when it is ambiguous | fail only when the chance could belong to either field | grilling subagent chose the narrower rule |
| R2-6 | Dropped mods and notices | as proposed | no value ships from them, and nothing else changes | grilling subagent accepted |
| R2-7 | Dating per-era text | as proposed | the schema reference states the per-generation granularity | grilling subagent accepted |

The main thread also added one sentence to the Version group overlay entry in `CONTEXT.md`. A value present in a group and absent from the snapshot, or the reverse, counts as a difference.

## Audit

| Round | Verdict | Score | Problems | Outcome |
|---|---|---|---|---|
| 1 | DISAPPROVE | 7 | blocking: `name` unclassified on four records | fixed |
| 2 | DISAPPROVE | 7 | blocking: six records covered by one sentence. Minor: no basis given for the `name` claim | both fixed. Each record now has a row, and the `@pkmn` name count is cited |
| 3 | DISAPPROVE | 6 | blocking: `Appearance` missing. Minor: `name` on other records, Encounter fields | all fixed, and every nested record is now classified |
| 4 | APPROVE | 8 | two minor | both declined |

Declined minor problems:

- The question of whether a patch-state mod's availability list is evidence of presence goes to [Model what exists in each game](../tickets/005-presence-per-game.md). Presence belongs to that sibling ticket, which runs in parallel.
- The ticket does not show how the 1.6 MB figure was computed. The figure is an estimate, because [Choose the storage layout for history](../tickets/010-storage-and-schema-version.md) decides the layout. This report gives the group counts behind it.

## Left to sibling tickets

- [Model what exists in each game](../tickets/005-presence-per-game.md): presence per group, the check that presence never comes before `introducedIn`, and patch-state availability as presence evidence.
- [Represent mechanics that did not exist yet](../tickets/006-missing-mechanics.md): how a history field reads in a group that lacks the mechanic.
- [Choose the storage layout for history](../tickets/010-storage-and-schema-version.md): the form of the absent marker, and deduplication of per-era text.
