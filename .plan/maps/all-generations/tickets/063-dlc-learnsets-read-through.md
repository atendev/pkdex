---
type: task
blocked_by: [061-mega-dimension-za-learnsets]
claimed_by: wfm-all-generations-master-1796607065
assets: [assets/061-mega-dimension-za-learnsets-report.md]
---

# Serve DLC learnsets from the base game

## Question

Surfaced by [Decide whether Mega Dimension serves the Z-A learnsets](./061-mega-dimension-za-learnsets.md). Ship the DLC-to-group mapping in `version-groups.json`, written from `DLC_BASE`, with a name that follows `CONTEXT.md` and a glossary entry. Resolve it in `src/learnsets.ts` so `learnsets.get` and `moves.learners` with a DLC group read the base game's rows and report that group in `versionGroup`. `machines.get` keeps the DLC table.

Add build checks that every DLC group has 0 PokeAPI learnset rows and that every DLC machine (number, item, move) is in its base game's table. Drop the Mega Dimension learnset gap row. Rewrite spec sections 6 and 11, the learnset docs and the `borrowedFrom` docs. Tests: a DLC request returns the base game's records, and a TM record gets the same item through either group.

## Handoff

Branch `t3/dlc-learnsets-from-base-game`, work commit `0d1ec25`.

Done: everything in the Question. `expansionOf` on version groups from `DLC_BASE`, `pickGroup` resolves it, `checkDlcGroups` runs in the learnsets step, gap row dropped, spec 6 and 11, docs, glossary (Expanded group), tests. `tsc` clean, 1065 tests pass, fingerprint regenerated, fixtures build passes.

Audit: round 1 APPROVE, claude 8, gemini 9, gpt 9. No open problems, three minor declined. No further round is needed.

Left, in order:

1. Add `## Answer` to this ticket, and the report to its `assets` frontmatter.
2. Delete this section.
3. Run the runner's Timing close.
4. Commit with [skip ci], push without forcing, return DONE. No CI, no merge, leave `map.md` alone.

Decision line: [Serve DLC learnsets from the base game](./tickets/063-dlc-learnsets-read-through.md): a DLC group names its expanded group in `version-groups.json` `expansionOf`, and `learnsets.get` and `moves.learners` read that group's rows. `machines.get` keeps the DLC table, and `learnsets.versionGroups` does not list DLC groups.

Surfaced tickets: none.

Read first: `.plan/maps/all-generations/assets/063-dlc-learnsets-read-through-report.md`.
