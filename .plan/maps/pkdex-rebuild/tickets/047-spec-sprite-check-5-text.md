---
type: task
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796212438
assets: []
---

# Fix stale spec 9.5 check 5 text

## Question

Surfaced by [Implement sprites](./032-sprites.md). spec.md 9.5 says check 5 lists "today four Koraidon and Miraidon form rows". The real gap list is 49 formes and 14 items. Correct the text to describe the check without a stale count, and cite the sprite ticket. Edit nothing else in spec.md.

Done: spec.md 9.5 matches the shipped gap list.

## Answer

Done by the master: spec.md 9.5 check 5 now points to `exceptions/sprite-gaps.json` instead of a stale count.
