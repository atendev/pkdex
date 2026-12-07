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

Timing: wall 9m, active 7m, user 0s, wait 2m, blocked 0s | research 3m, audit 5m (3 rounds) | tools 69 (8 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 155k | cost $2.03 sonnet-5-5 + $0.02 haiku-5-5
