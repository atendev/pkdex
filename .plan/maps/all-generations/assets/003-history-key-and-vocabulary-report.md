# Decision report: Define the history key and vocabulary

Ticket: [003](../tickets/003-history-key-and-vocabulary.md). Date: 2026-12-02. Mode: auto. The main thread ran `grilling` and `domain-modeling` and wrote each question with options and a recommendation. One grilling subagent on `sonnet` answered two rounds. The council ran in single mode, so only the Claude seat sat. The Gemini and GPT seats were skipped.

## Outputs

- `docs/adr/0002-history-keyed-by-version-group.md`, new. It supersedes the generation-overlay consequence of ADR 0001.
- `docs/adr/0001-species-and-forme-split.md`, one pointer added to the superseded bullet.
- `CONTEXT.md`, with Generation overlay removed and the history terms added.
- The ticket's `## Answer`.

## Decisions

| # | Question | Options | Choice | Made by |
|---|---|---|---|---|
| 1 | What is the unit of history? | (entity, version group); generation overlays with version-group exceptions; (entity, game) | (entity, version group). Values change inside a generation, and every per-game dataset pkdex ships uses version groups | grilling subagent, accepting the recommendation |
| 2 | How does a value known only per generation map onto version groups? | Apply it to every group of the generation; give it only to the reference group; apply it and mark each value | Apply it to every group of the generation, side games and DLC groups included, unless a group source overrides it. Record granularity per (field, version group), not per value | grilling subagent, accepting the recommendation |
| 3 | Is there a value order across version groups? | None, each group resolves on its own; a total order with inheritance; a tree of parent groups | None. PokeAPI's order is used only in the PokeAPI difference step and for display | grilling subagent, accepting the recommendation |
| 4 | Which generation does a side game or DLC group belong to? | PokeAPI's `generation`; a curated table | PokeAPI's `generation`, as shipped | grilling subagent, accepting the recommendation |
| 5 | Do DLC groups get their own key? | Own key; folded into the base group | Own key, resolved like any group | grilling subagent, accepting the recommendation |
| 6 | Which patch state does a group show? | Final patch; patch states mapped onto DLC groups; patch as a second key | Final patch. Earlier patch states are not modelled | grilling subagent, accepting the recommendation |
| 7 | What is the snapshot? | Unchanged `@pkmn` Gen 9 values, defined as scarlet-violet's final patch; the latest group (Champions); no snapshot | Scarlet-violet's resolved values in its final patch. An entity absent there keeps its last `@pkmn` Gen 9 values. No separate "snapshot version group" term | grilling subagent (round 2 merged the two terms) |
| 8 | Does a group hold a value for an entity it lacks? | No, only where present; yes, always | No. The presence rule belongs to [Model what exists in each game](../tickets/005-presence-per-game.md) | grilling subagent, accepting the recommendation |
| 9 | Do `introducedIn`, `availability` and the event `generation` change? | No; re-key by version group | No. They are entity facts or snapshot-relative | grilling subagent, accepting the recommendation |
| 10 | Which terms go into `CONTEXT.md`? | The proposed list | History field, Version group overlay, Generation value, Reference group, Value granularity, Side game, DLC group. Snapshot, Game and Version group redefined. Generation overlay removed | grilling subagent, with changes: Mega Dimension only as a DLC group, Side game as a classification only |
| 11 | How is the overlay ADR superseded? | New ADR 0002 with a pointer in 0001; edit 0001 in place; no ADR | New ADR 0002 and a one-line pointer in 0001 | grilling subagent, accepting the recommendation |
| 12 | Does VersionGroup gain an `order` field? | Yes, for display; leave it to later tickets | Left to [Prototype asking the client about a game](../tickets/011-client-api-for-games.md) and [Choose the storage layout for history](../tickets/010-storage-and-schema-version.md), with the rule that order is never used for inheritance | grilling subagent, accepting the recommendation |
| 13 | Does a group take its generation's value when the reference group lacks the entity? | Yes; no | Yes. The base is the `@pkmn` generation value, as for Empoleon in Brilliant Diamond-Shining Pearl | grilling subagent raised it, main thread accepted |
| 14 | How is value granularity defined? | Source keyed by group; a group-specific row or override exists; no marker | `version-group` only where a source specific to the group has at least one row or override for the field there. Otherwise PokeAPI move fields would read `version-group` for Legends: Arceus, where no row exists | grilling subagent, accepting the recommendation |
| 15 | What is the rule on fields? | Keep the generation-only rule; widen it | No field encodes a version group or a generation. A history field is replaced as a whole value | grilling subagent, accepting the recommendation |
| 16 | Where do the SV patch states go? | Out of scope; gaps.md; both | Out of scope. Showdown supplies them, so they are not a gap | grilling subagent, accepting the recommendation |
| 17 | Is "Reference group" the right term? | Reference group; anchor group | Reference group, the term research ticket 002 already uses. A reference group's value is the base | grilling subagent, accepting the recommendation |
| 18 | Are the rebuild map's documents edited? | Leave them, the ADR supersedes; edit the rebuild spec | Leave them | grilling subagent, accepting the recommendation |
| 19 | Does the ADR state the cost? | Yes; no | Yes. About 32 groups to resolve instead of 9 generations, and broadcast values that can be wrong | grilling subagent raised it, main thread added it |
| 20 | Is Brilliant Diamond-Shining Pearl a side game? | Main series like ORAS; side game | Side game, because ticket 001 already used the term that way and `@pkmn` models it as a mod outside Gen 8 data. The grilling subagent first chose main series | main thread, after audit round 1 |

## Audit

| Round | Verdict | Score | Problems |
|---|---|---|---|
| 1 | DISAPPROVE | 6 | 1 blocking, 3 minor |
| 2 | APPROVE | 8 | 3 minor |

Round 1 fixes:

- Blocking. ADR 0002 stated the Legends: Z-A splits as confirmed. Now it says PKHeX game tables show them, no source pkdex uses supplies them, and they are gaps.
- Side game left out Brilliant Diamond-Shining Pearl although ticket 001 counted it. Fixed, see decision 20.
- The Answer did not say which values the DLC groups carry. It now says scarlet-violet, The Teal Mask and The Indigo Disk take the final-patch Gen 9 values, The Isle of Armor and The Crown Tundra take Sword-Shield's Gen 8 values, and Mega Dimension resolves like Legends: Z-A.
- Rebutted: the claim that machines and sprites ship per version group. `CONTEXT.md` defines Machine and Sprite set per version group. The seat accepted this in round 2.

Minor problems declined in round 2:

- The Empoleon example names no reference group. Research ticket 002 section 5 gives it: `@pkmn/data` drops Empoleon from Gen 8, and it is present in BDSP.
- "A granularity marker on each value" in Excluded seems to contradict the per-(field, group) marker. The words "on each value" already separate the two.
- Nothing supports learnsets, encounters and Pokédexes shipping per version group. Map Notes line 17 states it.

Council: `COUNCIL APPROVE | round 2 single-mode (haiku) | claude 8 | gemini skipped | gpt skipped`.

## For the master

- Out of scope line to add: earlier patch states of a game, such as Showdown's `gen9predlc` and `gen9dlc1`. Patches change a game in place, so pkdex shows each game's final patch.
- No new tickets. The VersionGroup `order` field goes to tickets 010 and 011 as an input.
