# Decision report: build the version group source layer

Final audit: APPROVE in round 4 of 5 on `1bf224b`. claude 9, gemini 9, gpt 9, no open problems. Seats: auto mode, full (all three).

Earlier rounds: round 1 claude 6, gemini 6, gpt 9. Round 2 claude 6, gemini 7. Round 3 claude 6, gemini 8. The per-problem ledger is in [023-audit-ledger.md](./023-audit-ledger.md), the conflict triage in [023-conflict-triage.md](./023-conflict-triage.md).

Checks after round 4 fixes, master merged in: typecheck clean, offline build passes with no history findings, full suite 673 pass, 2 skip, 0 fail. No CI run (the master runs it on the merged batch).

Gates: the commit question is skipped (auto mode, wayfinder-master child). The Jev audit ran in the parent session.

## Decisions made while building (implementer)

| Question | Options | Choice | Verdict |
|---|---|---|---|
| Where does Z-A data come from | npm `pokemon-showdown`; upstream Showdown files | upstream at commit `3d2b7c4d`, fetched into the source cache, listed in the source manifest with file hashes, parsed as data and never executed. Learnsets give presence only | approved |
| Where does the simulator-devices table live, and how is a device found | heuristic; closed table | closed table `tables/simulator-devices.json`; only a row makes a value a device, an unused row fails | approved |
| `basePower` 1 on seven Gen 1 moves | conflict entries; device rows | device rows (`move.power`), ships none | approved |
| `???` empty type chart | drop the row; wire it into compare | wired: Gens 2 to 4 pass it through the device table and ship neutral | approved |
| PokeAPI placeholders: power 0 or 1, accuracy 0, Max and generic Z power | excuse as conflicts; fix the reader | fixed the reader and compare: none, `always`, and Max/Z power not compared | approved |
| Gen 1 special stat rows | row order as read; `special` last | `special` applied last at generation 1 | approved |
| Ability slots to compare | every slot; bounded | abilities from Gen 3, hidden from Gen 5, slot S skipped, later-generation abilities dropped from older species | approved |
| Where priority and egg groups compare | every reference group; scarlet-violet only | scarlet-violet only | approved |
| PokeAPI null PP | conflict; skip | skipped | approved |
| Move category and target | compare here; split off | moved to the ticket Compare move category and target by version group | approved |
| Spec known entries that no longer conflict (Recover and the other PP, Mind Reader, Cryogonal) | write them; leave out | left out: a stale entry fails the build | claude raised it (L3), rebutted, accepted |
| Granularity key | field; kind and field | `kind.field` | gemini raised it (L9), fixed |
| A reference group's mod | not compared; compared with PokeAPI | compared | gemini raised it (L8), fixed |
| `blue-japan` Blizzard and Swift | use `gen1jpn`; Gen 1 base plus gap rows | base value, gap rows; `gen1jpn` stays on `red-green-japan` | approved |

## Decisions made in audit

| Question | Options | Choice | Who | Verdict |
|---|---|---|---|---|
| Reasons that only restate two values (L1, L11) | keep; name the rule and the evidence | 170 reasons rewritten to name the deciding rule and the evidence read | claude, gemini; main thread fixed | dropped by both |
| Gen 5 Milotic hidden ability in a test (L2) | change; keep | kept: unreleased hidden abilities ship in their slot | main thread rebuttal | accepted |
| Champions release date (L4) | cite; leave | `npm view @pkmn/mods time` gives 0.10.15 = 2026-11-05 | main thread rebuttal | accepted |
| Group order in `resolveAt` (L6) | reorder; keep | kept: cached version group order rises with generation | main thread rebuttal | accepted |
| Tapu, Koffing, Weezing hidden abilities resolve to none (L7) | fill now; gap row and ticket | gap row, value unchanged, surfaced ticket | gemini; main thread | accepted |
| Toedscool egg groups (L12) | PokeAPI wins; `@pkmn` wins | `@pkmn`, compared like battle values (ticket 007) | main thread rebuttal | accepted |
| Gen 8 powers rest on Showdown alone (L14) | find more; keep | kept: ticket 004 allows it | main thread rebuttal | accepted |
| Mod and reference double report (L15) | dedupe; keep | kept: the difference is empty at a reference group | main thread rebuttal | accepted |
| Luster Purge before Sword/Shield cited Showdown alone under ticket 004, which names only the Gen 8 power (L16) | keep; cite checks; drop entries | FireRed/LeafGreen cites `pret/pokefirered`, HeartGold/SoulSilver cites `pret/pokeheartgold` and `pret/pokeplatinum` (all 70). Black 2/White 2, ORAS and USUM say the value has a single source, with no claim on ticket 004, and a surfaced ticket | claude; main thread fixed | dropped |
| Punishment power 0 as a simulator device (L17) | table row; conflict entry | stays a conflict entry; the reason now cites Gen 4 `pret` data storing power 1, the no-fixed-number mark | claude; main thread | dropped |
| Winner contradicts a check: Nature Power accuracy in FireRed/LeafGreen, Toedscool and Toedscruel egg groups (L18) | flip the winner; keep and record | kept: tickets 004 and 007 fix the authority, an entry cannot flip a winner, `pret` and PKHeX are checks only. Reasons state the contradiction; surfaced ticket | claude, gemini; main thread | dropped by both |
| Bulbapedia cited in two reasons (L19) | keep; replace | replaced with PKHeX `9b5f0cb6` `personal_sv`: both species hold Grass only | claude; main thread fixed | dropped |

## Declined minor problems

- L13 (gemini): `compare.ts` has no mod or type-chart tests of its own. One seat, minor. `resolve.test.ts` covers mod layering and the real build compares both with no findings.

## Left open

- `@pkmn` 0.10.15 lists Milotic's Gen 5 hidden ability without `unreleasedHidden`, and gives Koffing, Weezing (Gens 5 to 7) and the Tapus (Gen 7) none, against spec 2.1 rule 6.
- Nature Power accuracy in FireRed/LeafGreen: `@pkmn` 95 ships, `pret/pokefirered` stores 0. Toedscool and Toedscruel egg groups: `@pkmn` Field ships, PKHeX and PokeAPI give Grass.
- Luster Purge power 70 in Generations 5 to 7 has no check source.
