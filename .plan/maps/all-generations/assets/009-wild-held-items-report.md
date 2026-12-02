# Decision report: Decide how wild held items ship

Ticket: [Decide how wild held items ship](../tickets/009-wild-held-items.md). Run in auto mode as a child of the wayfinder master. The main thread checked the facts, then wrote each question with its options and a recommendation. A grilling subagent on `sonnet` answered over two rounds. The council ran in single mode: only the Claude seat sat, on `haiku`, and the Gemini and GPT seats were skipped. It approved in round 3 with a score of 9. The repo has no ticket loop of its own, so the runner's gates applied.

## Facts checked by the main thread

The main thread read PokeAPI `pokemonitem` from the build's source cache with throwaway scripts. The cache holds three copies of each species page, left over from older query text, so every count below is over distinct rows. The build reads one copy per page, because the cache keys each file by a hash of the query and its variables (`scripts/pipeline/cache.ts`).

- 5,448 rows, 452 Pokémon, 119 items, in 24 of 53 games: the 22 mainline games of Gens 3 to 7, Colosseum (14 rows) and XD (21 rows).
- Diamond and Pearl differ in 6 rows each, over the Electirizer and Magmarizer rates. Every other version group's games match.
- Rarity takes the values 1, 5, 50 and 100. No (Pokémon, item, game) repeats, and the highest sum for one Pokémon in one game is 100.
- No held item is a crosswalk `drop`. `pretty-wing` maps to `pretty-feather`. Six dropped Minior colour rows carry the same Star Piece rows as the kept `minior-meteor`.
- The current build drops a held item that resolves to `drop` without a word (`scripts/build/species.ts`, `resolveItem`).
- One web search matched the Colosseum rows to the items Shadow Pokémon carry when snagged (dragonflycave's shadow list, Bulbapedia's List of Shadow Pokémon). That match shaped the Colosseum and XD question. It is not cited in anything that ships.

## Decisions

| # | Question | Options | Choice and reason | Made by |
|---|---|---|---|---|
| 1 | Key grain | per game; per version group; per group with a per-game exception | Per game. It is the source's grain, Diamond and Pearl differ, and ticket 007 already keyed the field by game | grilling subagent, accepting the recommendation |
| 2 | Where the rows live | `Forme.heldItems` flat list; a per-game file; an item-side index | Keep `Forme.heldItems` as `{ item, game, rarity }[]`, sorted by game then item, rarity as the integer percent. An item index belongs to the client API ticket | grilling subagent, accepting the recommendation |
| 3 | Marker for games with no rows | per-game coverage from a cited table; derived from rows and mechanics; the overlay `unsourced` list; a status on the version group | `Game.heldItemCoverage` from `tables/held-item-coverage.json`, `present \| absent \| not-in-sources`, one row per game. A full table means a lost source fails the build. Expected: 24, 6 and 23 | grilling subagent, accepting the recommendation |
| 4 | Colosseum and XD rows | ship under `heldItems` with a note; drop them; a separate field | Ship them with a note. They answer the same question | grilling subagent, accepting the recommendation |
| 5 | A forme with no rows in a `present` game | holds nothing per the source; unknown | Holds nothing per the source, as with encounters. Known holes go in notes | grilling subagent, accepting the recommendation |
| 6 | A `no-wild` status for games such as Champions | none; add one from a cited table | None. No allowed source states it, and `not-in-sources` is never "probably absent" | grilling subagent, accepting the recommendation |
| 7 | The two older gap rows | append one exact row; edit the old rows | Append one row naming the 23 games. The final gap report drops the old rows | grilling subagent, accepting the recommendation |
| 8 | Glossary terms | add Wild held item and Held item coverage | Add both | grilling subagent, accepting the recommendation |
| 9 | Coverage table disagrees with the mechanics record | fail the build; mechanics wins | Fail and name both files. The subagent first suggested that mechanics wins, then withdrew it | grilling subagent, accepting the recommendation |
| 10 | Row checks | uniqueness, rarity 1 to 100, sum at most 100, drop or unresolved fails; also pin rarity to {1, 5, 50, 100} | The first set, without pinning. The subagent had suggested pinning in round 1 and withdrew it | grilling subagent, accepting the recommendation |
| 11 | Rows on a dropped PokeAPI Pokémon (Minior colours) | allowed when the same rows sit on a kept forme of the species, else fail; always fail; drop silently | Allowed only as exact duplicates, counted in the build report | grilling subagent, accepting the recommendation |
| 12 | Coverage row fields | a cite on every row; cite only non-present rows | Every row has `source`, with `reason` required unless `present` | grilling subagent, from its own round 1 note |
| 13 | The Colosseum and XD note's cite | Bulbapedia as explanation; in-source facts only; both | The subagent chose both. The council's round 1 blocked the Bulbapedia cite, so the note now cites only PokeAPI and says the source does not show how the Pokémon are obtained | grilling subagent, overturned by the council seat |
| 14 | Where coverage ships | on the game; on the version group | On the game, beside `encounterCoverage` | grilling subagent, accepting the recommendation |
| 15 | Field name | keep `heldItems`; rename to `wildHeldItems` | Keep it. A rename breaks clients and "wild" is wrong for Colosseum and XD | grilling subagent, accepting the recommendation |
| 16 | Mapped held items | count them in the build report | Count them, as information | grilling subagent, from its own round 2 note |
| 17 | Deduplicate cache pages | the subagent proposed a build check | Flagged false by the main thread: the cache keys files by query hash, and the build reads one copy | main thread |

## Audit

| Round | Verdict | Score | Problems | Outcome |
|---|---|---|---|---|
| 1 | DISAPPROVE | 7 | Blocking: the Colosseum and XD note cited Bulbapedia, which the map rules out as a source. Minor: the gap row said it "replaces" the older rows, which stay in place | Both fixed. The note, the field doc and the glossary term now say only what PokeAPI shows. The gap row and the ticket say "supersedes", and the older rows stay until the final gap report |
| 2 | APPROVE | 8 | Minor: the Facts bullet said the outside Shadow Pokémon match "explains the choice", though the choice should rest only on allowed sources | Fixed. The bullet now says the choice rests only on the rows being in PokeAPI |
| 3 | APPROVE | 9 | None | Approved on the current state |

## Declined minor problems

None.

## Left to other tickets

- [Choose the storage layout for history](../tickets/010-storage-and-schema-version.md): where `heldItemCoverage` sits.
- [Prototype asking the client about a game](../tickets/011-client-api-for-games.md): an item-to-formes index.
- [Define validation and release checks](../tickets/012-validation-and-release-checks.md): the six build checks.
