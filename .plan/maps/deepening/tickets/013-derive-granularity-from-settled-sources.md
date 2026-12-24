---
type: task
blocked_by: [12]
claimed_by: wfm-deepening-master-1798100375
---

# Derive granularity from the settled sources

## Question

Found by a one-off quality review of tickets 009 and 010 at `e3ce272`. The claims and line numbers (in `scripts/history/`) come from reading the code only, so check them first. The built data and findings must not change unless a fix to a wrong source name in a finding changes it, and say so if it does.

`compare.ts:256,412,431`, `settleMoves.ts:226` and the writer's `onOwnValue` each record granularity by hand. Derive it from the settled values' `source` in one pass, and check the output matches.
