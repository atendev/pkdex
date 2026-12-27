---
type: grilling
blocked_by: [010-storage-and-schema-version, 008-evolution-history, 009-wild-held-items]
claimed_by: wfm-all-generations-master-1796244066
assets: []
---

# Decide validation and release checks for history

## Question

Which build checks, golden records, shrink rules, bump-detector rules and generated docs cover historical data? The release tooling has known blind spots listed in [research-blast-radius.md](../assets/research-blast-radius.md).

Inputs from batch 3: [Decide how evolutions work per game](./008-evolution-history.md) adds regression cases, and [Decide how wild held items ship](./009-wild-held-items.md) adds six build checks. Both are listed in those answers.

Inputs from batch 4: [Choose the storage layout for history](./010-storage-and-schema-version.md) adds build checks and the bump to schema version 2.

Overlap from batch 4: [Choose the storage layout for history](./010-storage-and-schema-version.md) and [Decide the shape of Shadow moves and the Shadow type](./016-shadow-moves-and-type.md) ran in parallel. Storage defines `unsourced` as a list of field names, and a field may appear in only one of a value, `unsourced` or `unset`. The Shadow answer requires `unsourced` entries that can be key paths, such as `damageTaken.shadow` beside a `damageTaken` value. Settle the key-path form and how the canonical-form checks treat it.

## Answer

Decided in auto mode: the main thread asked two rounds of questions, a grilling subagent on `sonnet` answered them, and a council audit checked the result. The [decision report](../assets/012-validation-and-release-checks-report.md) records each decision. Two inventories back it: [the check inventory](../assets/012-check-inventory.md) lists the 103 checks earlier answers already set, and [the tooling map](../assets/012-tooling-map.md) shows how today's gate, goldens, shrink, bump detector, docs and CI work and where history data would slip past them. `CONTEXT.md` gains History fact, and Mechanic, Mechanic state and Unsourced field are amended.

### The check list

The check inventory is the list of history checks. This answer adds the rules below and settles the inventory's twelve conflicts. [Assemble the generations spec](./013-assemble-the-spec.md) copies both into the spec.

### Key paths in `unsourced`

- An `unsourced` entry is a history field name or a key path `field.key`, one level deep. Paths are allowed only on fields in a closed allowlist of map-valued fields, which today holds only type `damageTaken`.
- `field` and `field.key` may not both appear. If the overlay writes a value for `field`, that value has no key `key`.
- `key` must be a key of the snapshot's map or of the map type's closed key set (the type IDs), so a typo fails. A path entry may stand without a parent value only when the snapshot has the field.
- A written parent value replaces the whole field for every key except the path keys, so it may hold keys the snapshot lacks, as `???`'s chart does. Canonical form drops the path keys from both the parent value and the snapshot value, then compares them by deep equality, and omits the parent when they match. A path entry is always written, like any `unsourced` entry.
- `unset` never names a path. Only `unsourced` does.
- The storage rule that a field appears in only one of a value, `unsourced` or `unset` applies per path. `damageTaken` and `damageTaken.shadow` are different paths. A written `damageTaken` value covers every key except the path keys, so the rule holds when `damageTaken` is a value and `damageTaken.shadow` is unsourced. The rule is broken if the value also holds `shadow`, or if `damageTaken` itself sits in `unsourced` or `unset`.
- In Colosseum and XD, every present type's overlay names `damageTaken.shadow`, and the rest of its Gen 3 chart stays a sourced value. The Shadow type's own overlay names the whole `damageTaken`, never a path under it. `ShadowType.damageTaken?: never` forbids a value, not an `unsourced` entry, so the overlay schema accepts it.

### Conflicts settled

1. **Mechanics keys.** There are nine: `abilities`, `hiddenAbilities`, `natures`, `heldItems`, `specialStat`, `moveCategory`, `evolution`, `breeding` and `effortYield`. The key set is closed. `mechanics:keys` requires each of the 32 groups to carry all nine and fails on an unknown key.
2. **Presence coverage.** Three values, `sourced`, `partial` and `not-in-sources`, as [Choose the storage layout for history](./010-storage-and-schema-version.md) set over [Model what exists in each game](./005-presence-per-game.md). A `partial` kind needs a roster key and a cited scope note in the coverage table.
3. **Item `price`.** Where the snapshot has a price and no source gives one for the group, the overlay names `price` in `unsourced`. `unset` applies only if a source says the item has no price there. An item with no snapshot price and no group price writes nothing.
4. **`hiddenAbilityUnreleased`.** Never `false`. It is `null` in groups where `hiddenAbilities` is absent, and `unset` in a group where the snapshot is `true` but the group's hidden ability is released.
5. **The null rule.** An overlay field is `null` exactly when at least one of its `@mechanic` governors, a mechanic key or an entity's presence, is absent in that group. A snapshot field is `null` exactly when a governor is absent in scarlet-violet. Any other `null` fails. The check's tests carry a failing input in each direction.
6. **Conflict keys.** `exceptions/history-conflicts.json` keys read `<kind>:<id>:<fieldPath>:<vg>`. `fieldPath` may use the key-path form. Presence conflicts use field `presence`. Evolution edges use kind `evolution`, id `<fromForme>><toForme>`, and field `absentIn` (a mod drops an edge that has a recorded method) or `ref.<kind>.<id>` (a recorded method names an entity absent in the group). A malformed key or unknown kind fails when the file loads.
7. **Patch-state mods.** No exception entry may cite `gen9predlc`, `gen9dlc1` or `gen8dlc1`, as [Choose which fields carry history](./007-history-fields.md) set, and the build checks it. Entries that 004 justified with those mods are rechecked against `@pkmn` Gen 8 base data when the build first runs.
8. **`introducedIn`.** Presence before `introducedIn` fails, as 005 decided. It sits in the presence module.
9. **Difference counts.** 007's counts were measured on `@pkmn` 0.10.11. The build report re-measures them on the pinned 0.10.15, and nothing gates on them beyond shrink.
10. **Games and groups.** Held item check 3 maps each game to its version group before it compares `heldItemCoverage` with the group's `heldItems` mechanic.

### Gate layout

- New gate modules `scripts/checks/history.ts`, `presence.ts` and `mechanics.ts` hold the new checks. Evolution, held item, Shadow and reference checks extend `evolutions.ts`, `core.ts` and the integrity pass.
- Every check has a stable id, such as `history:canonical`, `history:order`, `presence:dlc-equal` or `mechanics:keys`. Exception files and the build report name checks by id.
- Every check fails the build. Only build report items do not.
- Stale entries in the three history-era exception files, `history-conflicts.json`, `presence-unknown.json` and `evolution-source-errors.json`, fail the build. Older exception files keep report-only staleness.

### Overlay schemas

- The build derives each entity's strict overlay zod schema from its record schema and the `@history` and `@mechanic` tags in `src/records.ts`. Each history field is optional. It takes `| null` only if it has a governor. `unsourced` and `unset` are enums of the entity's history fields, plus the allowlisted paths for `unsourced`. `unset` admits only optional fields.
- A `@history` tag on a name with no record field fails. A test snapshots the derived schema for one entity, and the schema test runs the overlay schemas through `toJsonSchemas()`. Nothing publishes a JSON Schema file.
- `presence` gets an `OUTPUT_SCHEMAS` entry. A test fails when the layout writes an output with neither an `OUTPUT_SCHEMAS` entry nor a place on an explicit allowlist.

### Checks on resolved values

- **One resolver.** A pure `applyOverlay(record, vg)` lives in `src/`, with no I/O and no imports from `scripts/`. The gate imports it. It lands with the first build task that ships history, before any check that needs it. [Prototype asking the client about a game](./011-client-api-for-games.md) owns the public call shape. The gate-facing signature is fixed here.
- **Hooks per view.** The existing per-field checks in `core.ts` and the findings hooks run over every resolved (record, group) view as well as the snapshot. Each hook declares `snapshot-only` or `per-view`, and a hook that declares neither fails. Availability's exact check against scarlet-violet is `snapshot-only`. Each (record, group) is resolved once and shared across hooks.
- **References.** Every ID an overlay value names (types, abilities, moves, items) must exist and be `present` or `unknown` in that group's roster, with types following the type presence rule. Only `history-conflicts.json` can excuse a failure. This check catches `@pkmn`'s leaks, such as Gen 1 Gengar with Levitate.
- **Canonical form and order.** An overlay value equal to the snapshot fails `history:canonical`, not a hook. `history:order` requires `history` keys in `version-groups.json` order, overlay value fields in record-interface order followed by `unsourced` and then `unset`, and `unsourced`, `unset` and roster IDs sorted by code point. It names the record, group and field of the first item out of order. A CI test builds the fixture twice and compares the bytes.

### Golden records and history facts

- The whole-record goldens in `tests/golden` gain their `history`. A new `bun run golden --write` rewrites them. It refuses to run without `--write`, and it touches only IDs already listed, never adding one. The PR shows the diff for review.
- A new `tests/golden/history-facts.json` holds hand-written facts `{ kind, id, vg, path, expected, cite }`. Each fact is checked against `applyOverlay`'s result for that group. `cite` names the source row or `@pkmn` path the value rests on. It must not be empty, and no command writes the file. Both the gate and the client tests run it as the conformance suite.
- Seed facts: Gen 1 Clefable's type is Normal. Gen 1 Gengar's abilities are `null`. Gen 1 has `spa` equal to `spd`. Curse's type is `unknown` (`???`) in Gens 2 to 4. A Colosseum type overlay names `damageTaken.shadow`. Shadow Rush's record. The Electirizer rarity differs between Diamond and Pearl. The five evolution regressions from [Decide how evolutions work per game](./008-evolution-history.md): Feebas in ORAS (both methods, only beauty recorded), Feebas in BDSP (row dropped), Leafeon in Sword and Shield, Alolan Raichu (default, no Scarlet and Violet claim) and Champions (every edge `unknown`).
- New golden files: one presence roster, a DLC roster that must equal its base game's, and `version-groups.json` with the red-blue mechanics.

### Shrink

- `countExtras` gains `history.<kind>`, the count of (record, group) overlays per kind, and `presence.<vg>.<kind>`, the count of `present` IDs. Any drop fails unless `exceptions/shrink-acceptance.json` has `<name>:<delta>`.
- Entries inside an overlay are not counted. Value changes go to the build report.

### Bump detector

These fixes land before the history build, so the detector measures the history change itself.

- The fingerprint covers every interface reachable from a docs `PAGES` root, overlay and presence types included, not only those with a `@source` field.
- Type aliases and string-literal unions are expanded one level. Widening counts as additive and narrowing as breaking.
- The API report is diffed as a multiset of lines per file, so a change to one of two identical lines shows.
- Every `history` key must be a version-group ID from `version-groups.json` (`history:keys`), and every overlay key must be a history field of that entity or a reserved key, which the overlay schema enforces.
- Removing or renaming a version group is caught where it already is: the ID diff on `version-groups.json`, with `renames.json` covering a rename. History keys follow the version-group ID and need no ID diff of their own. A group key dropped from one record's `history` is a data change. It counts as a patch and lowers the `history.<kind>` shrink count.
- `pathPattern` folds `presence/*.json` into one path pattern. Adding or removing one group's roster is caught by the ID diff, which reads each roster as an ID of type `presence`. Removal is breaking unless `renames.json` lists it.
- Each fix has a unit test.
- Value changes in overlays add no bump signal. They are a patch and the build report counts them.
- The schemaVersion move from 1 to 2 is the expected 0.x minor. A test asserts the changelog carries the "Breaking (schema)" heading.

### Generated docs

- Each entity page gets a generated History section: a table of its history fields with granularity and governors, built from the `@history` and `@mechanic` tags.
- New pages: `presence`, and a reference page on overlays that covers the three markers, key paths, reserved keys and resolution.
- The `version-group` page documents `mechanics`, `presenceCoverage` and `granularity`. `history` fields carry `@source derived`.
- `docs:check` lints every interface reachable from a `PAGES` root, including the value types of maps such as `history`, so each overlay field needs its `@source` tag.
- `docs/limitations.md` drops "There are no per-generation values" and links the gap report.

### CI and tests

- The fixture build gains a history fixture covering red-blue, gold-silver, colosseum, xd, diamond-pearl, omega-ruby-alpha-sapphire, brilliant-diamond-shining-pearl, sword-shield, scarlet-violet and champions. Every new check and every history fact runs in CI.
- Every new check has a unit test with one failing input, and the failing inputs also run through the real gate entry.
- The docs job adds `bun run api-report` followed by `git diff --exit-code api/`.
- The full live build stays local and in `release.yml`. CI gets no live build.

### Build report and sizes

- The 1 MB file cap and the 100 MB tree cap keep failing the build. A warning at 80% of the file cap names the file and the cap.
- The build report lists the ten largest history-bearing files, overlay counts, and difference counts per kind and field per group. It also lists presence counts per group, mapped held items and dropped rows of the Minior kind.
- An "unsourced" section counts `unsourced` entries per `kind.field` per group and lists the `not-in-sources` coverage and mechanics cells. Nothing gates on it. The build never reads `.plan/`. [Write the final gap report](./014-final-gap-report.md) decides its own shape and may read this section.

### Release checklist

The last map's three open problems need no decision. The spec's release checklist carries each one, owned by the release-prep task that [Assemble the generations spec](./013-assemble-the-spec.md) creates:

- The encounter coverage table omits 11 games with no data.
- The changelog says `renames.json` maps old IDs, but the file is empty.
- `release.yml` publishes with provenance from a private repo, which is untested and expected to fail.

The release itself stays on hold.

### Excluded

A separate `unsourcedKeys` marker, and marking a whole `damageTaken` unsourced where only one key lacks a source. Hand-written overlay schemas. One large `history.ts`, and warn-only checks for the first build. A gate-owned resolver copied into the client. Counting entries inside overlays for shrink. A data-value bump signal. Leaving the bump detector as it is. Hand-written history docs. A live build in CI. A per-group byte budget. A gate that matches unsourced entries to `gaps.md`. Publishing JSON Schemas. A new ticket for the three release problems.

### Left to other tickets

- [Prototype asking the client about a game](./011-client-api-for-games.md): the public call shape around `applyOverlay`, and its client tests run `history-facts.json`.
- [Assemble the generations spec](./013-assemble-the-spec.md): copy the check list, the conflict rulings and the release checklist into the spec, and order the bump-detector fixes and the resolver before the history build tasks.
- [Write the final gap report](./014-final-gap-report.md): may read the build report's "unsourced" section.

Timing: wall 9m, active 9m, user 0s, wait 0s, blocked 0s | grill 5m, implement 56s, audit 2m (3 rounds), fix 40s | tools 78 (42 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 143k | cost $2.53 opus-5-5 + $1.14 sonnet-5-5 + $0.03 haiku-5-5
