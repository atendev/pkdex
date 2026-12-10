---
type: task
blocked_by: []
claimed_by:
assets: [../assets/source-tiers-report.md, ../assets/source-checklist-2026-12-10.md]
---

# Tier every source and read the unused files of the pinned sources

## Question

Batch A of [the source checklist](../assets/source-checklist-2026-12-10.md). Can every source carry a trust tier, an update cadence and a basis, with the build refusing a source without one? And do the files already inside the pinned za-textport, Pokemon-XD-Code and pret repositories hold values that fill gaps (Z-A move accuracy, Z-A and Mega Dimension item prices, Shadow move effects, Generation 1 to 3 item prices)?

## Answer

The tiers are in. Two of the four file rows added values, one was checked and not used, and one was not built.

- **Tiers (A1).** `game-data`, `curated-database`, `community-compiled` and `derived`, with the cadences `continuous`, `per-game-update`, `frozen` and `manual`, in `scripts/pipeline/sourceTrust.ts` ([ADR 0006](../../../../docs/adr/0006-source-trust-tiers.md)). The source manifest and `meta.json` carry them as `trust`. A source with no tier fails the typecheck and the build.
- **Z-A accuracy (A2).** Not added. `HitPer` is 100 for 337 of the 340 usable moves and is not move accuracy. PP stays `no-source`.
- **Z-A and Mega Dimension item prices (A3).** The 12 Poké Balls of Mega Dimension get a buy price (`no-source` 14 to 2 in that group). TM01 and TM02 stay `no-source`. `Item.price.sell` becomes optional, which is a breaking type change.
- **Shadow effects (A4).** Shadow Mist gets a two-stage evasion drop. Shadow End, Sky, Shed and Half stay `no-source`.
- **Generation 1 to 3 item prices (A5).** Not built. The tables were read and the extractor was not written; see the report.

Details, counts and the open items are in [the report](../assets/source-tiers-report.md).
