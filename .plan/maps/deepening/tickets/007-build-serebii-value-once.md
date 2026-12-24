---
type: task
blocked_by: [6]
claimed_by: wfm-deepening-master-1798100375
---

# Build the Serebii value once from its five cache entries

## Question

Read the five entries and assemble the value with no mutation and no "if missing" guard. Make `effects`, `styles` and `moveEffects` required in `SerebiiData`. Keep every emptiness check, the four page hashes added after the extract, and the sorted `pages`. Set `retrieved` to the newest entry's date.

Done when:

- The five cache keys are unchanged, and an `--offline` build on a copy of the filled cache makes no request.
- `data/` and the source manifest match, byte for byte, before and after.
- A test covers `retrieved` when one part is newer than the extract.
