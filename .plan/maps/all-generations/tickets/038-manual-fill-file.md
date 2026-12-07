---
type: task
blocked_by: [013-assemble-the-spec, 020-view-missing-fields, 026-history-core, 039-mark-todays-holes]
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Build the manual fill file

## Question

Add the empty `tables/manual-fill.json`, its schema and loader, and apply its entries in the build: a filled value replaces the marker its key names, at the top level or in one version group, before canonical comparison. Fail on a value that does not match the field's type and on an entry whose key holds no marker. An `exceptions/absent-fields.json` entry stays while the sources lack the value. Document the entry format. Ship the file empty, because filling values is up to the user. Read [spec.md](../spec.md) section 3.2, and [Settle which fields a view may be missing](./020-view-missing-fields.md).
