---
type: task
blocked_by: []
claimed_by:
assets: [../assets/za-textport-report.md]
---

# Read the Legends: Z-A game dump for the Z-A and Mega Dimension gaps

## Question

[Write the final gap report](./014-final-gap-report.md) lists `no-source` values for Legends: Z-A and Mega Dimension that the [source hunt](../assets/source-hunt-2026-12-09.md) did not close: ability slots, effort yields, egg groups, move type, power, crit, drain, heal and recoil, and the Meditite and Medicham Attack stat. projectpokemon/za-textport is an MIT licensed dump of the game's tables. Can the build read it, and what does it close?

This overrides the Out of scope line about collecting from a new source, by the user's request, for this source only. [Decide source authority for historical values](./004-source-authority-and-conflicts.md) still governs conflicts.

## Answer

Yes. The build reads three files of the dump at a pinned commit, keeps a numbers-only extract in the source cache, and fills the Z-A groups where no other source has a value. Everything else stays a `no-source` marker. The numbers, the licence finding, the mapping and what stays open are in [the integration report](../assets/za-textport-report.md).

- The dump is MIT, and the build fails if the pinned commit or the licence hash changes.
- The Z-A and Mega Dimension groups read the same rows.
- A disagreement with another source is an error unless `exceptions/history-conflicts.json` excuses it. There are two, for `starmie-mega`.
- The build report's `no-source` count falls from 18,524 to 12,055.
- No text of the dump is read or shipped.

Excluded: move `accuracy` and `pp` (the Z-A table has neither), item `price` (a buy price only), the ability slots of the 37 new Z-A Megas (copies of the base species' slots), and `baseExperience` (the dump holds an addend).
