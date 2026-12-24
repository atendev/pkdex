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
