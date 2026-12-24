---
type: task
blocked_by: [8]
claimed_by: wfm-deepening-master-1798100375
---

# Keep fixture golden runs out of the real golden manifests

## Question

Real and fixture golden runs share `.cache/golden/manifests`, so a fixture run after a real one should fail the shrink check. This was read from the code and not reproduced. Reproduce it first. If it happens, give the fixture run its own manifest folder, and add a test.
