# Ticket 064: Fix forme EV yield history where a past stat row drops one stat. Decision report

Branch `t3/fix-forme-ev-yield-history`. Gate used: the runner's, with the master's overrides (commit with no question, no CI, no merge). Auto mode. Task ticket, so no grilling subagent ran.

## Decisions

1. **When a past row sets an effort.** Options: ignore only `effort: 0` on rows that change the base stat; ignore the effort of any row that changes the base stat; keep a curated list of bad rows. Choice: a row sets an effort only when it repeats the base stat that followed it. In the fixture, every wrong effort sits on a row that records another base stat, and every real effort change (Blissey, Dusclops, Duskull, Misdreavus, Roselia, Slowking, Yanma) repeats it. The zero-only option would leave Alakazam and Mega Alakazam with two 3 EV yields in Gens 3 to 5 and 6. A curated list would miss new bad rows. (Main thread.)
2. **What a row is compared with.** The base stat that followed it, walking from the newest past row back, not today's base stat. An effort change made before a later base stat change would otherwise be lost. No fixture row needs this yet; a unit test covers it. (Main thread.)
3. **Where the rule lives.** In `pastEfforts`, so the overlay builder and the `effortYield` mechanics check read the same yields. (Main thread.)

## Result

Fixture build: 1378 formes, 44 `evYield` value overlays, all on the seven formes above. The Delcatty and Alakazam overlays are gone.

## Limit

A generation that changed a base stat and an effort at once would keep the later effort. No fixture row shows one. No full-data build was run.

## Noticed, not changed

Terapagos-Terastal yields 4 EVs (Defense 2, Special Defense 2) in PokeAPI's current values. It has no past row, so this ticket does not touch it.

## Verification

`bun test --timeout 30000 tests`: 1062 pass, 11 skip, 0 fail. The new tests failed first. tsc clean, fingerprint `--check` current.

## Council

Full three-seat council, round 1: APPROVE. claude 8, gemini 9, gpt 9.

Declined, minor, claude seat only: no test for a generation covered only by a mismatched row, such as Delcatty in Gen 5. Gen 5 reads the same Gen 6 row the fixture test checks, and the "reads no effort from a row that records another base stat" test covers a mismatch-only generation.
