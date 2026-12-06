---
type: task
blocked_by: [013-assemble-the-spec, 026-history-core]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build per game evolutions

## Question

Rename `versionGroups` to `recordedIn` and `current` to `isDefault`, store `absentIn`, add the shared edge-status derivation, the mod pruning and reference checks, `exceptions/evolution-source-errors.json` with the Feebas row, and the five evolution history facts. File the PokeAPI error only after asking the user. Read [spec.md](../spec.md) section 7, and Appendix A section D.

Constraint from 055: `exceptions/evolution-source-errors.json` must load through `loadExceptions` and call `allows` per row, or the stale-entry check reports every entry stale.
