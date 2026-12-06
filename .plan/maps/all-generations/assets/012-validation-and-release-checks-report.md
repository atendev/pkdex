# Decision report: Decide validation and release checks for history

Ticket: [Decide validation and release checks for history](../tickets/012-validation-and-release-checks.md). Run in auto mode as a child of the wayfinder master. Two `sonnet` subagents wrote the inventories first. The main thread then wrote two rounds of questions, each with options and a recommendation. A grilling subagent on `sonnet` answered them, and a single-mode council audit checked the result.

## Inputs

- [012-check-inventory.md](./012-check-inventory.md): the 103 checks, goldens, exception files, report items and docs changes that the answers of tickets 003 to 010, 016 and 017 already set, grouped by area. It ends with twelve conflicts between those answers.
- [012-tooling-map.md](./012-tooling-map.md): how today's gate, goldens, shrink, bump detector, generated docs and CI work, with `file:line` cites, and fifteen places where history data would slip past them.

## Facts checked by the main thread

- The gate (`scripts/checks/gate.ts`) runs schema, integrity, core, tags, evolutions, findings hooks, golden and shrink. Goldens are 12 hand-edited files with 60 records, compared by whole-record deep equality. No command regenerates them today.
- Shrink is a per-entity record-count drop against the previous build manifest, excused by `exceptions/shrink-acceptance.json` keys `<entity>:<delta>`. Embedded `history` is invisible to it.
- The fingerprint reads only `src/records.ts` interfaces that have a `@source` field and compares type strings. The API report diff compares a set of unique lines. Pre-1.0, breaking maps to a minor bump and the rest to a patch. A `schemaVersion` change counts as breaking.
- CI runs typecheck, tests, `fingerprint --check`, `docs:check` and a fixture build through the real gate. It never runs a live build or checks that `api/pkdex.d.ts` is fresh.
- `scripts/schema/index.ts` has `toJsonSchemas()`, but only a test calls it. The package ships no JSON Schema file.
- `CONTEXT.md` listed eight mechanics, without the `evolution` key that ticket 008 added.

## Decisions

| # | Question | Options | Choice and reason | Made by |
|---|---|---|---|---|
| 1 | Key paths in `unsourced` | `field.key` paths on an allowlist; a separate `unsourcedKeys` key; the whole `damageTaken` unsourced | Paths, one level deep, allowlist holding only `damageTaken`. One marker, and it matches the Shadow answer. The subagent added that a path key must exist in the snapshot map or the type's closed key set, and that a path with no parent value needs a snapshot field | grilling subagent, accepting the recommendation with refinements |
| 2 | Overlay schemas | derived from the record schema and tags; hand-written | Derived, so the two cannot drift. A `@history` tag with no field fails, and a test snapshots one derived schema | grilling subagent, accepting the recommendation with refinements |
| 3 | Mechanics keys | nine keys, closed set | Nine, closed. `CONTEXT.md` now lists `evolution` | grilling subagent, accepting the recommendation |
| 4 | Presence coverage values | three values, per ticket 010 | Three. A `partial` kind needs a roster key and a cited scope note | grilling subagent, accepting the recommendation |
| 5 | Item `price` with no group source | `unsourced`; `unset` | `unsourced`. `unset` only where a source says the item has no price | grilling subagent, accepting the recommendation |
| 6 | `hiddenAbilityUnreleased` | never `false`, `null` where hidden abilities are absent, `unset` where released | As recommended. This reconciles tickets 007 and 017 | grilling subagent, accepting the recommendation |
| 7 | Null rule with presence governors | null exactly when any governor is absent | As recommended, with a failing test input in each direction | grilling subagent, accepting the recommendation with a refinement |
| 8 | Conflict key grammar | `<kind>:<id>:<fieldPath>:<vg>` with edge ids `<from>><to>` | As recommended. Malformed keys fail when the file loads | grilling subagent, accepting the recommendation with a refinement |
| 9 | Where checks live and how they fail | split modules with stable ids; one large module; warn-only first build | Split modules, stable ids, every check fails. Stale entries fail in the three history-era exception files only | grilling subagent, accepting the recommendation |
| 10 | Golden records | whole-record goldens plus cited history facts; whole-record only | Both. Facts are hand-written with a `cite`, and no command writes them. `golden --write` needs the flag and never adds IDs | grilling subagent, accepting the recommendation with refinements |
| 11 | Who owns the resolver | one `applyOverlay` in `src/`; a gate copy | One function in `src/`, no I/O, landing before the checks that need it. The facts file is the conformance suite for gate and client | grilling subagent, accepting the recommendation |
| 12 | Shrink | overlay and presence counts; also count overlay entries | Counts only. Value changes go to the build report | grilling subagent, accepting the recommendation |
| 13 | Bump detector | fix blind spots before the history build; leave it | Fix fingerprint reach, one-level alias expansion and per-file multiset API diff first. No data-value bump signal | grilling subagent, accepting the recommendation |
| 14 | Generated docs | generated History sections and new pages; hand-written | Generated from the tags | grilling subagent, accepting the recommendation |
| 15 | CI | history fixture plus `api/` freshness; a live build job | Fixture over ten groups, failing inputs through the real gate, and the `api/` diff. No live build | grilling subagent, accepting the recommendation with a refinement |
| 16 | Sizes and report | 80% warning plus report tables; a per-group byte budget | Warning and report tables. No byte budget | grilling subagent, accepting the recommendation |
| 17 | The last map's three release problems | release checklist; a new ticket | Release checklist, owned by the release-prep task from the spec ticket | grilling subagent, accepting the recommendation |
| 18 | Output registration | `OUTPUT_SCHEMAS` entry plus an allowlist test; publish JSON Schemas | The entry and the test. Overlay schemas also pass through `toJsonSchemas()` in a test | grilling subagent, accepting the recommendation with a refinement |
| 19 | Determinism | order check plus double build; double build only | Both. `history:order` names the first item out of order | grilling subagent, accepting the recommendation with a refinement |
| 20 | Gap reporting | report section; gate against `gaps.md` | Report section only. The build never reads `.plan/` | grilling subagent, accepting the recommendation |
| 21 | Value checks on history | run hooks per resolved view; snapshot only | Per view. Each hook declares `snapshot-only` or `per-view` | grilling subagent, accepting the recommendation with a refinement |
| 22 | Overlay references | resolve and be present in the group; resolve only | Present or `unknown` in the group's roster. This catches `@pkmn` leaks | grilling subagent, accepting the recommendation |
| 23 | A third facts rule from the subagent: a test fails when a fact equals the build output and lacks a cite | add it; drop it | Dropped. The non-empty `cite` check already covers it | main thread, overruling a redundant refinement |
| 24 | Parent values next to a path entry | state the rule | A parent value replaces every key but the path keys and may hold keys the snapshot lacks. Canonical form strips the path keys from both sides before comparing. `unset` never names a path | main thread, fixing council round 1 problem 3 |
| 25 | History keys, group renames and roster paths in the detector | state the coverage | `history:keys` checks every key against `version-groups.json`. Group removal and renames stay with the ID diff on `version-groups.json`. A dropped group key in one record is a patch that lowers the shrink count. Roster files are IDs of type `presence` | main thread, fixing council round 1 problem 2 |

The other seven inventory conflicts are settled in the answer's "Conflicts settled" list: patch-state mods, the `introducedIn` check, difference counts on 0.10.15, the game-to-group mapping, the Shadow type's `damageTaken?: never`, and the price and `hiddenAbilityUnreleased` markers above.

`CONTEXT.md` gains History fact. Mechanic lists nine mechanics including evolution, Mechanic state covers evolution, and Unsourced field names the key-path allowlist.

## Audit

Single-mode council, `claude` seat on `haiku`.

| Round | Verdict | Score | Problems |
|---|---|---|---|
| 1 | DISAPPROVE | 6 | 1 blocking: the report link was broken. 2 blocking: tooling blind spots 3, 11 and 12 were not covered. 3 minor: the parent-value rule beside a path was unstated. 4 minor: "all 32 groups have all nine" read as a finding, not a check rule |

Ledger after round 1: problem 1 fixed (this report). Problem 2 fixed (decision 25). Problem 3 fixed (decision 24). Problem 4 fixed (the answer now states it as the `mechanics:keys` rule).

| 2 | DISAPPROVE | 6 | 1 blocking: the storage one-of rule seemed to clash with a `damageTaken` value beside `damageTaken.shadow`. 2 minor: blind spot 14 (`docs:check` must lint map value types) was not stated |

Ledger after round 2: problem 1 fixed (the answer states that the one-of rule applies per path, and when it is broken). Problem 2 fixed (a docs bullet requires `docs:check` to lint every interface reachable from a `PAGES` root).

| 3 | APPROVE | 8 | 1 minor: the gate and golden facts in "Facts checked by the main thread" rest on the main thread's word, since the inventories were outside the seat's read set |

Declined minor problems:

- Round 3, problem 1: declined. Each fact comes from [012-tooling-map.md](./012-tooling-map.md), which cites `file:line` for it, and the main thread checked the golden file list and `package.json` scripts directly.
