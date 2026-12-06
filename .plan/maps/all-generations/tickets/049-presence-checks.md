---
type: task
blocked_by: [013-assemble-the-spec, 024-mechanics-table, 021-unknown-type-presence, 036-za-learnset-source]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build the presence checks

## Question

Split from [Build presence rosters](./025-presence-rosters.md), whose work in progress is on the master branch (see its `## Handoff` section for the roster builder, the source reader and the pipeline step). Write `scripts/checks/presence.ts` with Appendix A section B checks 20 to 23 and 28 to 31 from [spec.md](../spec.md), the `availability` equality, the DLC byte-equality, and the check that fails when PokeAPI `legends-za` lists a forme or move the `gen9legends` mod marks absent without an exception, with Nihil Light's cited `present` entry ([Settle where Z-A learnsets come from](./036-za-learnset-source.md)). Wire it into the pipeline and add unit tests that fail each check under its own ID. Read only the checks you build; the ticket 025 Handoff names where the roster builder lives.
