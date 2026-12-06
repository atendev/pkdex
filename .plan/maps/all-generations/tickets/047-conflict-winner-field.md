---
type: task
blocked_by: [045-conflicts-against-checks]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/045-conflicts-against-checks-report.md]
---

# Let a conflict entry name PokeAPI as the winner

## Question

Build what [Settle the history conflicts where a check contradicts the winner](./045-conflicts-against-checks.md) decided. Add the `winner: "pokeapi"` field to `exceptions/history-conflicts.json` entries and its gates: the reason prefix `PokeAPI wins with <value>; @pkmn gives <value>.`, a `pret/<repo> <sha>` or `PKHeX <sha>` citation, and a stale failure once PokeAPI and `@pkmn` agree at the reference group. In the resolver, swap the base for the keyed entity and field across the generation before the PokeAPI difference, with mods last. Flip the three entries (Nature Power accuracy in Generation 3, Toedscool and Toedscruel egg groups in Generation 9) and amend spec 2.2. Tests cover a valid override, a missing citation, a bad prefix, a stale override, Nature Power `always` in Ruby-Sapphire and Emerald, and Toedscool Grass in The Teal Mask and The Indigo Disk.
