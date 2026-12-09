# Decision report: Decide ability presence where the forme roster is narrower than the ability table

Ticket 091, grilling, auto mode. Two threads: the first ran one grilling round with a sonnet subagent (every recommendation accepted) and council round 1, then handed off at 142k context. This thread fixed the round 1 problems and ran council rounds 2 and 3.

## Decisions

| # | Question | Options | Choice | Made by |
| --- | --- | --- | --- | --- |
| 1 | What does ability presence read first? | the generation table; the group's `abilities` mechanic | the mechanic, with the order stated per value: `not-in-sources` gets no roster key, so no exception or verdict applies (`rosters.ts` line 98); `absent` lets cited exceptions set a cell first, then the rest read absent, and check 43 rejects a `present` one; `present` reads exceptions, then the 088 rule | grilling subagent; order per mechanic by main thread after gemini round 1 |
| 2 | Let's Go | keep 233 present; `absent` via the mechanic | every ability `absent`: the `gen7letsgo` mod sets every species' ability to "No Ability" (`mechanics:lets-go-no-ability`, `tables/mechanics.json` line 224). Spec check 43 requires it. Coverage stays `sourced`, source changes to `@pkmn/mods`. No gap row | grilling subagent |
| 3 | Legends: Arceus, Z-A, Mega Dimension | stay `sourced`; `partial` carrier scope; `not-in-sources` | `not-in-sources`: their mechanic is `not-in-sources` (gaps.md row 23) and no forme carries an ability here. Legends: Arceus reads 267 `unknown` and 51 `future`; Z-A and Mega Dimension read all 318 `unknown`, including the eight Champions-only abilities that `createVerdict` reads absent today from the generation's `Future` mark. One new gap row | grilling subagent; counts by main thread after gemini round 1 |
| 4 | BDSP | stay `sourced`; `partial` with the Champions carrier scope | `partial`: carriers read through the `gen8bdsp` mod dex plus mod-marked abilities. The nine `Past` marks stay absent; 14 uncarried, unmarked abilities read `unknown` today. PKHeX `MaxAbilityID_8b` (267) does not match BDSP's 258 present abilities. One new gap row | grilling subagent |
| 5 | Do side-game `Legal.cs` constants that alias a mainline constant count as the game's table? | yes; no | no: `MaxAbilityID_7b`, `_8a`, `_8b` (lines 76, 109, 115 at `cd20cbed`) record the save format's range | grilling subagent |
| 6 | How does the build land? | one task; two tasks | two: "Read ability presence through the abilities mechanic" (no blocker) and "Scope BDSP abilities by their carriers" (blocked by 092, so its counts include the Galar and Crown formes going absent) | grilling subagent |
| 7 | Which groups get an own-source `hasOwnPresenceSource` for abilities? | every `absent` mechanic; `absent` with source `@pkmn/mods` | `@pkmn/mods` only: generations 1 and 2 read `absent` from `@pkmn/dex` (`tables/mechanics.json` lines 4 to 59), a generation-wide statement. `not-in-sources` groups stay false | main thread, after gemini round 2 minor |
| 8 | Mega Dimension | its own decision; follow Z-A | follow Z-A: it has its own `not-in-sources` mechanics row and copies the Z-A roster (`DLC_BASE`, `scripts/presence/build.ts` line 21) | main thread, after claude round 1 minor |

Excluded: keeping these groups `sourced`; citing the aliasing `Legal.cs` constants; a carrier scope built from `@pkmn` generation species abilities; `absent` for uncarried BDSP or Champions abilities; reopening sword-shield or scarlet-violet; folding the new gap rows into rows 23 and 82; changing the mechanics rows.

Evidence checked: `createVerdict` probes on this branch for the counts (233 Let's Go present today; 14 BDSP uncarried; `absent` for `auraguard`, `megasol`, `spicyspray` in `legends-za` and `mega-dimension`); `abilityCandidates()` gives 318 abilities, all generation 9 or earlier, eight with `Future`; `src/viewEntities.ts` line 34 reads `future` only past the group's generation.

## Audit

Council, three seats (full mode).

| Round | claude | gemini | gpt |
| --- | --- | --- | --- |
| 1 | DISAPPROVE 6 | APPROVE 8 | APPROVE 9 |
| 2 | APPROVE 8 | APPROVE 8 | APPROVE 9 |
| 3 | APPROVE 8 | APPROVE 10 | APPROVE 9 |

Verdict: APPROVE in round 3 of 5. Round 3 was a confirming round for all three seats, because the decision 7 fix came after their round 2 approvals.

Problems and outcomes:

- claude r1, blocking: Let's Go mechanic row unconfirmed. Rebutted with `tables/mechanics.json` line 224; the seat dropped it in round 2.
- claude r1, minor: spec 4.2 marker against `unknown`; Mega Dimension roster cite; count method; PKHeX line cites. Fixed in the Answer's first paragraph and the BDSP bullet.
- claude r1, minor: surfaced tasks are not files yet. Rebutted: the master creates them; dropped in round 2.
- gemini r1, minor: 310 should be 318 for Z-A; mechanic-vs-exception order; name the Let's Go source and `hasOwnPresenceSource` changes. All fixed.
- claude r2, minor: "returns true" read as current behaviour. Fixed ("The task changes ... to return true").
- gemini r2, minor: an `absent`-mechanic rule would also match generations 1 and 2. Fixed (decision 7).
- claude r3, minor: the `@pkmn/dex` absent lines 4 to 59 were not shown to be generations 1 and 2. Rebutted with evidence and no text change: their keys are `red-green-japan`, `blue-japan`, `red-blue`, `yellow`, `gold-silver` and `crystal` (`tables/mechanics.json` lines 3 to 58). The seat itself noted the conclusion holds either way.

Declined minor problems: none.
