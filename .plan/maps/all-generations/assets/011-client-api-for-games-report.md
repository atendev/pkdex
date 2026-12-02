# Prototype asking the client about a game: decision report

Ticket: [Prototype asking the client about a game](../tickets/011-client-api-for-games.md). Type: prototype. Run in auto mode. The main thread made every decision. The prototype answered the questions, so no grilling subagent ran. A single-model council (one Claude seat) audited the work.

Evidence:

- `011-client-api-prototype.html`: open it in a browser. It shows 23 cases on a sample tree shaped like tickets 005, 008, 009, 010 and 016. The sample values are illustrative.
- `011-client-api-prototype-check.mjs`: runs the page's model and asserts 33 checks. Run it with `node <file>`.
- `011-client-api-prototype-types.ts`: the proposed public types, with type tests. Check it with `tsc --noEmit --strict --target es2022 --module nodenext --skipLibCheck <file>`.

All three files are throwaway. The build task writes the real client.

## Decisions

### 1. Call shape: a scoped view

- **Question.** How does a client ask for a record as of a game?
- **Options.** (a) A `versionGroup` option on every call. (b) A client pinned at `createDex`. (c) Raw `history` plus a `resolve()` helper. (d) A scoped view from the dex.
- **Choice.** (d). `const rb = await dex.at('red-blue')` or `await dex.at({ game: 'diamond' })`. `at` is async because the view loads the group's files. An unknown ID rejects with `bad-argument` where the mistake was made, not at a later call. A game ID passed as a string, when it is not also a group ID, gets an error that names both forms. The view carries `versionGroup` (`id`, `generation`, `games`, `mechanics`, `presenceCoverage`, `granularity`).
- **Why not the others.** (a) is easy to forget and grows every option type. (b) blocks side-by-side comparison of two games, which apps need. (c) makes every caller re-implement presence, markers and unsourced keys.
- **Prototype note.** Inside the prototype, `at` returns a Promise, but calls on a view return plain values because the sample tree is in memory. The types file has every call return a Promise, as today's client does.

### 2. The plain dex stays the snapshot, and only the view names a game

- **Question.** What happens to the silent `versionGroup` option and to today's per-group options?
- **Choice.** The plain `dex` answers for the scarlet-violet snapshot and keeps raw `history` on records. Every call checks its option keys at run time, as `createDex` already does. An unknown key is `bad-argument`, and its hint names `dex.at`. The per-group selectors on the plain dex go: the `versionGroup` option on `learnsets.get` and `moves.learners`, the `game` option on `encounters.forForme` and `forSpecies`, and the group argument of `machines.get`. `dex.at(...)` is the one way to name a game. Without a group, `learnsets.get` and `moves.learners` keep today's default order (scarlet-violet, legends-za, then the newest group with data), and encounters keep returning every game. `machines` moves to the view only, as `view.machines.get(moveId)`. It has no meaning without a group. Inside a view, `versionGroup` and `game` options are rejected too.
- **Why.** Two ways to name a game would bring back the bug this ticket exists to end. The release is on hold and there are no users, so the break costs nothing.

### 3. What `get` returns in a view

- **Choice.** `undefined` only for an unknown ID. For an `absent` or `future` entity, `{ id, name, presence }` with no values. For a `present` or `unknown` entity: the snapshot with the group's overlay applied, `history` removed, `unset` fields removed, unsourced fields and key paths removed and listed in `unsourced` (always present, maybe empty), plus `presence` and `unobtainable?: true`. Mechanic nulls stay `null`.
- **Why values for `unknown`.** `unknown` speaks only about presence. It means no source lists the group's roster. Values resolve as every group's do under [Define the history key and vocabulary](../tickets/003-history-key-and-vocabulary.md): the `@pkmn` value for the group's generation, then the group's source differences, then its mods. Nothing is filled by hand. A value no source gives is still removed and named in `unsourced`.

### 4. Types

- **Choice.** `AsOf<Rec>` distributes over record unions. `type === 'shadow'` still narrows to `ShadowMove`, and `id === 'shadow'` narrows to `ShadowType` (both type-tested). The missing case is one member per literal (`absent`, `future`). The prototype found that TypeScript does not narrow a `!==` check on a discriminant with two literals in one member. Fields that can be missing in a view are optional: fields whose governor can be `not-in-sources`, and optional fields that can be `unset`. Every other field keeps its snapshot type.
- **For the build.** The prototype writes the list of missing-capable fields (`Loose`) by hand. The build derives it from the `@history` and `@mechanic` tags. A new build check fails if `unsourced` ever names a field outside that list, so the types cannot promise a value the data lacks.

### 5. Presence order

- **Choice.** For one (entity, group): `future` when `introducedIn` is later than the group's generation, then `unknown` from coverage or the roster's `unknown`, then present from the roster, else `absent`. `future` wins over coverage `unknown`, since the build already fails on an entity present before its generation. Types follow `introducedIn`, and the Shadow type follows Shadow move presence. A species is present when any of its formes is.

### 6. Lists in a view

- **Choice.** Lists return `present` and `unknown` entities only, each row with `presence` and `unobtainable`. Filters run on the row as of the group: the snapshot index row plus a sparse per-group row. `availability` is not a view field. A filter on it is rejected with a pointer to `presence`. Unsourced fields are dropped from the row, so they match only `{ not }`, as absent fields do today.

### 7. One new index family

- **Choice.** `indexes/version-groups/{vg}.json`, shaped `{ [kind]: { [id]: partial index row, unsourced? } }`. It holds only index fields that are history fields, and only where they differ from the snapshot row. It is generated, never truth, which follows [Choose the storage layout for history](../tickets/010-storage-and-schema-version.md).
- **Size.** The main thread measured today's built data. The history fields of every forme index row (1,378 rows: `types`, `abilities`) total 89 KB, and of every move index row (935 rows: `type`, `category`, `power`, `accuracy`, `pp`, `flags`) total 108 KB. Written as one compact per-group file with every row differing, that is 228 KB, so 32 groups are at most 7.3 MB. The budgets are the ones [Choose the storage layout for history](../tickets/010-storage-and-schema-version.md) quotes: 1 MB per file and 100 MB per tree. One file is at most 228 KB, under the per-file cap. Ticket 010 estimates the tree at about 69 MB with history. Adding this worst case and the 138 KB holder index (decision 11) gives about 76.5 MB, under the 100 MB cap. The likely size is far lower. Each row in the index repeats a field an overlay already changes, and ticket 010 estimates all overlays at 2 to 2.5 MB across every field. The build records the real size per group, and the validation ticket reports it.
- **Why.** Without it, a filter on an old value has to open every record file.

### 8. No other per-group index

- **Choice.** Move learners are already per group. The type chart resolves in memory from `types.json`. Presence lists are the rosters. This settles the map's open question on per-game indexes for move learners, type matchups and presence lists.

### 9. Evolution in a view

- **Choice.** Edges carry `status` in [Decide how evolutions work per game](../tickets/008-evolution-history.md)'s order. Each method carries `recorded` (true when `recordedIn` includes the group), and `absentIn` and `recordedIn` are removed. `evolvesInto` and `evolvesFrom` leave out absent edges. `chain` keeps every edge with its status, so a family tree can grey one out. An unknown forme or species is `undefined`.

### 10. Held items in a view

- **Choice.** `heldItems` keeps the rows for the view's games, which means one game or every game in the group. Coverage `absent` gives `null`. `not-in-sources` removes the field and names it in `unsourced`. This needs a build check that every game in a group shares one held item coverage status. That holds for every group today.

### 11. Item holders

- **Choice.** `items.heldBy(itemId)` on the plain dex (every game) and on a view (its games) returns `{ forme, game, rarity }[]` from a generated `indexes/item-holders.json`, shaped `{ item: [forme, game, rarity][] }`. Built from today's data it holds 5,451 rows for 119 items and measures 138 KB. An unknown item gives `undefined`.

### 12. Calls that already work per group

- **Choice.** In a view, `learnsets.get`, `moves.learners`, `encounters.forForme`, `encounters.forSpecies` and `machines.get` pass the view's group or games to today's code. A named group never falls back, which matches today's rule for an explicit group.

## Audit

The audit ran as `council-audit single-mode`, with the Claude seat on `haiku`. Gemini and GPT were skipped by the user's choice. It approved in round 4 with a score of 8.

| Round | Verdict | Score | Problems raised | Outcome |
| --- | --- | --- | --- | --- |
| 1 | DISAPPROVE | 6 | 4 blocking, 3 minor | All seven fixed: `at` made async with a check, `ShadowType` narrowing typed and tested, every per-group selector removed from the plain dex (decision 2), values for `unknown` presence tied to ticket 003, a real key-path removal check, measured sizes, and a fuller type sample. |
| 2 | DISAPPROVE | 7 | 1 minor | Fixed. The size arithmetic no longer contradicts itself. |
| 3 | DISAPPROVE | 6 | 1 blocking, 1 minor | Blocking problem fixed and rebutted. No 7 MB budget ever existed. The bullet now checks the worst case against ticket 010's real caps. The minor problem was a wrong line number in the brief, not in the work. |
| 4 | APPROVE | 8 | 1 minor | Declined, see below. |

Declined minor problem:

- "The likely size is far lower" in decision 7 is not measured. Declined because the bullet states the worst case, which is measured and under both caps. It marks the lower figure as an estimate, and the build measures the real one.

## For the master

Surfaced: build the game view and strict options (task, blocked by the spec ticket). The spec ticket must add `indexes/version-groups/` and `indexes/item-holders.json` to spec 13.2, and record the removal of the plain dex's per-group options. The validation ticket gains three checks: one held item coverage status per group, no `unsourced` entry for a field the types do not mark optional, and a size report for the per-group index.
