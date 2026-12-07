---
type: task
blocked_by: [013-assemble-the-spec, 027-move-history, 028-forme-species-history, 029-ability-item-history, 030-shadow-records, 032-held-item-coverage]
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Build the per group indexes

## Question

Generate `indexes/version-groups/{vg}.json` and `indexes/item-holders.json` with schemas, checks that they match the records, and the per-group index size report. Per-group rows hold missing markers where the record does, with no `unsourced` list. Read [spec.md](../spec.md) section 3.1, 10.2 and 12.3.
