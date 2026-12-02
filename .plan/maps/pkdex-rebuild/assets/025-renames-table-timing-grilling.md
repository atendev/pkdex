# Renames table timing: grilling log

Auto mode. The main thread wrote the questions and recommendations. A grilling subagent (sonnet) decided each one.

## Round 1

**Q1. Do 006 and 015 conflict?**
- A. No. 006 excluded freezing IDs at first release, so that IDs stop following the source. 015's table freezes nothing: IDs still follow the source, and the table only records the successor of a removed ID. 006's Excluded item stands, read as "freezing IDs behind a renames table", and 015 answers 006's hand-on.
- B. Yes, and 006 wins: no table before 1.0, created at the 1.0 gate.
- C. Yes, and 015 wins: 006's exclusion is superseded.
- Recommendation: A. 006's grilling log (Q11) shows the rejected option was the freeze, and its recommendation left the table to the release ticket.

**Q2. When does `data/renames.json` first ship?**
- A. From 0.2.0, always present, starting empty. An entry takes effect from the release that adds it. The 1.0 precondition becomes "the spec is implemented".
- B. Only at the 1.0 run. In 0.x every rename is a removal.
- C. Whenever the first rename is curated.
- Recommendation: A. The mechanism runs through 0.x instead of first running at the 1.0 gate, and the file has a fixed place in the layout. B leaves untested machinery for the most important release. C makes the file's presence a variable.

**Q3. What makes a listed rename non-breaking?** Today a stored old ID gives `undefined` from `get`, and its file path disappears.
- A. The client follows the table. A call taking an ID of a keyed type checks the index, then on a miss `renames.json`, and returns the current record. `list`, filters and `bySource` never show old IDs. Raw-file consumers apply the table themselves. The old path's removal is exempt from the path check because the entry covers it.
- B. Data only. The client ignores the table, and the docs tell consumers to migrate stored IDs.
- C. No exemption. Every rename stays breaking, and the table is only a migration aid.
- Recommendation: A. Stored IDs keep working through the client with no consumer code, which is the reason 015 gave for the table.

### Round 1 decisions (grilling subagent)

- Q1: A. The rejected 006 option was the freeze, and 015's table freezes nothing. 006 deferred the table to the release ticket, so no Answer is overridden on this point.
- Q2: A. Ships from 0.2.0, starting empty. The 1.0 precondition becomes "the spec is implemented".
- Q3: A. The table makes a rename non-breaking only if the client honors it. Resolution is a single hop, so chains are flattened. The detector exempts a removed path or ID only when an entry covers it. The build fails on an entry whose target is missing or whose old ID is live again.
- Concerns raised for round 2: checking old IDs against the baseline, whether records carry previous IDs, and which sections change.

## Round 2

**Q4. Source and flattening.** A: a checked-in curated file holds one entry per rename as written, and the build flattens chains into `data/renames.json`. B: the maintainer hand-edits the flattened ship file. Recommendation A: a second rename needs one new line, and the ship file can't drift from its source.

**Q5. Checks and lifecycle.** A: a new entry's `from` must be in the baseline's ID list. Entries are never removed, except when a source brings an old ID back, which fails the build until the entry is removed, and that removal counts as an ID removal. B: no baseline check. Recommendation A: the data is already in every release commit, and a typo'd entry would pass silently.

**Q6. Old IDs on records.** A: none, the table is the only place an old ID lives. B: an optional `previousIds` field. Recommendation A.

**Q7. Detector exemption scope.** A: a removed ID with an entry is exempt from the ID check, and a removed per-ID file keyed by an exempt ID is exempt from the path check. Every other removed path still forces a minor. Covered renames are listed as renames in the changelog. B: exempt the ID check only. Recommendation A: under B every rename still forces a minor.

**Q8. Client scope.** A: every call that takes an entity ID resolves a miss through the table in a single hop, the result carries the current ID with no marker, every ID namespace is covered, and the client loads the table lazily. B: only `get` resolves. Recommendation A: partial coverage leaves the exemption half honest.

### Round 2 decisions (grilling subagent)

- Q4: A. The build also fails on a cycle (a to b, b to a).
- Q5: A, reworded: entries are append-only, except that reuse of an old ID forces that entry's removal, and the removal counts as a breaking removal.
- Q6: A. A `previousIds` field would duplicate the table and could drift from it.
- Q7: A. Exempt only paths whose key is a covered old ID. Derive the key-to-path list from the layout instead of hard-coding it, so a new per-ID file type can't be missed.
- Q8: A. A miss with no entry still gives `undefined`. `record.id` is the only rename marker. An old ID used as a filter value resolves silently, and the docs say so. Lazy loading costs a CDN consumer one extra fetch, which the spec states.
- No further questions.

### Main-thread scoping note

Appearances are (forme, appearance) pairs, not a namespace of their own (section 5.4), and [Default appearance identity](../tickets/023-default-appearance-identity.md) is settling their identity in parallel. The table covers entity namespaces only. A forme rename carries its appearances with it, and an appearance-key rename on its own stays a removal.
