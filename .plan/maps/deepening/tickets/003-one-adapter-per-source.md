---
type: grilling
blocked_by: []
claimed_by: wfm-deepening-master-1798100375
---

# What does a source adapter own?

## Question

One source is spread over `scripts/pipeline/sources.ts`, `steps.ts`, `build.ts`, the manifest and `fixtureSources.ts`, and Serebii patches later cache entries onto its main extract (`scripts/history/serebiiSource.ts:918-957`). Decide what one adapter per source declares (fetch, fake, record) and add the build tickets. The trust table stays in `sourceTrust.ts` (ADR 0006).
