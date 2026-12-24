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

## Answer

Built. `fetchSerebiiSource` reads the five entries in order and assembles the value in one step, with `retrieved` set to the newest entry's date. `effects`, `styles` and `moveEffects` are required, and the extract has its own `SerebiiExtract` type. The five cache keys are unchanged, and `data/` and the source manifest match before and after, byte for byte. See the [decision report](../assets/007-build-serebii-value-once-report.md).

Timing: wall 27m, active 27m, user 0s, wait 0s, blocked 0s | implement 21m, audit 5m (1 round) | tools 36 (1 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 133k | cost $0.97 sonnet-5-6 + $0.01 haiku-5-5
