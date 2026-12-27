---
type: grilling
blocked_by: [002-pokeapi-coverage, 004-domain-model, 005-full-learnset-fetch]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T13:46:02Z
assets: [../assets/007-learnset-sources.md, ../assets/007-learnset-model-report.md]
---

# Learnset model

## Question

How are learnsets modeled and merged?
- Which source wins when Showdown and PokeAPI disagree?
- What is the learn-method enum (egg, tutor, machine vs tm/tr/hm, event, reminder, ...)?
- Are records scoped per game, per version group or per gen?
- How do forme learnsets inherit from or override the base species?

`getLearnset('raichu-alola')` currently returns Raichu's moves.

Evidence: [01-ingestion-core.md](../assets/review/01-ingestion-core.md), [04-packaging-api.md](../assets/review/04-packaging-api.md).

## Answer

Decided in auto mode. The main thread wrote two grilling rounds, a Sonnet grilling subagent answered them, and source facts were measured against @pkmn/dex 0.10.11 and the full PokeAPI fetch ([sources asset](../assets/007-learnset-sources.md)). New terms are in [CONTEXT.md](../../../../CONTEXT.md). Full reasoning: [decision report](../assets/007-learnset-model-report.md).

**Scope.** Learn records are scoped per version group. A record never stores a generation; the version group supplies it. Generation scoping is excluded because it would merge Scarlet/Violet, Legends: Z-A and Champions. Game scoping is excluded because games in a group share learnsets.

**What ships.** Every version group PokeAPI has rows for (27 today). Version-group learnsets are game data keyed by version group, the same as encounters keyed by game, so they don't conflict with the generation-overlay rule. Records are never collapsed into a "current" field; any current view is derived. Size is the distribution ticket's problem (raw rows gzip to 5.27 MB, per the [005 census](../assets/005-full-learnset-fetch.md#sizes)).

**Sources.**
- PokeAPI is the only source of learn records.
- @pkmn supplies event distributions (below) and a Gen 9 cross-check. Neither source overrides the other's records.
- The cross-check compares @pkmn `9L`/`9M`/`9E`/`9R` with PokeAPI `scarlet-violet`. It first resolves @pkmn's delta-only formes through `changesFrom` and runs before borrowed learnsets are applied. It is report-only, with an allowlist of expected deltas, and writes a readable build artifact. The pipeline and validation ticket sets its severity. A hard fail is excluded because PokeAPI lags game patches.
- @pkmn `D` (Dream World) and `V` (transfer) sources are dropped. pkdex does not promise move legality; that is @pkmn/sim's TeamValidator. A separate "battle legality" learnset is excluded.

**Learn methods.** A closed enum of the PokeAPI method slugs that have rows: `level-up`, `machine`, `tutor`, `egg`, `reminder`, `form-change`, `train`, `xd-purification`, `zygarde-cube`, `light-ball-egg`, `stadium-surfing-pikachu`. Declared methods with no rows (`colosseum-purification`, `xd-shadow`) join when rows appear. The build fails on an unknown method instead of casting. TM, HM and TR are kinds of machine, not methods. Today's `tm`, `hm`, `tr`, `event`, `transfer` and `other` go away.

**Learn record.** Move, method and version group, plus optional fields:
- `level` on level-up only. 0 means "learned on evolution".
- `order`, the move's order within its level.
- `machine`, the TM/HM/TR item for that version group. This comes from PokeAPI's `machine` table, which the pipeline must fetch.
- `enhancementLevel`. Its meaning (Legends: Arceus mastery or Z-A plus level) stays unverified until the field inventory ticket confirms it.

There is no `games` array, because games come from the version group. A record is unique on (forme, move, method, version group, level). The build rejects exact duplicates. Two rows that share the key but differ in `order` or `machine` are a data conflict and fail the build. The same move at several levels or by several methods stays as several records.

**Forme learnsets: own or borrow.** Per version group, a forme either owns its learnset (it has PokeAPI rows there) or borrows through a stored `learnsetFrom` list of forme IDs. The borrowed learnset is the union of the listed formes' learnsets in that version group. The list has one entry in every case except a battle-only forme with several `revertsTo` targets:
- A battle-only forme borrows from every forme in its `revertsTo`. Today only Necrozma-Ultra has two (Dusk Mane and Dawn Wings), so it gets the union of both.
- A forme with no rows that changes outside battle borrows from its `changesFrom`. That covers the Arceus and Silvally types, Genesect drives and Ogerpon masks wherever PokeAPI has no rows for them.
- Pointers come only from `revertsTo` or `changesFrom`. The build flattens each entry to a forme that owns its learnset, so no pointer leads to another pointer, and it rejects cycles. If the target has nothing in that version group, the forme has nothing there either, and the build reports it.
- A forme with neither rows nor a pointer has no learnset in that group. The result is empty, never the default forme's. This fixes `getLearnset('raichu-alola')`: raichu-alola has its own PokeAPI scarlet-violet rows (it matched by name in the [cross-check census](../assets/007-learnset-sources.md#scarlet-and-violet-agreement)), so it owns its learnset.
- PokeAPI mega rows are dropped only after the build checks that they match the revert target's rows. A mismatch is reported, not silently dropped.
- @pkmn's delta-only formes (Rotom appliances, Necrozma fusions, Crowned formes) own full PokeAPI lists, so @pkmn's delta storage never reaches pkdex.
- A forme that has rows in a later group but none in an earlier group where its species has rows is listed as informational.
- The spec stores the pointer. The distribution ticket decides whether to copy borrowed learnsets into shipped files. A copy must be marked as borrowed.

**Egg moves through evolution.** Stored as the sources list them, on the first stage only. Both sources agree: Scarlet/Violet has no egg rows on evolved species. Resolving prevo moves is a query-time option over the evolution chain, which the evolution model ticket owns. Flattening at build is excluded.

Superseded by [Prevo egg move resolution](./024-prevo-egg-move-resolution.md)

**Event distributions.** Each forme carries an `events` list built from @pkmn `eventData`. Each event names its generation and the moves it delivers; the field inventory ticket picks the exact fields. Events are not learn records and the method enum has no `event`, because @pkmn gives a generation and nothing finer, and repeating the event's moves as records would add a second record shape. The build indexes event moves by move, so "who can learn X" doesn't scan every event. The client API may show event moves as method `event` when it flattens. Events are referenced by forme plus list index. The distribution ticket confirms that list order is stable across snapshots.

**Default scope.** A lookup with no version group answers from the first group where the forme has a learnset (owned or borrowed), in one fixed order kept in one place in the spec: `scarlet-violet`, `legends-za`, then the rest newest first by release. `champions` is never a default, because `train` marks a battle roster, not a way of learning, but callers can ask for it. The response names the version group it used. A forme whose only rows are in Champions gets an empty default, and its availability explains why. The client API ticket owns how this surfaces.

**ID assumption.** The Canonical ID scheme ticket is being decided in parallel. This answer assumes records key by canonical forme ID and canonical move ID, with crosswalks from PokeAPI pokemon names and @pkmn IDs owned by that ticket. The 47 pkdex keys with no PokeAPI rows and the 31 unmatched @pkmn formes are crosswalk cases, not model cases. The build asserts that every learnset move key resolves to a move.

**Handed on.** Fetching the `machine` table, the cross-check severity and the mega-row check go to the pipeline and validation ticket. `enhancementLevel` meaning and event fields go to the field inventory ticket. Event order stability and materializing borrowed learnsets go to the distribution ticket. How the default scope and the event flattening surface goes to the client API contract ticket. Prevo resolution goes to the evolution model ticket.

Superseded by [Prevo egg move resolution](./024-prevo-egg-move-resolution.md)

**Excluded:** generation- or game-scoped records, @pkmn records overriding PokeAPI (or the reverse), a battle-legality learnset, tm/hm/tr methods, a folded `other` method, a runtime fallback to the default forme, copying learnsets onto formes at build, flattening egg moves onto evolved formes, `event` learn records, and a `games` array on records.

Timing: wall 9m, active 9m, user 0s, wait 0s, blocked 0s | setup 32s, grill 5m, implement 53s, audit 1m (2 rounds), gate 41s | tools 53 (8 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 146k | cost $2.84 opus-5-5 + $0.01 haiku-5-5 + $0.10 sonnet-5-5
