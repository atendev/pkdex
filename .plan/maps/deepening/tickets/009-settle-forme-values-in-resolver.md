---
type: task
blocked_by: [2]
claimed_by: wfm-deepening-master-1798100375
---

# Settle forme and species values in the resolver

## Question

Make `resolveHistory` return `{ value, source }` for every forme and species field in the order in the Answer of [Which module owns source precedence for move and forme values?](./002-precedence-owner-for-move-and-forme-values.md), including records with no Showdown id or no `@pkmn` entry, `evYield`, `baseExperience`, `height`, `weight` and the species table fields. Pass it the mechanics' effort-yield and ability states it needs, and move `UNSOURCED_ATK` and the Legends: Arceus effort-yield rule into it. Fold every other inline `no-source` branch about a source, not a mechanic or a derived flag, into the unsourced list. The special ability slot (`abilities.S`) is settled too, and is not compared. `buildFormeHistory` stops taking `pkhex`, `xd`, `pret`, `almars`, `zat`, `speciesValues` as separate inputs and reads settled values, the mechanics and the hidden-ability flag. Type and move writers read the new shape with no other change.

Done when:

- No source reader is an input of `buildFormeHistory`.
- Each field is compared with the snapshot in one place, and a test covers a higher source equal to the snapshot over a lower one that differs, for a forme and for a species.
- A test covers Almar and a game table giving the same field: the table wins. A test covers two fills for one place: the build fails.
- A test covers a place where `@pkmn` and a fill both speak and the place is not unsourced: `@pkmn` wins.
- A test holds that no overlay field equals its snapshot value.
- Two `--offline` builds on one filled source cache, before and after, give the same `data/` byte for byte (`granularity` included) and the same findings.
- Typecheck, `bun test tests` and `docs:check` pass.

## Answer

`resolveHistory` returns `{ value, source }` for every forme and species field. A second pass, `settleOwn` in `scripts/history/compare.ts`, lays the tables, Z-A rows, fills and unsourced markers over the layered values. `buildFormeHistory` reads only settled values, mechanics and the hidden-ability flag, and type and move writers unwrap the new shape. Built data and findings are unchanged. Move fills stay in `moveOverlays.ts` for the next ticket. See the [decision report](../assets/009-settle-forme-values-in-resolver-report.md).

Timing: wall 34m, active 34m, user 0s, wait 0s, blocked 0s | implement 32m, audit 1m (2 rounds) | tools 47 (6 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 195k | cost $1.70 sonnet-5-6 + $0.02 haiku-5-5
