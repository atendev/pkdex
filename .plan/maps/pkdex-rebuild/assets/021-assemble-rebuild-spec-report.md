# Assemble the rebuild spec: decision report

Ticket: [Assemble the rebuild spec](../tickets/021-assemble-rebuild-spec.md). Output: [spec.md](../spec.md), 19 sections, about 1,140 lines. The spec adds no decisions of its own. Where Answers disagree, it names the conflict and surfaces a ticket.

Runs: auto-mode, single-mode council (Claude seat on haiku, Gemini and GPT seats `-`). The work ran over several threads with handoffs at the context limit. The final verdict is APPROVE in round 3.

## Decisions

**D1. Section order follows the destination.** Question: how to arrange 21 Answers into one spec. Options: one section per ticket, or one per topic with a ticket index. Choice (main thread): per topic, in the order of the map's destination (scope, sources, licensing, model, IDs, fields, learnsets, evolution, sprites, locations, Pokédexes, pipeline, distribution, client API, docs, release, deleted code), plus a ticket index (section 18) and a reconciliation section (19). Every section opens with its source tickets.

**D2. Field names follow the later Answer.** Question: earlier tickets use `nationalDex` and `generation`, the field inventory uses `num` and `introducedIn`. Choice (main thread): the spec uses the later name and records the earlier one in the supersession table (19.3). No new decision, since [Field inventory](../tickets/017-field-inventory.md) and [Pokédex coverage](../tickets/020-pokedex-coverage.md) state the later name.

**D3. Supersessions are applied, not argued.** Nine rows in 19.3: evolution chain on Species, flavor text on Species, Pokédex entry shape, `nationalDex` to `num`, `generation` to `introducedIn`, items index fields, the 2,241 item count and the Pokédex index, committed build output, and `dataVersion`. Each cites the later Answer that replaces the earlier one. Choice (main thread).

**D4. Contradictions become tickets, not spec text.** Question: how to treat disagreements found while assembling. The ticket says a contradiction becomes a new ticket. Choice (main thread), three surfaced tickets:
- **C1. Default appearance identity** (contradiction). [ID scheme](../tickets/006-id-scheme.md) forbids a default-look appearance record. Four other tickets and CONTEXT.md require one named from `baseForme`. Ticket `023-default-appearance-identity`, grilling, no blockers. Sections 5.3 and 9.2 stand side by side and the spec tells implementers not to build either.
- **C2. Renames table timing** (tension). 006 excludes a frozen renames table before 1.0 and hands the question to the release ticket. 015 requires `data/renames.json` before the 1.0 run. The two may fit. Ticket `renames-table-timing`, grilling, no blockers. Section 16.2 states 015's rule as written. Round 2 flagged an earlier draft that picked a side, so it was rewritten as a tension.
- **G1. Prevo egg moves** (gap). 007 hands the query-time option to the evolution ticket, which never defines it. Ticket `prevo-egg-move-resolution`, grilling, no blockers.

**D5. Gaps that need no ticket.**
- **G2. Sprite file encoding.** 010 gave it to 013, which gave it back. Section 13.2 records the path and the general rules, and the 1 MB per-file cap catches a file that grows too large. The spec names the gap and surfaces no ticket.
- **G3. API report tool.** 014 leaves it to 015, which assumes one exists. Both agree on a committed, diffable report, so the tool is an implementation choice between API Extractor and a `.d.ts` snapshot.

**D6. Layout addition.** `data/renames.json` is absent from the layout in 13.2 because 015 added it after 013 settled. Section 16.2 owns it, and 19.4 notes it.

**D7. Wording.** `unslop` ran over the whole spec (commit "unslop spec"). Section 17 cites [Item tags](../tickets/022-item-tags.md) after round 2.

## Audit rounds

| Round | Seat | Verdict | Score | Result |
|---|---|---|---|---|
| 1 | claude (haiku) | DISAPPROVE | 5 | Fixes applied (commit "audit round 1 fixes") |
| 2 | claude (haiku) | DISAPPROVE | 5 | Renames tension, G2 wording and section 17 citation fixed. "2,241 items unsupported" rebutted with the 018 Coverage paragraph. |
| 3 | claude (haiku) | APPROVE | 8 | One minor problem, fixed |

Gemini and GPT seats: `-` in every round (single-mode).

Round 3 minor, fixed instead of declined: the 19.3 row for the item count cited only 013. 018 says both 013 and 014 estimated about 2,100 items, so the row now cites both.

Minor problems declined: 0.

## Surfaced for the master

| Ticket | Type | Blocked by |
|---|---|---|
| `023-default-appearance-identity` | grilling | none |
| `prevo-egg-move-resolution` | grilling | none |
| `renames-table-timing` | grilling | none |

This thread did not create the ticket files, and map.md is untouched. The master adds the tickets and the map line.

## Checks not run

No code changed, so no tests or type check ran. No CI run was started.
