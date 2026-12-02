---
type: prototype
blocked_by: [005-presence-per-game, 010-storage-and-schema-version]
claimed_by: wfm-all-generations-master-1796244066
assets: []
---

# Prototype asking the client about a game

## Question

What does asking for a record "as of" a game look like: a per-call option, a scoped client, or something else? How do list filters work for old values? `formes.get` silently ignores an unknown option today, so asking for Gen 1 returns modern data. That must not survive.

Inputs from batch 3: [Decide how evolutions work per game](./008-evolution-history.md) leaves the call shape of the per-game evolution lookup to this ticket. [Decide how wild held items ship](./009-wild-held-items.md) leaves how a client asks what a forme holds in a game, and any item-to-formes index.

Inputs from batch 4: [Choose the storage layout for history](./010-storage-and-schema-version.md) leaves call shapes, list filters as of a game, and any per-group index. [Decide the shape of Shadow moves and the Shadow type](./016-shadow-moves-and-type.md) requires the client to narrow `ShadowMove` and `ShadowType` and to surface unsourced keys.

## Handoff

Branch `t3/prototype-client-game-auto-mode`, last commit is the `wip:` commit that adds this section. Context hit 144k of 150k before the audit.

Done:
- Prototype `assets/011-client-api-prototype.html` (scoped view `dex.at(...)`, sample tree, 22 cases). Checks `assets/011-client-api-prototype-check.mjs` pass 29 of 29 (`node <file>`).
- Typed surface `assets/011-client-api-prototype-types.ts` passes `tsc --strict` (use the main checkout's `node_modules/.bin/tsc`; this worktree has no `node_modules`).
- Draft decisions, 12 of them, in `assets/011-client-api-for-games-report.md`. Not yet audited or unslopped.

Left, in order:
1. Council audit round 1 (`council-audit single-mode`) on the ticket question, map Notes and Decisions, and the draft plus the three prototype files. No audit round has run yet, so this is round 1.
2. Fix and re-audit until APPROVE, at most five rounds.
3. Rewrite the report in final form (question, options, choice, who decided, verdict, declined problems), run unslop, commit.
4. Timing close, write `## Answer`, delete this section, commit, push, open a PR against `wayfinder/all-generations-master`.

Read first: this ticket, then the draft report, then the check script.
