---
type: task
blocked_by: []
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2027-01-01T10:34:00Z
---

# Fix the five golden records a real build fails on

## Question

A full real-data build fails five golden records. It did so before batch 4 too (commit `fe329949`); see [ticket 005's report](../assets/005-contests-berries-report.md). Find why each differs and fix the data or the record.

Ticket 021 found a sixth, `team-aqua-hideout-area`. It also saw a live build stop on two page text checks and 10 unnumbered trainer battles; ticket 023 reports the build passes on its branch. Confirm that on the merged code.

## Done when

- [ ] A full real-data build passes every golden record.
