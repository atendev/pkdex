# 020 Pokédex coverage: decision report

Ticket: [Pokédex coverage](../tickets/020-pokedex-coverage.md). Auto mode, run as a child of wayfinder-master. The main thread wrote two grilling rounds, a Sonnet grilling subagent answered them, and a single-mode council (Claude seat on Haiku) audited the result. The Gemini and GPT seats did not run. Facts and both rounds are in the [grilling log](./020-pokedex-coverage-grilling.md).

## Evidence

One PokeAPI GraphQL call (every `pokedex` row with its entries, plus every version group) and [census.ts](./020-pokedex-coverage-scripts/census.ts) on @pkmn/dex 0.10.11 Gen 9, on 2026-12-01. The findings that shaped the answer:

- 35 dex rows, 8,010 entries. Every entry names a species, never a forme.
- All 1,025 species in dex rows match a canonical species ID exactly, and the national numbers equal @pkmn `num` for all 1,025.
- Legends: Z-A is already in PokeAPI (`lumiose-city`, `hyperspace`). So is the `champions` roster, which uses national numbers.
- Only `colosseum` and `xd` of the 32 version groups have no dex, and those games have no Pokédex.
- @pkmn has no regional dex data.

## Decisions

Each row gives the question, the options, the choice, who made it, and the audit outcome.

| # | Question | Options | Choice | Decided by |
|---|---|---|---|---|
| 1 | Which dexes ship | all 35; all but `conquest-gallery`; also drop `champions`; national only | all but `conquest-gallery` (34), which becomes a crosswalk `drop` | main thread recommended, grilling subagent accepted |
| 2 | Source | PokeAPI with `pokedex` closed; PokeAPI with it open; curated table | PokeAPI, `pokedex` a closed crosswalk resource. A dex-number row with an unresolved species also fails. | recommended and accepted. The subagent added the unresolved-row rule. |
| 3 | Entry target | species; species plus curated forme list; forme by region match | species only, `{species, number}`. The override tables and synthetic regional dexes are deleted. | recommended and accepted. The subagent added that a dex region is not a forme region. |
| 4 | IDs | PokeAPI name verbatim; shorter pkdex names | PokeAPI name verbatim, with a slug-pattern check | recommended and accepted. The subagent added the check. |
| 5 | Record fields, `introducedIn` for `national` | exceptions entry; curated value 1; optional field | fields `id`, `name`, `sourceIds`, `introducedIn`, `region?`, `versionGroups`, `isMainSeries`, `entries`; `national` gets an exceptions entry | recommended and accepted |
| 6 | National dex vs `num` | ship and assert; drop | ship and assert both ways | recommended and accepted |
| 7 | Reverse lookup | none; derived index plus `pokedexes.forSpecies`; copy into species | `indexes/species-pokedexes.json` and `forSpecies`, returning pokedex IDs | recommended and accepted. The subagent set the ID-not-record return shape. |
| 8 | Marking an uncovered dex | `pokedexCoverage` on version groups plus cited table; nothing; placeholder records | `present` / `no-dex` / `not-in-sources`, with only the last two in the table | recommended and accepted. The subagent set the table to hold only non-derived statuses. |
| 9 | Validation | as proposed | all errors. Contiguity counts from the first number. | recommended and accepted. The subagent added the Unova-from-0 note. |
| 10 | Index fields | add `versionGroups`; keep as is | add `versionGroups`. `isMainSeries` stays out. | recommended and accepted |
| R2-1 | Region vocabulary | PokeAPI names checked at build; `regions.json` closed set; defer | PokeAPI names, checked against PokeAPI's `region` table | recommended and accepted. The subagent set the check against the table, not a list. |
| R2-2 | Champions numbering | as given with exception; `numbering` field; drop numbers | as given, contiguity exception, and each number must equal species `num` | recommended and accepted. The subagent added the `num` check. |
| R2-3 | `forSpecies` contract | as proposed | accepted, `undefined` for an unknown species | recommended and accepted |
| R2-4 | Coverage table home | version groups; games | version groups | recommended and accepted |

## Audit

Single mode, Claude seat only (`gemini` and `gpt` shown as `-`).

- Round 1, DISAPPROVE 7. Three problems:
  - The linked decision report did not exist yet. Rebutted. The runner writes it after approval, in the same commit as the Answer.
  - The grilling log said a species sits in at most 28 dexes counting the national one. It is 29. Fixed.
  - The 36 KB size of `national` was unmeasured. Measured (36,492 bytes) and logged. Fixed.
- Round 2, APPROVE 8. The seat accepted the rebuttal and confirmed both fixes. It raised one minor problem. Its own recompute of the national entries list came to 36,480 bytes, not 36,492, and it did not rerun the 164,406-byte reverse-index size.

One minor problem was declined, the exact byte counts. A minified size depends on the serializer and key order, so a 12-byte gap is expected. The decision rests on "36 KB" and "164 KB" against a 1 MB cap, and the seat confirmed both the 36 KB figure and the 7,810-pair count.

## Assumptions and hand-offs

- Public docs set and Item tags are decided in parallel. Nothing here depends on them.
- The version-group closed set is assumed to ship all 32 PokeAPI version groups, including `colosseum` and `xd`.
- This answer adds `pokedexCoverage` to version groups, one derived index and one client call (`pokedexes.forSpecies`). Spec assembly folds these into Distribution shape and Client API contract.
- The Client API contract's species index field `nationalDex` and the Field inventory's `num` name the same value. Spec assembly picks one.
- CONTEXT.md: "Pokédex" now says entries name species only. "Pokédex entry" and "Pokédex coverage" are new.
