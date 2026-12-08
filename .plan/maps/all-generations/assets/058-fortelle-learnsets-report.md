# Decision report: Check Fortelle/pokemon-learnsets as a learnset source

Findings: [058-fortelle-learnsets.md](./058-fortelle-learnsets.md).

| Question | Options | Choice | Who |
|---|---|---|---|
| What should pkdex do with the repo? | use as source, check only, leave it | Check only, by hand, nothing in the build. It has no license and adds little. "Leave it" was close; it stays useful for settling a doubtful PokeAPI row. | main thread |
| Surface a ticket to change source authority? | yes, no | No. The ticket asks for one only if the answer is to use it. | main thread |
| Run haiku research subagents? | haiku subagents, research in the main thread | Main thread. The brief made this thread the research sub-agent, with the subagent limits. | main thread |
| Record the data only Fortelle has? | gap rows, findings only | Two rows in gaps.md (alpha moves, Pokéwalker moves), under the map's gap rule. | main thread |
| Surface the Z-A finding? | ticket, note only | Surface one grilling ticket: PokeAPI `legends-za` already holds Mega Dimension (2.0.0) data, which may change what `mega-dimension` serves. No earlier decision changed here. | main thread |

## Audit

Council APPROVE in round 3: claude 8, gemini 8, gpt 9. This ran the runner's council gate; the commit gate was skipped because the master's brief set commit, push and PR.

Minor problems declined:

- XD and Colosseum egg tables are not explained (claude, round 2).
- The claim about GitHub's terms has no citation (claude, round 2).
- Some counts have no logged script output (claude, round 2).
- The `deoxys` mapping was read from code, not run (claude, round 2). The findings say so.
- The mastery-level check looked unsupported by `compare.py` (claude, round 3). It is in `checks.py`, with the base-forme filter.
- `special` tables are listed under what PokeAPI lacks although they were not compared with `form-change`, `zygarde-cube` or `light-ball-egg` (gemini, round 3). The Not checked section states the limit.
