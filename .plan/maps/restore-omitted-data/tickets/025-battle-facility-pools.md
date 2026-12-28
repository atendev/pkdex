---
type: research
blocked_by: []
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-28T00:12:54Z
---

# Battle facility pools: sources and size

## Question

Which allowed source has the Pokémon pools of the battle facilities, and how big are they compressed? See [ticket 019](./019-trainer-records.md).

## Done when

- [ ] Each pool has a source with licence, shape and size, or a cited reason it cannot be had

## Handoff

Branch `t3/battle-facility-pools-auto-mode`, work in the `wip:` commit that adds this note (child of wayfinder-master, auto mode).

Done: research finished without a research subagent (the brief said to act as it). Findings with sources, licences, shapes and sizes are in [assets/025-battle-facility-pools.md](../assets/025-battle-facility-pools.md). Chat renamed; `wayfinder-no-publish` touched.

Left, in order:
1. Walk `## Done when`, then run `council-audit` (round 1 of 5; none run yet).
2. Write `assets/025-battle-facility-pools-report.md`.
3. Add `## Answer` (not `map.md`), list the asset in the ticket's `assets:`, delete this section, commit, push, report `DONE`.

Decisions: list Japanese Stadium but leave it out of the total; call fixed teams (Trainer Hill, Trainer Tower, World Tournament, Black Tower) trainer records, not pools.

Surface: a grilling ticket "How battle facility pools ship" (blocked by this one), covering the record shape and an ADR 0005 line for pret facility tables.

Open problems from the council: none yet.

Read first: the asset. Scripts and downloads sit in the old session's scratchpad and are not needed.
