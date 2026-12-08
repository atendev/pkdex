---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1796607065
assets: [../assets/068-presence-exception-absent-report.md, ../assets/068-deoxys-emerald-research.md]
---

# Let presence exceptions say absent

## Question

Build what [Let a presence exception say absent](./068-presence-exception-absent.md) decided, to spec section 6 "Presence overrides" and checks 22 to 24.

## Done when

- [ ] `parsePresenceKey`, `exceptionKey` and `PresenceExceptions` accept the state `absent`. The roster builder leaves an `absent` cell out of `present`, `unobtainable` and `unknown`. Check 22, the Platinum-debut check and the roster shape check accept it.
- [ ] Every `present` and `absent` reason must hold a citation token (`PokeAPI <file or endpoint>`, `@pkmn <path>`, `pret/<repo> <sha>` or `PKHeX <sha>`), or the build fails with `presence:exception`.
- [ ] The build fails an `absent` forme entry when a PokeAPI learnset row in that group names the forme directly, and an `absent` move entry when a PokeAPI learnset row in that group names the move.
- [ ] Staleness: an `absent` entry is used when the cell would not read absent without it. A `present` entry is used when the cell would not read present without it, or when it excuses check 22.
- [ ] `exceptions/presence-unknown.json`: the eight Diamond-Pearl entries (seven Platinum-debut formes and `pichu-spiky-eared`) become `absent`, and `deoxys-attack` and `deoxys-defense` in Emerald become `absent`. `deoxys` in Emerald becomes `present`. Each cites what the 068 table gives. The Struggle and Nihil Light reasons are reworded to carry a token.
- [ ] The `assets/gaps.md` row for spiky-eared Pichu and the three Emerald Deoxys formes is deleted. `CONTRIBUTING.md` describes the three states and the citation rule.
- [ ] Tests cover: an `absent` cell in a roster; a missing token; an `absent` entry contradicted by a learnset row; a stale `absent` entry; a `present` entry that excuses check 22 and is not stale. The check 23 golden case expects `absent`.
- [ ] Type check, tests, fingerprint check, docs check and the fixture build pass. A full offline build passes on cached data, or the report says why it could not run.

## Answer

Built. `presence-unknown.json` entries may say `absent`, and such a cell is in none of the roster lists. `present` and `absent` reasons need a citation token, an `absent` forme or move entry fails when a PokeAPI learnset row names it, and staleness follows 068. The ten cells read `absent`, Normal Deoxys in Emerald reads `present`, and the gap row is gone. Version-group granularity counts `absent` entries as the group's own presence source.

Tests, typecheck, fingerprint, docs, fixture build and a full offline build on cached data pass. Council approved in round 1. Details are in [the decision report](../assets/073-build-presence-absent-exceptions-report.md).

Timing: wall 13m, active 11m, user 0s, wait 1m, blocked 0s | implement 9m, audit 2m (1 round) | tools 123 (2 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 155k | cost $3.14 sonnet-5-5 + $0.01 haiku-5-5
