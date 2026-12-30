# Decision report: Add presence states, old names and bag pockets

## Decisions made while building

All by the agent, in auto mode.

| Question | Options | Choice |
| --- | --- | --- |
| Where old-name aliases live | `renames.json`, a new file | new `aliases.json` |
| Which name pages to read | all, only those with an older name | move and ability pages where a one-time scan found one; every item page, for pockets |
| Spellings dated only by a spin-off or game-specific wording | read, skip | skipped (Dowsing MCHN, Conversion2) |
| Pocket in Colosseum, XD, Let's Go, Legends, Champions | generation's pocket, `no-source` | `no-source` |
| Pocket of an item with no Bulbapedia page | `no-source`, keep | keeps today's pocket, listed in limitations |
| National Pokédex in unlisted groups | `absent`, `unknown` | stays `unknown`: no source says the games lack it |
| PokeAPI comparisons of `stored` fields | all, only where they ran before | only where they ran before |
| Ability presence in Let's Go | list stored abilities, empty | stays empty |
| Proof of the held-item states | new page extracts, cited revision | cited Bulbapedia revision, checked against wild held item rows |

## Audit

One seat (`claude`, `claude-opus-5-6`). Gemini was skipped (5-hour quota 2% left) and GPT (17 Copilot credits left).

| Round | Verdict | Score | Problems |
| --- | --- | --- | --- |
| 1 | DISAPPROVE | 6 | held items of Let's Go, Arceus, Z-A and Mega Dimension still read `not-in-sources`, against the decision (both fixed) |
| 2 | APPROVE | 9 | none |

No problem was declined.

## Not checked

- No build from fresh sources has run, so size limits are checked on fixtures only.
- The Z-A `present` held-item state rests on the cited page alone: its check cannot fail on data.
