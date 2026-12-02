---
type: task
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796228083
assets: []
---

# Redact the Master Ball short effect

## Question

Surfaced by [Complete the trimmed source fixture set](./049-full-pipeline-fixture-set.md). The build still ships, in the Master Ball short effect, the sentence that the text redaction list removes from `effect` ([Copyrighted content and notices](./016-copyrighted-content.md)). Apply the redaction to it, check that no other field carries redacted text, and add tests. Do not reopen decisions.

Done: no shipped field holds a redacted sentence, a test fails if one returns, and tests and `tsc` stay green.
