# Fill the five Shadow move effects from Bulbapedia (ticket 125)

Branch `t3/shadow-move-effects-r2`, picked up from `2b914b0` (handoff of `t3/shadow-move-effects`), 2026-12-14. Tag `wfm-all-generations-125-1797223251`.

## Decisions

| Question | Options | Choice | Made by |
| --- | --- | --- | --- |
| How to read the five | a rule per move, or one sentence rule set the other Shadow moves also satisfy | One rule set (`readSentence`): phrases the 14 Shadow moves with a read effect number use. `checkBulbapediaShadow` holds the reading to the XD table for all 14 and fails the build on any difference | ticket, implementer |
| Page and cache | live read each build, or pinned extract | Page `Shadow move`, revision 4371142, extract only (no prose, no wikitext), fixture `tests/fixtures/pipeline/bulbapedia.json.gz` | ticket, implementer |
| Shadow Mist | Bulbapedia or XD effects file | XD's effect 214 text ("harshly lowers foes evasion") gives evasion -2; Bulbapedia's sentence agrees, so this is the one cross-checked fill | implementer |
| Fields filled for End, Sky, Shed, Half | fill `critRatio` 1 or keep the marker | Keep `critRatio` `no-source`. No sentence gives a ratio, and defaulting to 1 was the round 1 blocking problem. Also no stat change, ailment, drain, heal, multi-hit or one-hit KO is set | council (claude, round 1), implementer |
| Shadow End's recoil | fill or keep | Keep `no-source`: the sentence names a recoil and no fraction | implementer |
| Power and accuracy check | the 14 read rows only, or all 18 | All 18: the page's power and accuracy columns must equal the XD table, blank or non-numeric cells throw | council (gemini, round 1), implementer |
| Fields with no schema home | add fields or leave out | Not shipped: Shadow Half's half-HP cut, Shadow Sky's 5-turn weather, Shadow Shed's screen removal. Surfaced as a task | implementer |

## What has no higher-tier check

Bulbapedia is `community-compiled`. For Shadow End, Shadow Sky, Shadow Shed and Shadow Half no higher tier checks the fill:

- The XD tables give these moves effect numbers (48, 215 to 217) that no ordinary move shares, and the build does not read them. XD's effects file text hints that effect 48 is a 25% recoil, but it is unread, so Shadow End's recoil fraction is not checked or filled.
- The values filled are absences (no stat change, ailment, drain, heal, multi-hit, one-hit KO), plus number, PP, flags, power, accuracy and priority from the XD table itself.
- Shadow Mist is cross-checked: XD's effects file and Bulbapedia both give evasion -2.
- The rules that read the sentence are checked against the XD table on 14 other moves, which is the only evidence they read the four correctly. `docs/limitations.md` says all of this.

## Audit

- Round 1: claude 6 DISAPPROVE, gemini 7 DISAPPROVE. Fixed: `critRatio` 1 unsupported (claude, blocking), check covered only 14 rows, blank cells coerced to 0, stale comments (gemini). Rebutted: no pipeline Finding for the missing higher-tier check (ADR 0005 puts that in this report, and `docs/limitations.md` has it). Gpt seat skipped (Copilot credits 18).
- Round 2: claude 8 APPROVE, gemini 9 APPROVE, no blocking problems. Gpt seat skipped.
- Minor problems declined: 2, both from claude and both about this report: the report was not yet written (this file), and the four unnumbered moves skip the recoil/HP cut/duration comparison (intended, stated above).

## Checks

`bun test tests`: 1514 pass, 12 skip, 0 fail. `bun run typecheck` clean. No CI run started and nothing merged.

## Left for the master

- `manifests/build-manifest.json` source manifest hash needs a CI refresh.
- The `BULBAPEDIA_PAGES` entry may conflict with ticket 121's.
- Surfaced tickets: add schema fields for the HP cut, weather and screen removal; settle Shadow End's recoil fraction from XD's effect 48 text.
