---
type: grilling
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-02T03:37:29Z
assets: []
---

# Renames table timing

## Question

When does the renames table exist? [Canonical ID scheme](./006-id-scheme.md) excludes "a frozen renames table before 1.0" and hands Release and versioning "whether 1.0 adds a renames table". [Release and versioning policy](./015-release-and-versioning.md) says `data/renames.json` must exist before the 1.0 run, and that a rename counts as a removal until it has an entry. The two may fit (a curated table at the 1.0 gate against a frozen one now), or not. `spec.md` section 16.2 states the release rule as written. See reconciliation item C2.

Confirm or correct the release rule, and say which Answer changes.

## Answer

The two Answers fit, and 015's rule holds with one timing change: `data/renames.json` ships from the first rebuilt release (`0.2.0`), starts empty, and the client follows it. Grilling log: [025-renames-table-timing-grilling.md](../assets/025-renames-table-timing-grilling.md).

**No conflict.** The option [Canonical ID scheme](./006-id-scheme.md) rejected (its grilling Q11, option B: "Freeze IDs on first release and keep a renames table mapping old to new", in [006-id-scheme-grilling.md](../assets/006-id-scheme-grilling.md)) was freezing IDs at first release so they stop following the source. Its recommendation kept IDs following the source in 0.x and left "whether 1.0 adds a renames table" to the release ticket (006 Answer, Stability). That is what its Excluded item "a frozen renames table before 1.0" means. [Release and versioning policy](./015-release-and-versioning.md) freezes nothing: IDs still follow the source, and the table only records the successor of an ID that went away. 015 answered 006's hand-on ("whether 1.0 adds a renames table"), and 006 stands unchanged.

**Timing (corrects 015).** 015 said the spec adds the table "before 1.0" and made "the renames table exists" a 1.0 precondition. Instead the table is in the layout from `0.2.0`, always present and empty until the first rename. An entry takes effect from the release that adds it, in 0.x too. 1.0 is taken once the spec is implemented, which now includes the table. This exercises the mechanism through 0.x instead of running it for the first time at the 1.0 gate.

**Source and shape.**
- Entries live in one committed curated file in the section 12.4 exceptions format. Each entry holds `type`, `from`, `to`, a reason and the date it was added, and records one rename as it happened.
- The build flattens chains (a→b plus b→c ships as a→c and b→c) and writes `data/renames.json` as `{type: {oldId: currentId}}` with sorted keys. Flattening follows written entries only, so it is not the data-heuristic matching 006 excludes.
- Records carry no `previousIds`. The table is the only place an old ID lives.
- The table covers the entity namespaces of section 5.4, closed single-file sets included. Appearances are (forme, appearance) pairs, not a namespace. A forme rename carries its appearances, and the table does not cover an appearance-key rename on its own.

**Build checks.** The build fails when:
- an entry's flattened target is not a current ID of its type;
- an entry's `from` is a current ID (the source reused an old ID);
- the entries form a cycle;
- a new entry's `from` is missing from the baseline release's ID list, which catches typos and IDs that never shipped. Entries in the baseline's curated file are already checked. The first release (`0.2.0`) has no baseline (spec section 16.4), so its curated file must be empty, and the first entries arrive with the release after it.

Entries are append-only. The one exception is a reused old ID, which forces that entry's removal. The detector treats a removed entry as an ID removal, because stored IDs that resolved through it now land on a different record.

**What a listed rename means.** It is not breaking, because stored IDs keep working through the client:
- Every client call that takes an entity ID (`get`, the forme half of an appearance pair, `learnsets.get`, sprite and encounter lookups, ID-valued filter values) checks the index first and, on a miss, the table. That is one hop, since the table is flat.
- A hit returns the current record. `record.id` is the only sign of a rename. A miss with no entry still gives `undefined`.
- `list`, indexes and `bySource` never show old IDs.
- The client loads `renames.json` on its first miss and caches it, which costs a CDN consumer one extra fetch.
- Raw-file consumers (CDN, zip) apply the table themselves, and the README says so.

**Detector (spec 16.3).**
- A removed ID is exempt from the ID-removal signal when the new table has an entry for it.
- A removed path is exempt from the path signal only when it is a per-ID file whose key is an exempt ID. The build derives the list of per-ID path patterns from the layout, so a new per-ID file type can't be missed.
- Every other removed path or ID still forces a minor in 0.x and a major from 1.0. The changelog `### Data` part lists covered renames as renames (old → new), not as removals.
- From 1.0, a scheduled run that finds an unlisted rename stops as a would-be major. The maintainer adds the entry and runs again as a minor or a patch.

**Answers changed.** 015's IDs paragraph and its version-numbering line (timing only; its semver rule stands). 006 is unchanged. In spec.md: sections 16.1, 16.2 and 16.3, plus dependent lines in 5.7 (Excluded gloss), 13.2 (layout), 14.3 (client lookup) and 15.2 (README item 6). C2 is marked resolved in section 19.4.

**Excluded:** a table created only at the 1.0 gate; a table that freezes IDs; a hand-flattened ship file; a `previousIds` field on records; a data-only table the client ignores; exempting the ID diff but not the per-ID paths; an appearance-key rename table; heuristic rename detection from the ID diff.

Timing: wall 5m, active 5m, user 0s, wait 0s, blocked 0s | setup 1m, grill 1m, implement 1m, audit 1m (2 rounds) | tools 39 (5 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 126k | cost $2.13 opus-5-5 + $0.11 sonnet-5-5 + $0.01 haiku-5-5
