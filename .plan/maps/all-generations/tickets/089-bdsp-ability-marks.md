---
type: task
blocked_by: [086-champions-ability-marks]
claimed_by: wfm-all-generations-master-1796798514
assets: [../assets/086-champions-ability-marks-report.md]
---

# Read the BDSP mod's ability marks in presence

## Question

Presence does not read the `gen8bdsp` mod's nine `Past` ability marks, so abilities such as As One read `present` in Brilliant Diamond and Shining Pearl. Read them. Found by [Read the Champions mod's ability marks in presence](./086-champions-ability-marks.md).

## Answer

BDSP ability presence now reads the `gen8bdsp` mod's marks, as Champions does. `brilliant-diamond-shining-pearl` joins `DEX_MOD_ABILITIES`, and its coverage cell names `@pkmn/sim` as the source. As One (both formes), Chilling Neigh, Curious Medicine, Dragon's Maw, Grim Neigh, Quick Draw, Transistor and Unseen Fist read absent there. The other 258 Generation 8 abilities read present, and a full offline build confirms it.

The nine abilities' carriers (Calyrex, Urshifu, Regieleki, Slowbro-Galar and others) still read present as BDSP formes, because BDSP formes presence reads the mod's FormatsData marks only and the mod marks three. The mod's learnsets omit them. That is a new ticket, not part of this one.

Excluded: reading BDSP formes from the learnsets here, and a gap row (the learnsets supply the answer). See the [decision report](../assets/089-bdsp-ability-marks-report.md).

Timing: wall 8m, active 7m, user 0s, wait 45s, blocked 0s | implement 3m, audit 4m (1 round) | tools 62 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 127k | cost $1.69 sonnet-5-5 + $0.00 haiku-5-5
