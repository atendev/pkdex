---
type: research
assets: [../assets/025-battle-facility-pools.md, ../assets/025-battle-facility-pools-report.md]
blocked_by: []
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-28T00:12:54Z
---

# Battle facility pools: sources and size

## Question

Which allowed source has the Pokémon pools of the battle facilities, and how big are they compressed? See [ticket 019](./019-trainer-records.md).

## Done when

- [x] Each pool has a source with licence, shape and size, or a cited reason it cannot be had

## Answer

Two allowed sources cover the pools: pret for Generations 2 to 4 (about 141 KiB gzipped) and Bulbapedia for Stadium, Generations 5 to 8 and Legends: Arceus (about 202 KiB). Together that is about 345 KiB, or about 330 KiB without Stadium and Battle Revolution, which pkdex does not ship teams for. Under [ticket 019](./019-trainer-records.md)'s order Bulbapedia is read first where it has the same pool, and pret fills holes and wins conflicts. Licences, shapes and sizes per pool are in the [findings](../assets/025-battle-facility-pools.md). (decided in auto mode)

Cannot be had: Battle Revolution opponents above Rank 1 of Single Battles, and the personal pools of ordinary Black Tower and White Treehollow Trainers. Lagoon Colosseum lists no teams. No facility with a random pool was found for Let's Go.

Excluded: fixed teams, which are trainer records, and the rules for which set appears at which streak.

**Correction (2026-12-27):** Bulbapedia has more of the Generation 2 to 4 pools than this says. See [How battle facility pools ship](./029-battle-facility-pool-shape.md#correction-to-ticket-025).
