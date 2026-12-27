---
type: prototype
blocked_by: [005-presence-per-game, 010-storage-and-schema-version]
claimed_by: wfm-all-generations-master-1796244066
assets: [011-client-api-for-games-report.md, 011-client-api-prototype.html, 011-client-api-prototype-check.mjs, 011-client-api-prototype-types.ts]
---

# Prototype asking the client about a game

## Question

What does asking for a record "as of" a game look like: a per-call option, a scoped client, or something else? How do list filters work for old values? `formes.get` silently ignores an unknown option today, so asking for Gen 1 returns modern data. That must not survive.

Inputs from batch 3: [Decide how evolutions work per game](./008-evolution-history.md) leaves the call shape of the per-game evolution lookup to this ticket. [Decide how wild held items ship](./009-wild-held-items.md) leaves how a client asks what a forme holds in a game, and any item-to-formes index.

Inputs from batch 4: [Choose the storage layout for history](./010-storage-and-schema-version.md) leaves call shapes, list filters as of a game, and any per-group index. [Decide the shape of Shadow moves and the Shadow type](./016-shadow-moves-and-type.md) requires the client to narrow `ShadowMove` and `ShadowType` and to surface unsourced keys.

## Answer

A client asks about a game through a scoped view. `await dex.at('red-blue')` or `await dex.at({ game: 'diamond' })` returns a view that answers every call as of that group, or that one game. `at` is async, and an unknown ID rejects with `bad-argument`. The plain `dex` stays the scarlet-violet snapshot. Every call checks its option keys, and an unknown key is `bad-argument` with a hint that names `dex.at`. The plain dex loses every way to name a game: the `versionGroup` option on `learnsets.get` and `moves.learners`, the `game` option on encounters, and the group argument of `machines.get`, which moves to the view. Without a group, learnsets keep today's default order.

In a view, `get` returns `undefined` for an unknown ID. For an `absent` or `future` entity it returns `{ id, name, presence }` with no values. For a `present` or `unknown` entity it returns the snapshot with the group's overlay applied and `history` removed. Unsourced fields are removed and listed in `unsourced`, mechanic nulls stay, and the record carries `presence` and `unobtainable`. `AsOf<Rec>` distributes over the `Move` and `PokemonType` unions, so `shadow` still narrows. Lists hold present and unknown entities and filter on the row as of the group. The row comes from the snapshot index plus a new generated sparse index, `indexes/version-groups/{vg}.json`. That index is at most 228 KB per group, measured. `availability` is rejected in a view in favour of `presence`.

Evolution edges in a view carry `status` and per-method `recorded`. `evolvesInto` and `evolvesFrom` leave out absent edges, and `chain` keeps them. `heldItems` keeps the view's games, with `null` for coverage `absent` and an `unsourced` entry for `not-in-sources`. `items.heldBy` reads a generated `indexes/item-holders.json` (138 KB, measured). No other per-group index is needed: learners are already per group, the type chart resolves from `types.json`, and presence lists are the rosters.

Excluded: a per-call group option (easy to forget), a client pinned to one game (no side-by-side comparison), and raw `history` plus a resolve helper (every caller re-implements presence). The full reasoning, the measurements and the audit are in [the decision report](../assets/011-client-api-for-games-report.md). The prototype is `assets/011-client-api-prototype.html`, with 33 checks in `011-client-api-prototype-check.mjs` and type tests in `011-client-api-prototype-types.ts`.

Timing: wall 16m, active 15m, user 0s, wait 0s, blocked 0s | implement 7m, audit 3m (4 rounds), fix 3m | tools 82 (8 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 145k | cost $5.21 opus-5-5 + $0.03 haiku-5-5
