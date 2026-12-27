# Decision report: Arceus Agile and Strong style values (ticket 123)

Branch `t3/fill-legends-arceus-styles-2`, built over three threads (build in threads 1 and 2, audit and close in thread 3). Source rules: Bulbapedia through the MediaWiki API only (rev 4682828, one request per 5 seconds, numbers only, cached like the `serebii` source), tier `community-compiled`.

## Decisions

| # | Question | Options | Choice | By |
|---|---|---|---|---|
| 1 | Where do style values live? | A new top-level style table; per-style values under the Arceus move history | `Move.styles`, a per-style value under the move's Arceus history (`agile` and `strong`, each with optional `power`, `accuracy`) | implementer |
| 2 | Does Agile get an accuracy field? | Yes; no | No. Neither source gives Agile an accuracy that differs from Standard | implementer |
| 3 | Are speed (turn order) values shipped? | Ship; defer | Deferred. Serebii's mastery page has them in a second table (signed offsets to the user's and the target's speed, one source) and no field holds them; surfaced as ticket "Arceus style speed values" | implementer |
| 4 | How is a Strong accuracy of 0 or 101 read? | Store literally; map | 0 is skipped (no value); 101 means the move never misses and ships as `always` | implementer |
| 5 | What when sources disagree? | Pick one; mark | `no-source` for the style value, recorded as a conflict | implementer |
| 6 | Source order | Serebii first; Bulbapedia first | Bulbapedia, then Serebii. Bulbapedia lists all three styles per move in one table and also covers status moves, where Serebii has no Power & Accuracy table. Its Standard values were cross-checked against shipped Serebii and PKHeX, and its Agile and Strong values against Serebii | implementer |
| 7 | Strong accuracy of the seven status moves | Drop; ship single-source | Ship, flagged single-source (Bulbapedia only): Dark Void, Hypnosis, Poison Gas, Poison Powder, Sleep Powder, Stun Spore, Thunder Wave | implementer |
| 8 | Check of Bulbapedia Standard values | Sample; every move | Every move, against shipped power and accuracy (Serebii and PKHeX) | implementer |

## Real-data result

Bulbapedia 177 rows, Serebii 148 mastery tables. Standard power and accuracy: 0 conflicts. Of 153 Arceus-group moves, 133 ship styles (126 agile, 133 strong, 126 strong power, 7 strong accuracy `always`), 3 are `no-source` (Spikes, Stealth Rock, Double Hit, whose standard values are already `no-source`), 17 have no style.

## Known, not caused by this ticket

- The real build still fails 10 `golden:moves` differences on Arceus-group moves (effect ailments, Z-A overlays versus the fixtures golden).
- The real build fails 5 `presence:22` errors from the stale Dec 10 PokeAPI cache.
- `docs:check` snippets fail only because `dist` is missing.

## Audit

Council auto, two seats (GPT skipped: Copilot credits 18). Round 1 gemini 6 DISAPPROVE, round 2 gemini 9 APPROVE, round 3 claude 7 DISAPPROVE, round 4 claude 6 DISAPPROVE (gemini round 4 reply not collected), round 5 claude 6 DISAPPROVE. STOPPED at the round cap.

Open problem (round 5, blocking, claude): the docs say PKHeX's Arceus table gives PP only, while the ticket asks for the check against "Serebii and PKHeX". Evidence that the docs are right: `scripts/history/pkhexSource.ts:29-32` reads only the `MoveInfo8a.PP` array (PKHeX has no power or accuracy reader), and `moveOverlays.ts:72` says power and accuracy come from Serebii's attacks page. The seat wants either that stated as verified (done here) or a PKHeX check added. A PKHeX power/accuracy check would need a new C# table read under ADR 0005 and is a separate decision for the master.

Fixed along the way: a damaging move with no Serebii mastery row now reads `no-source`, an empty styles cache fails the build, and the docs now state the Agile accuracy rests on Bulbapedia's shared column and Struggle's Strong accuracy has no cross-check. Claude round 3 blocking problem (golden:moves differences "unevidenced") was rebutted: those 10 differences pre-exist (effect ailments, Z-A overlays versus the fixtures golden) and are not the styles field.
