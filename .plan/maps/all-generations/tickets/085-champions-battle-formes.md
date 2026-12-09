---
type: research
blocked_by: []
claimed_by: wfm-all-generations-master-1796786119
assets: [../assets/080-champions-dex-absent-species-report.md, ../assets/085-champions-battle-formes.md, ../assets/085-champions-battle-formes-report.md]
---

# Check the Champions battle formes that read present while their base forme is absent

## Question

Some Champions battle formes read `present` in the presence roster while their base forme reads `absent`. Which are they, and is the battle forme or the base forme wrong? Found by [Check the Champions dex species the Champions roster has as absent](./080-champions-dex-absent-species.md).

## Resolution

Twelve formes read `present` while their base forme is `absent`. Ten are wrong: `meloetta-pirouette`, `minior-meteor`, `cramorant-gulping`, `cramorant-gorging`, `eiscue-noice`, the four Ogerpon Tera formes and `terapagos-terastal`. The base formes are right. The mod has no row for these battle formes, so they inherit Gen 9's `present`, and their six species read `present` too. `floette-eternal` and `floette-mega` are right, as is the absent plain `floette`. Findings and the proposed rule: [assets/085-champions-battle-formes.md](../assets/085-champions-battle-formes.md). Nothing in the code changed.

Timing: wall 9m, active 7m, user 0s, wait 2m, blocked 0s | research 3m, audit 3m (2 rounds), fix 1m | tools 87 (29 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 143k | cost $1.60 sonnet-5-5 + $0.04 haiku-5-5
