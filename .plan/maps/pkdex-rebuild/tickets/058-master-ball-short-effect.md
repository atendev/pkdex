---
type: task
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796228083
assets: [assets/058-master-ball-short-effect-report.md]
---

# Redact the Master Ball short effect

## Question

Surfaced by [Complete the trimmed source fixture set](./049-full-pipeline-fixture-set.md). The build still ships, in the Master Ball short effect, the sentence that the text redaction list removes from `effect` ([Copyrighted content and notices](./016-copyrighted-content.md)). Apply the redaction to it, check that no other field carries redacted text, and add tests. Do not reopen decisions.

Done: no shipped field holds a redacted sentence, a test fails if one returns, and tests and `tsc` stay green.

## Answer

`item:master-ball:shortEffect` joins `exceptions/text-redactions.json`, so the Master Ball ships with neither `effect` nor `shortEffect`. The @pkmn `shortDesc` repeats the redacted `desc` word for word, and PokeAPI's `short_effect` does not fill the gap.

A search of a full real build found the sentence in that one field only, and nowhere after the fix. Two tests in `tests/gate/pipeline.test.ts` keep it out. One ties the list keys to pinned sentences, and one searches every file of a full fixture build. The golden `master-ball` record also makes a real build fail if `shortEffect` returns. The file search runs on fixtures only.

Excluded: a rule that couples the two fields, and a gate screen over every shipped string. Details are in the [decision report](../assets/058-master-ball-short-effect-report.md).

Timing: wall 4m, active 4m, user 0s, wait 0s, blocked 0s | setup 3m, audit 41s (1 round) | tools 38 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 114k | cost $1.08 sonnet-5-5 + $0.01 haiku-5-5
