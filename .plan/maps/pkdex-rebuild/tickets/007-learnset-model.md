---
type: grilling
blocked_by: [002-pokeapi-coverage, 004-domain-model, 005-full-learnset-fetch]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T13:46:02Z
assets: []
---

# Learnset model

## Question

How are learnsets modeled and merged?
- Which source wins when Showdown and PokeAPI disagree?
- What is the learn-method enum (egg, tutor, machine vs tm/tr/hm, event, reminder, ...)?
- Are records scoped per game, per version group or per gen?
- How do forme learnsets inherit from or override the base species?

`getLearnset('raichu-alola')` currently returns Raichu's moves.

Evidence: [01-ingestion-core.md](../assets/review/01-ingestion-core.md), [04-packaging-api.md](../assets/review/04-packaging-api.md).
