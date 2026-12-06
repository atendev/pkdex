---
type: grilling
blocked_by: [023-version-group-sources]
claimed_by:
assets: []
---

# Settle the history conflicts where a check contradicts the winner

## Question

Some entries in `exceptions/history-conflicts.json` ship a value that a check source contradicts. Nature Power accuracy in FireRed/LeafGreen ships `@pkmn`'s 95 while `pret/pokefirered` stores 0. Toedscool and Toedscruel ship `@pkmn`'s Field egg group while PKHeX and PokeAPI give Grass. [Decide source authority for historical values](./004-source-authority-and-conflicts.md) and [Choose which fields carry history](./007-history-fields.md) fix the winner, and `pret` and PKHeX are checks only. Do these stay, or does one of those decisions change? See audit item L18 in the [ledger](../assets/023-audit-ledger.md).

Last child thread: thread:delegated-task:command%3Amcp%3Ac809c3a3-121e-49d1-835f-b1b858647fa3%3Adelegate-task%3Awfm-1796511338-045-b6-h3 | branch t3/settle-history-conflicts-checks-a3
