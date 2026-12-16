# Decision report: Settle Shadow End's recoil fraction from XD's effect 48 text

Ticket: [137](../tickets/137-shadow-end-recoil-fraction.md). Type: grilling, run in auto mode. Evidence: [research](./137-shadow-end-recoil-fraction-research.md).

## Decisions

| Question | Options | Choice | Made by |
| --- | --- | --- | --- |
| Q1. What is Shadow End's self damage in XD? | 1/4 of damage dealt (effect 48); half of current HP, not blocked by Rock Head; unknown | Half of current HP. Bulbapedia's page and PokeAPI's effect text agree on the base. That base, and Bulbapedia's Rock Head behaviour, are ones the effect 48 routine does not produce, so something else applies to this move; what it is stays inferred, since no approved source holds XD's battle code | main thread, grilling subagent |
| Q2. Which source has the authority? | XD-Code wins through effect 48; effect 48 is the routine, not the value, so PokeAPI states the fact and the build reads Bulbapedia with a PokeAPI check; no authority, gap row | Second option. The check pins a parse of PokeAPI's text, compares a (fraction, base) pair, and fails the build naming both values | main thread, grilling subagent (pinning, pair, message) |
| Q3. Which field holds it? | `recoil: [1, 2]`; no `recoil` plus an HP-cut entry; keep the marker only | No `recoil` (as for Steel Beam and Mind Blown, which `@pkmn` gives `mindBlownRecoil: true` and no `recoil`), with an HP-cut entry. The marker stays until the change that adds the entry | main thread, grilling subagent (marker timing) |
| N1. Shape of the HP loss | One shared list of `{ target, fraction, of }` entries in ticket 136; a separate `selfDamage` field | Shared list. "Current" means HP when the effect applies, after the move's damage | main thread, grilling subagent (list, definition of current) |
| N2. Strength of the PokeAPI check | fail; warn | Fail | grilling subagent |
| N3. Colosseum Shadow Rush (1/16 of max HP, ±1 at random, per Bulbapedia rev 4629696) | its own task; ignore | Its own task, blocked by 136. The entry is per version group: XD's Rush has none. The random ±1 is not modeled | main thread, grilling subagent |
| N4. Code in this ticket | none; fix the false xdCode.ts comment | Fix the comment only. The `unnumberedRecoil` cleanup goes with the End fill | main thread, grilling subagent |

## Evidence summary

- XD-Code: Shadow End's row has effect 48, which Take Down, Submission and Struggle share. The build's own `pkmnMoveEffects(…, 3, 'xd')` gives all three `recoil: [1, 4]`. The effects file's text for 48 is the tool author's label, not game text.
- Bulbapedia, read through the build's API path (revision 4375563): half of current HP, Rock Head does not prevent it, the only Shadow move with recoil in XD, and XD only.
- No `game-data` source states the value: pret's pinned repos are the five Game Boy and Game Boy Advance main games, and PKHeX is read only for personal tables and the Legends: Arceus PP table.
- PokeAPI move 10007: `meta` is null and the effect text gives 1/2 of current HP. pkdex already ships that text as Shadow End's `effect`.
- The research subagent's Bulbapedia and Veekun bullets came from search summaries after a 403 and an expired certificate. They are marked uncited, and the direct reads supersede them.
- Ticket 125's report says no ordinary move shares effect 48. That is wrong: three do. Its conclusion still holds, because the build does not read 48.

## Surfaced

- Fill Shadow End's self HP cut from its Bulbapedia page | task | blocked by: Add schema fields for Shadow Half's HP cut, Shadow Sky's weather and Shadow Shed's screen removal. Read the Shadow End page, add the PokeAPI check, drop the `recoil` marker and the `unnumberedRecoil` special case. The xdCode.ts comment is already fixed.
- Fill Colosseum Shadow Rush's self HP cut from its Bulbapedia page | task | blocked by: the same ticket 136. Check PokeAPI for a higher tier first. Check how Rush's Colosseum `recoil` marker is handled.
- A note for the master on ticket 136: its HP-cut field must be a per-version-group history field holding a list of `{ target: 'user' | 'all', fraction, of: 'current' | 'max' }`.

## Audit

Council in auto mode, two seats (gpt skipped: Copilot credits 18 <= 20). APPROVE at round 3 of 5: claude 8, gemini 10.

- Round 1: claude DISAPPROVE 7, three minor problems, all fixed (no `game-data` source named as checked; the effect-48 mechanism stated as fact, now an inference; the Steel Beam and Mind Blown claim given its `@pkmn` evidence). Gemini was cancelled by mistake and did not reply (one seat failure).
- Round 2: claude APPROVE 8, one minor (declined, below). Gemini's retry: APPROVE 8, four minor problems, all fixed in `2dc70a3`: Rock Head was credited to PokeAPI, which does not mention it; "Rock Head blocks every effect-48 move" was unchecked for Struggle, now said of Take Down only; the PokeAPI quote is now verbatim; the research asset said `checkXdCode` would accept effect 48, when its `none` test would reject it.
- Round 3 (confirming, both seats): claude APPROVE 8, two minor (declined, below). Gemini APPROVE 10, none.

Declined minor problems (claude seat only):

- The Steel Beam and Mind Blown analogy does not support `of: 'current'`. It is cited only to keep HP-based self damage out of `recoil`. The `current` base comes from PokeAPI and Bulbapedia.
- "Rock Head blocks Take Down's recoil" has no source in the diff. It is not load-bearing: the base (current HP against damage dealt) already separates Shadow End from effect 48, and the ticket that fills the value reads Rock Head from nowhere.
- PokeAPI is the authority but the build reads Bulbapedia. Q2 records why: PokeAPI states the fact in prose and pins it through the failing pair check, while Bulbapedia is the page the ADR 0005 reading rules parse.
