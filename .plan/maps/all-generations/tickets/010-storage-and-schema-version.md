---
type: grilling
blocked_by: [005-presence-per-game, 006-missing-mechanics, 007-history-fields, 017-field-mechanic-mapping]
claimed_by: wfm-all-generations-master-1796244066
assets: []
---

# Choose the storage layout for history

## Question

Separate files or embedded fields, per entity or per version group, differences or full records, differences from the snapshot or chained, how an absent value is marked, which indexes are added, and whether `schemaVersion` changes. Budgets today: 1 MB per file, 100 MB per tree. See the size numbers in [research-blast-radius.md](../assets/research-blast-radius.md).

Inputs from batch 3: [Decide how evolutions work per game](./008-evolution-history.md) leaves one new stored field for this ticket to place. [Decide how wild held items ship](./009-wild-held-items.md) leaves the physical place of `heldItemCoverage`. [Map history fields to the mechanics that govern them](./017-field-mechanic-mapping.md) allows mechanic nulls and group-wide unsourced entries to be derived from the mechanics record. [Decide how evolutions work per game](./008-evolution-history.md) and [Map history fields to the mechanics that govern them](./017-field-mechanic-mapping.md) ran in parallel and added the mechanics keys `evolution`, `breeding` and `effortYield`.

## Answer

Decided in auto mode: the main thread asked two rounds of questions, a grilling subagent on `sonnet` answered them, and a council audit checked the result. The [decision report](../assets/010-storage-and-schema-version-report.md) records each decision. `CONTEXT.md` gains the terms Presence roster and Unset field, and Presence coverage and Version group overlay are updated.

### Overlays

- **Embedded, per entity.** Each record with history fields gets an optional `history: { [versionGroupId]: overlay }` inside its existing file: species and formes in `species/{id}.json`, moves, abilities and items in their `{id}.json`, types in `types.json`. One fetch gives an entity and all its history. No separate history files.
- **Group-major, differences from the snapshot.** An overlay is `{ field: value, ..., unsourced?: [field], unset?: [field] }`. It never chains (ticket 003). Per-era effect text is written into every group of its generation, with no dedupe. That is about 1.6 MB raw tree-wide, and gzip removes most of the repeats inside a file.
- **Canonical form.** An overlay holds no field deep-equal to its snapshot value, `null` included: where the snapshot's `naturalGift` is `null`, a group where Natural Gift is also absent writes nothing. An `unsourced` entry is always written, because it differs from any snapshot value. `unset` may name only a field the snapshot has. An empty overlay is omitted, and so is `history` when every group is empty.
- **Reserved keys.** `unsourced` and `unset` sit flat beside the values. The build fails if a `@history` field takes either name.
- **Three markers.** A missing field means the snapshot applies. `null` means the governor is absent (ticket 006 rule 1). A field in `unsourced` has no source. A field in `unset` is an optional field with no value in that group, such as a move with no `secondary` there. `unset` applies only to optional fields. A field may appear in only one of: a value, `unsourced`, `unset`.
- **Mechanic nulls and group-wide unsourced entries are written out** in every overlay they affect, not derived from the mechanics record at read time. A raw reader needs no mechanics logic, and the build checks rule 1 against the mechanics record. This uses ticket 017's permission to derive them only inside the build.
- **Snapshot nulls.** A `@history` field whose governor is absent in scarlet-violet, such as item `naturalGift`, is written as `null` at the top level. It is the one exception to the spec's "never written as null" rule (rebuild spec 13.5), and the build rejects any other null.
- **Who holds an overlay.** Entities that are present or `unknown` in a group. Generation values are sourced no matter which game holds the entity. The build fails on an overlay for an absent entity.

### Presence

- **Rosters are the one truth.** `presence/{vg}.json`, one file per version group: `{ formes: { present: [ids], unobtainable?: [ids], unknown?: [ids] }, moves, abilities, items }`, IDs sorted. `present` includes the unobtainable IDs. `unknown` lists only `exceptions/presence-unknown.json` entries and entities outside a `partial` source's scope. Every other entity of a listed kind is absent. Both are per-entity facts that ticket 005 already defines and that have no group-level form: a partial scope such as "Shadow moves only" cannot be read from `presenceCoverage` alone, so the roster lists the entities outside it.
- **Coverage gaps are not stored as unknowns.** A kind whose coverage in the group is `not-in-sources` has no key in the roster. The build fails if a roster has a key for such a kind, or lacks one for a `sourced` or `partial` kind.
- **No links between groups.** Each DLC group gets its own roster, byte-equal to its base game's. The build checks the equality. A `sameAs` pointer would be the parent link ADR 0002 excluded.
- Species presence, `future` and coverage-level `unknown` stay derived at read time, as ticket 005 set.

### Per-group and other facts

- `version-groups.json` records gain `mechanics` (states only, with citations staying in `tables/mechanics.json` and the build report), `presenceCoverage` (`{ formes, moves, abilities, items }`, each `sourced | partial | not-in-sources`) and `granularity`. `granularity` lists only the `version-group` entries, keyed `kind.field` or `presence.kind` (such as `move.power` or `presence.items`), and a missing key means `generation`.
- `heldItemCoverage` stays per game on `games.json`, beside `encounterCoverage`.
- The evolution field from ticket 008 is `absentIn: [vg]` on the chain edge in `evolution-chains/{root}.json`.

### Indexes

This ticket adds no index file. The presence rosters are stored truth, not an index. Ticket 011 may add per-group indexes for list filters or type matchups, under a fixed rule: generated, under `indexes/`, keyed by version group, sparse rows against the snapshot `index.json`, and never a source of truth. Move learners are already per group.

### Schema version and size

- `schemaVersion` goes from 1 to 2 once, in the build ticket that ships history. That one bump covers every shape change of this map: embedded history, the evolution renames, snapshot nulls and the new version-group and game fields. The package moves to the next 0.x minor. The bump also makes a new client fail loudly on an old mirror instead of serving snapshot values, so `meta.json` gets no history coverage flag.
- Estimate, to be measured by the build. Rosters: about 5,000 IDs (about 1,500 formes, 950 moves, 310 abilities, 2,236 items) at about 15 bytes each, so 70 to 80 KB per group and about 2.4 MB for 32 files. Overlays: the research measured 0.55 MB of sparse overlays, effect text included, at one set per generation. Written into each group of a generation, about three groups per generation on average, that becomes about 1.7 MB, close to ticket 007's 1.6 MB for the text alone. The written-out mechanic nulls add a few hundred KB. That is about 2 to 2.5 MB of overlays and under 5 MB in all. On today's 64.3 MB tree (the research baseline) that gives about 69 MB, under the 100 MB cap, with 32 new files. Every file stays under 1 MB if the research's 8 KB largest sparse overlay per generation set holds. A file over 1 MB fails the build as today, and the fix is a later layout change, not a sidecar file now. The build report lists the largest history-bearing files.

### Excluded

Separate history files per entity or per (group, kind). Field-major or whole-overlay dedupe. Nested `values` objects. `null` for an optional field with no value. Deriving mechanic nulls or group-wide unsourced entries at read time. Per-entity presence lists or a 32-group map as the truth. Stored unknowns for a kind whose coverage is `not-in-sources`. `sameAs` roster pointers. Per-group filter indexes in this ticket. Shipping mechanic citations. Keeping `schemaVersion` 1 with a coverage flag in `meta.json`.

### Left to other tickets

- [Prototype asking the client about a game](./011-client-api-for-games.md): call shapes, list filters as of a game, and any per-group index under the rule above.
- [Assemble the generations spec](./013-assemble-the-spec.md): amend rebuild spec 13.2 (the `presence/` folder, embedded `history`), 13.5 (the null exception, reserved overlay keys) and 13.6 (the size estimate).
- [Decide validation and release checks for history](./012-validation-and-release-checks.md): the build checks named here, along with the bump to 2.

Timing: wall 8m, active 8m, user 0s, wait 0s, blocked 0s | grill 3m, implement 40s, audit 3m (3 rounds), gate 37s | tools 50 (14 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 133k | cost $2.37 opus-5-5 + $0.03 haiku-5-5 + $0.11 sonnet-5-5
