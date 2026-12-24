---
type: task
blocked_by: [3, 6, 9, 10]
claimed_by: wfm-deepening-master-1798100375
---

# Type the pipeline step inputs and load each reader once

## Question

`scripts/pipeline/steps.ts` has 137 `as never` casts because step inputs are untyped, and some readers (`loadAlmars`) are loaded in several places. Type the named outputs and make each reader a step, after the source adapter work since both rewrite `steps.ts`. If the adapter decision already covers part of this, do only the rest. The built data must not change.
