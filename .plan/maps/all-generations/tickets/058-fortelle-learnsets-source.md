---
type: research
blocked_by: []
claimed_by: wfm-all-generations-master-1796607065
assets: [../assets/058-fortelle-learnsets.md, ../assets/058-fortelle-learnsets-report.md]
---

# Check Fortelle/pokemon-learnsets as a learnset source

## Question

The user found [Fortelle/pokemon-learnsets](https://github.com/Fortelle/pokemon-learnsets) and thinks it can be a learnset source. Answer:

- Which games and version groups does it cover, side games included, and which learn methods?
- What is the data format, and how do its species, forme and move keys map to pkdex IDs?
- What license does it carry, where does its data come from, and can pkdex redistribute it?
- How often is it updated?
- What would it add over the PokeAPI learnsets pkdex already ships, checked on a few games, Z-A and Mega Dimension included?

End with a recommendation: use it as a source, use it as a check only, or leave it. Change no code and no earlier decision. If the recommendation is to use it, surface the grilling ticket that would change [Decide source authority for historical values](./004-source-authority-and-conflicts.md).

## Answer

Use it as a check only, by hand. Nothing from it enters the build, and no decision changes. Details: [findings](../assets/058-fortelle-learnsets.md).

### Facts

- Covers the main games through Scarlet/Violet plus XD, Let's Go, BDSP, Legends: Arceus and Z-A (2.0.0). Colosseum is raw only. No Champions. No events.
- Keys are National Dex number, the game's form index and the in-game move number (PokeAPI's move ID). Formes need a mapping table.
- No license. Sources are game ROMs. Last push 2026-01-27, updated per game release or patch.
- It agrees with PokeAPI on nearly every shared row. PokeAPI `legends-za` already holds the 2.0.0 data.
- It adds Z-A alpha moves and Pokéwalker moves.

### Decision

Check only. No source authority ticket. One other ticket is surfaced: whether `mega-dimension` should serve the `legends-za` learnsets.

### Reason

With no license pkdex cannot redistribute it, and it adds little over PokeAPI.

### Excluded

- Using it as a source, or as an automated build check.
- Leaving it entirely: it helps settle a doubtful PokeAPI row.

## Handoff

Branch `t3/check-fortelle-learnsets-source`, work at `e6ced82`.

Done: research, findings, decision report, scripts, gap rows, `## Answer`. Council rounds used: 2.

- claude r2: APPROVE 8 (5 minors, all declined: XD/Colosseum egg tables unexplained, uncited GitHub terms claim, counts without logged output, `deoxys` mapping read from code only).
- gpt r2: APPROVE 9, none.
- gemini r1: APPROVE 8, on the diff before the round 1 fixes, so it is stale.

Left, in order:

1. Optionally fix gemini's minors in the findings: `special` was not compared with PokeAPI `form-change`, `zygarde-cube`, `light-ball-egg`; mastery levels were checked for Z-A base formes only, not Legends: Arceus; the "no unknown move number" claim covers only compared methods and mapped formes; say that species map by National Dex number to the pkdex species with that `num`.
2. Round 3: gemini re-checks the changed hunks (`git diff fd93b9b -- .plan`). It took about 40 minutes in round 1.
3. Add minors declined to the report. Push, open a PR against `wayfinder/all-generations-master`, link it, run the Timing close, delete this section, commit `[skip ci]`, return DONE.

Decisions line: [Check Fortelle/pokemon-learnsets as a learnset source](./tickets/058-fortelle-learnsets-source.md): check only, by hand; it has no license and agrees with PokeAPI on nearly every shared row. PokeAPI `legends-za` already holds the 2.0.0 data.

Surfaced: Decide whether Mega Dimension serves the Z-A learnsets | grilling | none.

Read first: the findings and report in `../assets/058-*`.
