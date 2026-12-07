---
type: task
blocked_by: [013-assemble-the-spec, 020-view-missing-fields, 026-history-core, 039-mark-todays-holes]
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Build the manual fill file

## Question

Add the empty `tables/manual-fill.json`, its schema and loader, and apply its entries in the build: a filled value replaces the marker its key names, at the top level or in one version group, before canonical comparison. Fail on a value that does not match the field's type and on an entry whose key holds no marker. An `exceptions/absent-fields.json` entry stays while the sources lack the value. Document the entry format. Ship the file empty, because filling values is up to the user. Read [spec.md](../spec.md) section 3.2, and [Settle which fields a view may be missing](./020-view-missing-fields.md).

## Answer

The empty `tables/manual-fill.json` ships with its schema, loader and build step ([format](../../../../docs/manual-fill.md)). Fills apply in one pass after the transform and before the gate, so counts, checks and written files see them. A value that does not match the field's type, or a key that holds no marker, fails the build. `absent-fields.json` entries stay.

Per-group keys work only for kinds whose schema accepts `history`, which is types today. For the others the top-level value is every group's, and this changes by itself as each history ticket adds the field.

Decisions and audit: [report](../assets/038-manual-fill-file-report.md).

Timing: wall 17m, active 14m, user 0s, wait 2m, blocked 0s | implement 9m, audit 7m (2 rounds) | tools 122 (4 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 152k | cost $2.96 sonnet-5-5 + $0.02 haiku-5-5
