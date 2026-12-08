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

## Handoff

Branch `t3/presence-exceptions-absent-auto`, the `wip:` commit on it. No council round yet. `node_modules` is symlinked.

Done: the `absent` state (`rosters.ts`, new `citedOverrides`), `hasCitation`, the learnset-row contradiction gate and the new staleness rule (`presence/build.ts`), `learnsetRowTest` and `overridden` (`checks/presence.ts`), stale message, granularity counts `absent` entries as the group's own source (record that choice in the report), tests. Typecheck clean; 70 pass, 2 fail only because the data file is not updated.

Left, in order:
1. `exceptions/presence-unknown.json`: 8 Diamond-Pearl formes and `deoxys-attack`/`-defense` (emerald) to `absent`, `deoxys` (emerald) to `present`, citing the table in ticket 068. Struggle: cite `@pkmn dex/data/moves.json` (struggle is "automatically used if none of the user's known moves can be selected"); PP is in `@pkmn mods/gen7letsgo/moves.ts`. Nihil Light: cite `PokeAPI data/v2/csv/pokemon_moves.csv` (the zygarde-mega legends-za form-change row; confirm it in the cached learnsets).
2. Delete the spiky-eared Pichu/Deoxys row in `assets/gaps.md` (line 79). Describe the three states and citation rule in `CONTRIBUTING.md` "Exceptions and curated tables".
3. All checks, fixture build, then a full offline build with `--cache` on a scratchpad copy of `/home/aten/.t3/worktrees/pkdex/t3-f043f05b-36815417f67e2008/.cache/sources`; restore `manifests/`. Confirm no real `absent` entry hits a learnset row.
4. Council (full three seats), decision report, push, PR, Timing close, `## Answer`.

Read first: this ticket, ticket 068, `scripts/presence/build.ts`, `tests/presence/build.test.ts`.
