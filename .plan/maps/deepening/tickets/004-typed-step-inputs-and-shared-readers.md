---
type: task
blocked_by: [3, 6, 9, 10]
claimed_by: wfm-deepening-master-1798100375
---

# Type the pipeline step inputs and load each reader once

## Question

`scripts/pipeline/steps.ts` has 137 `as never` casts because step inputs are untyped, and some readers (`loadAlmars`) are loaded in several places. Type the named outputs and make each reader a step, after the source adapter work since both rewrite `steps.ts`. If the adapter decision already covers part of this, do only the rest. The built data must not change.

## Answer

`StepData` (`scripts/pipeline/stepData.ts`) types every seed and step output and `step()` types each `run`, so `steps.ts` has no `as never`. Almars, Serebii and the ZA text dump are each built by one step. Built data unchanged. Report: `../assets/004-typed-step-inputs-and-shared-readers-report.md`.

Timing: wall 22m, active 22m, user 0s, wait 0s, blocked 0s | setup 21m, audit 1m (1 round) | tools 45 (3 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 186k | cost $1.48 sonnet-5-6 + $0.01 haiku-5-5
