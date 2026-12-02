# Public docs decision report

Ticket: Implement the public docs set. Branch `t3/pkdex-public-docs-037-h4`. Audit: single mode, Claude seat only, three rounds. Round 1 DISAPPROVE 6, round 2 DISAPPROVE 7, round 3 APPROVE 8.

## Decisions

**1. README.** Rewritten around `createDex` and the 34 PokeAPI-name dexes, in the order of spec 15.2. `Dex.load()`, `regional-*` dexes, `includeDLC` and the stale `getSprites`/`getAllSprites` docs are gone, which closes ticket 048. Made by the implementer.

**2. Schema pages.** `scripts/docs/schema.ts` reads the TSDoc and `@source` tags from the record types and writes `docs/schema/<type>.md`, with Field, JSON type, Required, Source, Cross-check and Summary columns. `bun run docs:schema` regenerates them and `--check` fails on a stale page. `src/records.ts` and the `api/pkdex.d.ts` report gained the TSDoc that the generator needs. Made by the implementer.

**3. Limitations page.** Hand-written prose plus five generated regions (encounter coverage, sprite gaps, absent values, text redactions, Pokédex coverage). `scripts/docs/regions.ts` writes them sorted, at most five example IDs per group. `ci.yml` only checks that the markers are well formed, as spec 15.5 says. Made by the implementer.

**4. CONTRIBUTING and `docs/maintaining.md`.** They cover the content lists in spec 15.7. Release operations that depend on `release.yml` describe the planned inputs. Made by the implementer.

**5. CI doc gates.** No `ci.yml` existed, so one was added with a `test` job and a `docs` job. The docs job builds declarations with `tsc -p tsconfig.build.json` (no data needed) and runs `bun run docs:check`: schema freshness plus TSDoc and `@source` lint, region markers, `ts` snippets typechecked against `dist/index.d.ts`, relative links and anchors with GitHub slug rules, and no removed sprite methods. `package.json` `files` now includes `CHANGELOG.md`. Made by the implementer.

**6. Absent-value reasons (audit finding).** The seat found that one reason group listed IDs that did not match its text. Options: edit the data reasons, or hide the mismatch in the generator. Chosen: the cause was wrong text, not a display problem. Six Z-A megas carried the Ogerpon Terastal reason: magearna-original-mega, meowstic-f-mega, meowstic-m-mega and the three tatsugiri megas, each for `baseExperience` and `evYield`, so twelve entries. Their `exceptions/absent-fields.json` text now matches the Z-A mega reason, so the Z-A group is 49 entries per field and the Ogerpon group is its 4 formes. Only reason text changed, no keys. The brief preferred a generator fix, but the generator cannot know which text is wrong, so this edits reason text only. Made by the main thread after the round 1 finding.

**7. Internal spec citations.** The reasons cite `spec 6.x`, `spec 9.x` and `spec 3.2`, and the spec is not shipped. The generator now strips any parenthetical containing `spec <n>` when it writes a region (`publicReason`), and a test asserts that `docs/limitations.md` has none. The data text keeps its citations for contributors. Made by the main thread after the round 1 finding.

**8. Spec citations in shipped TSDoc.** Nine `(spec N.N)` citations in `src/` and `api/pkdex.d.ts` ship in `dist/*.d.ts`. Chosen: remove them from the source, the generator template in `scripts/generate-client.ts` and the API report, and add a test that fails if one returns. Made by the main thread after the round 2 finding.

## Audit

Round 1 (6, DISAPPROVE):
1. Blocking, the Ogerpon reason group listed non-Ogerpon IDs. **Fixed** (decision 6). The seat named three of the six formes. After the first fix the group still showed seven entries, and a check found the three Tatsugiri megas with the same wrong text.
2. Minor, the public page cites sections of an unshipped spec. **Fixed** (decision 7).

Round 2 (7, DISAPPROVE):
1. Minor, the Z-A reason for the twelve relabelled entries had no source evidence beyond the `mega` name. **Rebutted** with the cached PokeAPI rows: the six formes have pokemon ids 10314 to 10326, inside the id block (10278 to 10326) of the other Z-A megas, while older megas sit at 10033 to about 10090, and each row has a null `base_experience`. The seat accepted this in round 3, as an inference from the id block.
2. Minor, shipped TSDoc (`src/`, `api/pkdex.d.ts`) still cited `spec N.N`. **Fixed** (decision 8).

Round 3 (8, APPROVE): one minor problem left, the Z-A wording rests on the id block and not on an explicit source label. Declined: 1 (the evidence holds and the seat accepted it).

Verification at the final commit: `bun run typecheck` clean, `bun test tests` 508 pass, 8 skip, 0 fail (the 8 skips need `data/`), `bun run docs:check` all five checks ok with declarations built.

## Gates skipped

The commit-gate question to the user (the master merges), CI runs (the master runs CI on the merged batch), and the Jev audit (run by the parent).

## Not done on purpose

`release.yml` gates 6 to 9 and the packed README link rewrite belong to ticket 038. `docs:check` needs `dist/`, so the doc job builds it first, and the snippet test skips when `dist/` is missing. The `rebuild-data.yml` and `publish.yml` workflows were left as they are.

## Surfaced

- The `exceptions/absent-fields.json` reasons cite spec sections, which the generator now hides from the public page. Rewriting the data text without spec numbers would let the generator drop that filter.
