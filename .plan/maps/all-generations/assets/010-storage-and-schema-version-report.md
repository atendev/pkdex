# Decision report: Choose the storage layout for history

Ticket: [Choose the storage layout for history](../tickets/010-storage-and-schema-version.md). Run in auto mode as a child of the wayfinder master. The main thread read the input tickets' answers, the size research and rebuild spec sections 13.2 to 13.6, then wrote each question with its options and a recommendation. A grilling subagent on `sonnet` answered over two rounds. A single-seat council audit (`haiku`) approved in round 3.

## Facts checked by the main thread

- The build caps are in `scripts/pipeline/layout.ts`: 1,000,000 bytes per file and 100,000,000 per tree, with a warning above 20,000 files. `manifest.json` is the only file allowed over the file cap.
- Rebuild spec 13.5 forbids writing absent optional fields as `null`. Ticket 017 makes the snapshot's `naturalGift` `null`, so the two clash unless 13.5 gets an exception.
- `encounterCoverage` sits on the game record (`src/records.ts`), so `heldItemCoverage` has a natural place beside it.
- The research baseline is a 64.28 MB tree with 11,917 files. Sparse overlays measured 0.55 MB at one set per generation. Ticket 007 measured per-era text at about 1.6 MB written into every group.
- The client loader rejects data whose `schemaVersion` differs from its own. Ticket 008's evolution renames change shape whatever this ticket decides.

## Decisions

| # | Question | Options | Choice and reason | Made by |
|---|---|---|---|---|
| 1 | Where overlays live | embedded `history` per record; per-entity files; per (group, kind) files | Embedded. One fetch per entity, matching the existing layout. List needs go to indexes | grilling subagent, accepting the recommendation |
| 2 | Entry shape | group-major; field-major dedupe; whole-overlay dedupe | Group-major, no dedupe. It mirrors the term "version group overlay", and the duplicated text costs about 2% of the tree budget | grilling subagent, accepting the recommendation |
| 3 | Marker keys | flat reserved keys; nested `values` | Flat `unsourced` and `unset`. The build fails if a history field takes either name | grilling subagent, accepting the recommendation with that condition |
| 4 | Optional field with no value in a group | `unset` list; `null`; forbid | `unset`. `null` is reserved for an absent governor. Only optional fields may be unset, and a field appears in at most one of value, `unsourced`, `unset` | grilling subagent, accepting the recommendation |
| 5 | Mechanic nulls and group-wide unsourced entries | write out; derive at read time | Write out. A raw reader needs no mechanics logic, and the build checks rule 1 | grilling subagent, accepting the recommendation |
| 6 | Snapshot field whose governor is absent in scarlet-violet | write `null`; omit | Write `null`, the one exception to spec 13.5. Any other null fails the build | grilling subagent, accepting the recommendation |
| 7 | Presence storage | per-group rosters; per-entity lists plus a generated roster; per-entity 32-group map | Rosters in `presence/{vg}.json` as the one truth | grilling subagent, accepting the recommendation |
| 8 | Indexes | none beyond rosters, with a rule for 011; add per-group filter indexes now | None. Ticket 011 may add per-group indexes under the fixed rule | grilling subagent, accepting the recommendation |
| 9 | Per-group facts | on `version-groups.json` records; ship citations too | `mechanics` (states only), `presenceCoverage` and `granularity` on version groups. `heldItemCoverage` stays on games. The evolution field is `absentIn` on the edge | grilling subagent, accepting the recommendation |
| 10 | Overlays for `unknown` entities | present and unknown; present only | Present and unknown. Generation values are sourced either way. An overlay on an absent entity fails the build | grilling subagent, accepting the recommendation |
| 11 | `schemaVersion` | bump 1 to 2 once; keep 1 with a coverage flag | Bump once, in the build ticket, with the next 0.x minor. The gate stops a new client from reading an old mirror | grilling subagent, accepting the recommendation |
| 12 | Text dedupe and the 1 MB cap | accept duplication; pre-emptive sidecar | Accept. An over-cap file fails the build as today, and the build report lists the largest history files | grilling subagent, accepting the recommendation with that condition |
| 13 | Roster key for a `not-in-sources` kind | omit; empty object | Omit. The build checks the keys match coverage | grilling subagent, accepting the recommendation |
| 14 | DLC rosters | full copy checked equal; `sameAs` pointer | Full copy, byte-equal to the base game's. The subagent allowed DLC-only additions. The main thread overruled that, because ticket 005 says each DLC group takes its base game's final-patch roster | grilling subagent, condition overruled by the main thread |
| 15 | Overlay values equal to the snapshot | omit; allow | Omit, by deep equality, so the stored form is canonical | grilling subagent, accepting the recommendation |
| 16 | Null equal to a snapshot null | write; omit | Omit like any equal value. Only `unsourced` entries are always written, and `unset` may name only a field the snapshot has | main thread, fixing council round 1 problem 2 |
| 17 | Partial-scope unknowns in the roster | list them; derive them | List them. A scope such as "Shadow moves only" has no group-level form, and ticket 005 already defines these per-entity unknowns. Whole-kind gaps stay derived | main thread, fixing council round 1 problem 1 |

`CONTEXT.md` gains Presence roster and Unset field. Presence coverage adds the `partial` state, and Version group overlay now covers `unknown` entities, canonical form and `unset`.

## Audit

Single-mode council, `claude` seat on `haiku`.

| Round | Verdict | Score | Problems | Outcome |
|---|---|---|---|---|
| 1 | DISAPPROVE | 6 | Blocking: partial-scope unknowns contradicted the Excluded list. Blocking: "null is never redundant" clashed with deep-equality omission. Minor: unsupported 4 MB figure. Minor: Indexes section did not say plainly that no index is added | All four fixed (decisions 16, 17, size derivation, plain Indexes line) |
| 2 | APPROVE | 8 | Minor: 0.55 × 3 is not 1.8 MB. Minor: the 70 MB total lacked its baseline | Both fixed |
| 3 | APPROVE | 8 | Minor: the "about three groups per generation" factor is unsourced in the bullet. Minor: comparing 1.7 MB of all overlays with 007's 1.6 MB of text only is not like for like | Both declined: the bullet is an estimate the build will measure, 32 groups over 9 generations gives the factor, and the 007 figure is a sanity bound, not a derivation |

## Gates skipped

The commit gate question was skipped on the master's standing instruction to commit every time. CI was not run, as the master's brief requires.
