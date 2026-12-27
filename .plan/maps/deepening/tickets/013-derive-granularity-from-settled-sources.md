---
type: task
blocked_by: [12]
claimed_by: wfm-deepening-master-1798100375
---

# Derive granularity from the settled sources

## Question

Found by a one-off quality review of tickets 009 and 010 at `e3ce272`. The claims and line numbers (in `scripts/history/`) come from reading the code only, so check them first. The built data and findings must not change unless a fix to a wrong source name in a finding changes it, and say so if it does.

`compare.ts:256,412,431`, `settleMoves.ts:226` and the writer's `onOwnValue` each record granularity by hand. Derive it from the settled values' `source` in one pass, and check the output matches.

## Answer

`ownGranularity` in `scripts/history/granularity.ts` derives granularity in one pass over the settled values, from each value's `source`. `Settled.own` covers the cases the source name cannot: a PokeAPI group difference, a borrowed PKHeX table and the Z-A empty hidden-ability flag. The Z-A and Arceus writer fields now settle in `settleMoves`, so `onOwnValue` is gone. Built data and findings are unchanged. Excluded: a new source name, which would change finding messages.

Timing: wall 28m, active 28m, user 0s, wait 0s, blocked 0s | implement 26m, audit 1m (2 rounds) | tools 38 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 177k | cost $1.38 sonnet-5-6 + $0.01 haiku-5-5
