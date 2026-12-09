---
type: task
blocked_by: [085-champions-battle-formes]
claimed_by: wfm-all-generations-master-1796787581
assets: [../assets/085-champions-battle-formes.md, ../assets/085-champions-battle-formes-report.md]
---

# Make a Champions battle forme read absent when the formes it battles from are absent

## Question

Ten battle formes with no Champions mod row inherit Generation 9's `present`, although the formes they battle from are `absent`, and their six species read `present` too. Build the rule in "Fix, for a task" of [the findings](../assets/085-champions-battle-formes.md): it follows `battleOnly`, including list values, and only demotes. Found by [Check the Champions battle formes that read present while their base forme is absent](./085-champions-battle-formes.md).

## Answer

Built. In `champions`, a forme with no FormatsData row of its own that would read `present` or `unobtainable` reads `absent` when every forme its `battleOnly` names reads `absent` (`demoteBattleOnly` and `championsForme` in `scripts/presence/sources.ts`; spec section 6). The ten formes now read `absent`, so Cramorant, Eiscue, Meloetta, Minior, Ogerpon and Terapagos do too. A full offline build changed no other roster cell.

The rule reads source verdicts, so a presence entry for a parent does not move its battle formes. Excluded: other groups, which ticket 085 found no case in. The ability gap row goes from 81 to 90, since the ten were the only present carriers of nine abilities. Details: [report](../assets/087-champions-battle-forme-absence-report.md).

Timing: wall 9m, active 9m, user 0s, wait 16s, blocked 0s | implement 4m, audit 4m (1 round) | tools 72 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 145k | cost $1.58 sonnet-5-5 + $0.01 haiku-5-5
