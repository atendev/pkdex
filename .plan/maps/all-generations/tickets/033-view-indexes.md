---
type: task
blocked_by: [013-assemble-the-spec, 027-move-history, 028-forme-species-history, 029-ability-item-history, 030-shadow-records, 032-held-item-coverage]
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Build the per group indexes

## Question

Generate `indexes/version-groups/{vg}.json` and `indexes/item-holders.json` with schemas, checks that they match the records, and the per-group index size report. Per-group rows hold missing markers where the record does, with no `unsourced` list. Read [spec.md](../spec.md) section 3.1, 10.2 and 12.3.

## Answer

The build writes one sparse index per version group and `indexes/item-holders.json`, both with schemas. `index:version-group` and `index:item-holders` check them against the records, and the build report lists each group index's size.

- A group row holds only index fields tagged `@history`, only where they differ from the snapshot row. Every group gets a file, `{}` if nothing differs.
- A hidden slot that did not exist is left out of the flat `abilities` list. Any other marker code at `abilities.H` fails the build.
- Live sizes: 747,847 bytes over 32 groups, largest 124,783, item holders 137,951.

Excluded: a byte budget, any other per-group index, and an `unsourced` list.

The live build currently stops on two `presence:22-no-learnset-row` errors that the base commit has too. See the [decision report](../assets/033-view-indexes-report.md).

Timing: wall 28m, active 26m, user 0s, wait 1m, blocked 0s | implement 13m, audit 5m (2 rounds), fix 8m | tools 140 (4 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 163k | cost $3.49 sonnet-5-5 + $0.02 haiku-5-5
