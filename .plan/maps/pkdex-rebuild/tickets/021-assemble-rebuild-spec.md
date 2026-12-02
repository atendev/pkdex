---
type: task
blocked_by: [009-tag-sources, 016-copyrighted-content, 018-item-data-scope, 019-public-docs-set, 020-pokedex-coverage, 022-item-tags]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T14:55:00Z
assets: []
---

# Assemble the rebuild spec

## Question

Write `spec.md` in this map's folder, the map's destination. It gathers every resolved ticket's Answer into one implementation-ready spec covering the data model, ID scheme, sources, pipeline, validation, distribution, client API and release policy. It cites each ticket and invents no new decisions. Any contradiction between Answers found while assembling becomes a new ticket instead of being settled in the spec.

## Answer

`spec.md` is written in this map's folder: 19 sections covering scope, sources, licensing, domain model, IDs, record fields, learnsets, evolution, sprites, locations, Pokédexes, pipeline and validation, distribution, client API, public docs, release and versioning, deleted legacy code, a ticket index and a reconciliation section. Each section cites its tickets and the spec settles nothing new. Later Answers replace earlier ones in nine places (listed in section 19.3).

Three items are surfaced for tickets, none with blockers:
- `023-default-appearance-identity` (grilling): [ID scheme](./006-id-scheme.md) forbids a default-look appearance record, while four other tickets and CONTEXT.md require one.
- `prevo-egg-move-resolution` (grilling): [Learnset model](./007-learnset-model.md) hands the query-time option to the evolution ticket, which never defines it.
- `renames-table-timing` (grilling): 006 excludes a frozen renames table before 1.0, and [Release and versioning policy](./015-release-and-versioning.md) requires `data/renames.json` before the 1.0 run.

Council audit: single-mode, Claude seat, APPROVE 8 in round 3 (rounds 1 and 2 were DISAPPROVE 5). Report: [021-assemble-rebuild-spec-report.md](../assets/021-assemble-rebuild-spec-report.md).

Timing: wall 12h35m, active 15m, user 0s, wait 8h40m, blocked 3h39m | implement 12h29m, audit 4m (3 rounds) | tools 121 (45 subagent) | limits 1 (5-hour limit), compactions 0, handoffs 2 | ctx peak 152k | cost $4.93 sonnet-5-5 + $0.04 haiku-5-5
