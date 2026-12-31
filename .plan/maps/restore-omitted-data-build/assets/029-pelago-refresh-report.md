# Ship Poké Pelago and Pokémon Refresh data: decision report

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| Ticket 032 says PokeAPI holds 4 Pelago rows and the build fails on more. It holds 254, matching Bulbapedia in game, species and level, rates rounded. Which rates ship? | Bulbapedia's exact rates; PokeAPI's rows kept | Exact rates. The build fails on a PokeAPI row that is not in the table or is off by more than 0.5, and if PokeAPI adds the Akala area. | user |
| Hand-written constants or extraction | hand-written; extracted | Constants by hand, big tables extracted, as cooking did | agent |
| Affection battle lines with no second source | ship from Bulbapedia; leave out | All 61 left out and listed in the build report. `affection-messages` holds only animations and `battleStartChance`. | agent, from ticket 032 |
| Isle Aphun Interesting-Item path text, which Serebii words differently | ship; leave out | Left out and listed | agent, from ticket 032 |
| Generation 8 `minFriendship` | | Endure 180 (BDSP), critical hit 255 (Friendship page). No Generation 8 line ships today. | agent |
| `friendship` row `affection-level-thresholds` | keep; remove | Removed. `affection` is its only home. | agent |
| Lookup shape | | `dex.pelago.get()`, `dex.refresh.get(file)` | agent |

## Audit

Council of one seat (`claude`, opus). Gemini and GPT were out of quota. Round 1 disapproved with score 6, round 2 approved with score 9.

- Blocking, fixed: the Interesting-Item path gave Comet Shard only to the Ultra games.
- Minor, fixed: the path test checked only totals, unknown placeholders passed, and benefit conditions were not documented.
- Minor, declined: the two equal Pyroar petting rows stay, because ticket 032 counts 140 rows. The field's documentation says why.
- Minor, rebutted: `minLevel` is a required field of the extractor's row type; only Generation 8 rows omit it.

## Checks

- `bun test tests`: 2229 pass, 13 skip, 0 fail. Type check and `bun run docs:check` pass.
- A build from real sources in golden-write mode gives 300 rows (46, 70, 84, 100 by stage).
- A plain real build fails on six golden records (`venusaur`, four items, `team-aqua-hideout-area`). The base commit `c5bb4d05` fails on the same six, so this ticket did not cause them.
- `manifests/build-manifest.json` still needs a fresh-source build. The schema fingerprint was made from the real build's file list.
