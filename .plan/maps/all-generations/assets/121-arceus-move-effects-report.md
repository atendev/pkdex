# Ticket 121: Legends: Arceus move effects from Serebii and Bulbapedia

Branch `t3/arceus-move-effects-legends-2`, built on the wip commits of the first thread. Auto mode, child of the master. Not a grilling ticket: no grilling subagent.

## Decisions

| # | Question | Options | Choice | Made by | Audit |
|---|---|---|---|---|---|
| 1 | What can the sentences give? | Numbers by guess; presence only | Statuses named (burn, paralysis, poison, frostbite, drowsy) as `ailments` rows `{status, target:'target'}` with no chance. Stat changes, drain, recoil, heal, multihit known only as present, so the field stays `no-source`. | main thread (thread 1) | council round 1-3 |
| 2 | A damaging move whose sentences name no effect | no-source; none | Gets none (`none-in-this-game`). A status-category move that names nothing stays `no-source`. | main thread | council |
| 3 | A move only one source lists, or two sources differ | ship one; ship nothing | Ships nothing. A value needs both Serebii and Bulbapedia and the same reading. Round 1 found the first draft shipped single-source readings. | council seats (both), main thread fixed | fixed round 1 |
| 4 | Serebii row differs from the shipped type or category (Spikes, Stealth Rock, Double Hit) | read anyway; same gate as power and accuracy | Same gate: the move stays `no-source`. Found by Gemini round 1. | council seat, main thread fixed | fixed |
| 5 | Serebii accuracy 101 | read as 101; never-miss | Never-miss (`always`, already mapped at serebii.ts:189). Seven never-misses sentences are all 101, Bulbapedia shows none. | main thread (thread 1 live check) | rebutted |
| 6 | Conflicts between the sites | write to history-conflicts.json now; list only | Listed by `arceusReadings().conflicts`, move stays no-source. Build check and conflict file are a surfaced ticket. Live result: 0 conflicts. | main thread | rebutted by two seats' round 2 |
| 7 | Effect rows in the manifest | skip; hash | Hashed as `pages['arceus/effects']` in the Serebii manifest. | council seat | fixed |
| 8 | Bulbapedia tests that assumed an empty page list | change tests; keep list empty | Tests pass `pages: {}` and the page list test expects `legends-arceus-moves`. | main thread | - |
| 9 | Licence text | full CC BY-NC-SA 2.5 deed; notice | Notice with licence name, URL, what is taken and why; the full deed text is not copied in (no network to creativecommons.org under the source rules). Flag for the master. | main thread | - |

## Evidence

Live read (scratch, 2026-12-14, not in the repo): both sites agree on all 177 moves, 0 conflicts, 2 unread (Mystical Power, Spring-tide Storm). Against Generation 8 and 9 values of moves that exist there: drain 172 of 177 agree, recoil 173, heal 171, multihit 175, statChanges 158; the differences are real Arceus changes (Double Hit is a buff, Quick Attack raises Speed, frostbite replaces freeze). Ailments and `ohko` were not compared. No higher-tier source holds Arceus effects, so this is stated in ADR 0005's update.

Full suite after round 2 fixes: 1506 pass, 0 fail. `tsc --noEmit` clean. `docs:check` snippet typecheck needs `dist/` (not built in this checkout); its link check passes.

## Minor problems declined

- One-sentence descriptions read from the flavour alone (Claude seat, minor): a status stated outside the "leave the target" phrasing in a one-sentence move would read as none. Both sites carry the same text, so agreement does not catch it. Declined: live check showed ailment readings consistent, rule documented.
- `MULTI` tested on the flavour sentence only, and an unrecognised flavour sentence is not unread (Gemini, minor). By design: multi-hit is stated in the flavour sentence, 175 of 177 agree with Gen 8/9.
- Effect-pages hash set only on the fetch branch (Claude seat, minor): the cached extract never holds effects, so every load sets it; the injected test path has none by design.
- Magnitude percentages come from a scratch check not in the repo (Claude seat, minor): stated as such in the ADR.

## Surfaced

- Source Arceus effect magnitudes and secondary chances from PKHeX's move table.
- A build check that fails on a Serebii and Bulbapedia reading conflict and writes it to `exceptions/history-conflicts.json`.

## Audit

Council round 3 approved: claude 8, gemini 9 (gpt skipped: Copilot credits 18). Round 1: claude 6 and gemini 5 (disapprove). Round 2: claude 8 (approve), gemini 7 (disapprove: newattacks-only moves; rebutted, 177 attack rows are the roster). Round 3: gemini 9. Five minor problems declined or rebutted, listed above.
