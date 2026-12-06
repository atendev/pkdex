---
type: task
blocked_by: [045-conflicts-against-checks]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/045-conflicts-against-checks-report.md, assets/047-conflict-winner-field-report.md]
---

# Let a conflict entry name PokeAPI as the winner

## Question

Build what [Settle the history conflicts where a check contradicts the winner](./045-conflicts-against-checks.md) decided. Add the `winner: "pokeapi"` field to `exceptions/history-conflicts.json` entries and its gates: the reason prefix `PokeAPI wins with <value>; @pkmn gives <value>.`, a `pret/<repo> <sha>` or `PKHeX <sha>` citation, and a stale failure once PokeAPI and `@pkmn` agree at the reference group. In the resolver, swap the base for the keyed entity and field across the generation before the PokeAPI difference, with mods last. Flip the three entries (Nature Power accuracy in Generation 3, Toedscool and Toedscruel egg groups in Generation 9) and amend spec 2.2. Tests cover a valid override, a missing citation, a bad prefix, a stale override, Nature Power `always` in Ruby-Sapphire and Emerald, and Toedscool Grass in The Teal Mask and The Indigo Disk.

## Answer

A `history-conflicts` entry may carry `winner: "pokeapi"`. Decision report: [047 report](../assets/047-conflict-winner-field-report.md).

- **Parse.** `winner` is allowed only in `exceptions/history-conflicts.json`, with the one value `pokeapi`.
- **Gates.** The reason must open `PokeAPI wins with <value>; @pkmn gives <value>.` and cite `pret/<repo> <sha>` or `PKHeX <sha>` (`history:conflict-prefix`, `history:conflict-citation`). A reason that opens `PokeAPI wins` with no field fails too. The entry must be keyed at its generation's reference group (`history:conflict-reference`), because only there does the comparison that keeps it live run.
- **Stale.** The comparison at the reference group still runs on `@pkmn`'s value, so the override fails the build as stale once PokeAPI and `@pkmn` agree.
- **Resolver.** A swap pass after every group is read replaces the base for that entity and field across the generation with PokeAPI's reference-group value. The PokeAPI difference applies next, then the mod, so mods stay last.
- **Entries.** Nature Power accuracy ships `always` in every Gen 3 group. Toedscool and Toedscruel egg groups ship Grass in every Gen 9 group. The Teal Mask and The Indigo Disk rest on an inference from PKHeX keeping no separate table, and the reason says so.
- **Spec.** Section 2.2 amended.
- **Audit.** Round 1 claude 8, gemini 8, gpt 9; round 2 claude 8, gemini 9, gpt 9. One minor problem declined. `bun test tests` 741 pass.

Timing: wall 11m, active 9m, user 0s, wait 1m, blocked 0s | implement 3m, audit 6m (2 rounds) | tools 63 (4 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 151k | cost $2.35 sonnet-5-5 + $0.02 haiku-5-5
