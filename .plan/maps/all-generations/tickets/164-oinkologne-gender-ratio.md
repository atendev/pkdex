---
type: grilling
blocked_by: []
claimed_by:
assets: [../assets/129-bulbapedia-list-cross-check-report.md, ../assets/164-oinkologne-gender-ratio-report.md]
---

# Decide the Oinkologne gender ratio

## Question

[Check shipped values against Bulbapedia's list pages](./129-bulbapedia-list-cross-check.md) found the only gender ratio disagreement. Decide which value ships.

## Answer

Oinkologne ships `{ female: 4 }`, one to one. PokeAPI's 0 is the male forme's share, and it forbids the female forme that ships beside it. Lechonk, its pre-evolution, is 4 in PokeAPI, and evolution keeps the gender. The three other species with a male and a female forme also ship 4, and Bulbapedia gives 4.

Built here: when a species has a male and a female forme and PokeAPI's ratio is 0 or 8, the build takes the pre-evolution's ratio. Only Oinkologne meets this. Its entry in `exceptions/forme-fixed-gender.json` is removed, so the check fails if the contradiction returns.

Excluded: keeping 0, a `no-source` marker, a hard-coded value, and a ratio on each forme (`fixedGender` says it). The error is not filed with PokeAPI. ([report](../assets/164-oinkologne-gender-ratio-report.md))

Timing: wall 12m, active 12m, user 0s, wait 0s, blocked 0s | grill 1m, implement 5m, audit 4m (1 round) | tools 43 (1 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 158k | cost $1.88 opus-5-6 + $0.05 sonnet-5-5 + $0.01 haiku-5-5
