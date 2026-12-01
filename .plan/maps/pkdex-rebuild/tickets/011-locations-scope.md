---
type: grilling
blocked_by: [002-pokeapi-coverage]
claimed_by: wfm-pkdex-rebuild-master-1796130306
claimed_at: 2026-12-01T13:05:34Z
assets: []
---

# Locations scope

## Question

Data currently covers only Gen 1–2 games, because the query filters to them. PokeAPI has encounters for Gen 1 through SwSh (ORAS partial) and none for BDSP, LA, SV, Z-A or later ([002 asset](../assets/002-pokeapi-coverage.md)). Should locations include every game PokeAPI covers and state the gaps explicitly (e.g. no SV/LA data), or should the dataset be dropped or deferred? How does a consumer tell "no data" apart from "not found here"?

Evidence: [02-ingestion-secondary.md](../assets/review/02-ingestion-secondary.md).

## Answer

Keep locations and encounters. Ship every game version PokeAPI has encounter rows for, and give each version an explicit encounter coverage status so an empty result never has to be guessed at. Terms are in `CONTEXT.md` under Locations. Full reasoning: [decision report](../assets/011-locations-scope-report.md).

**Scope**

- Encounters: every version with PokeAPI rows. That is Gen 1 to Sword/Shield with both DLCs, Colosseum, XD, Let's Go and the Japanese Red/Green/Blue, about 117.6k raw rows. The Gen 1 and 2 filter goes. Encounters are per-game facts, not per-gen values, so the Gen 9 snapshot rule doesn't apply to them.
- Places: every PokeAPI location and location area (1,104 locations, 1,541 areas as of 2026-12-01), including places with no encounter rows such as Paldea and Hisui, so evolution-condition locations always resolve.
- Source: PokeAPI only. No second source fills gaps. Gaps close when PokeAPI fills them, and contributors are pointed upstream.
- Claim: "every encounter PokeAPI lists". Gifts and statics appear only where PokeAPI has rows.

**Model**

- Location, Location area and Encounter are separate entities. How they are nested or indexed for lookup is the distribution ticket's call.
- Location: slug id, English name, `region` (nullable; 91 PokeAPI locations have none), its areas. `games[]` is dropped. Which versions have data in an area comes from its encounters.
- Location area: slug id from PokeAPI's area name, parent location, English name. An unnamed area takes the parent location's name.
- Encounter: one per (area, version, forme, method, sorted condition set, level range), plus `rate`, the sum of the PokeAPI slot rarities that share that key. One row per version, so Red and Blue each get their own rows. No raw slot ids, no max-chance field, no held items.
- Method and conditions keep PokeAPI's slugs verbatim, as string unions generated at build. There is no `other` bucket, and encounters with different condition sets are never merged. A coarse method category can be added later without a break.

**Coverage and the "no data" contract**

- Each game version has an encounter coverage status: `none` (zero rows, derived), `partial` (curated, with gap notes) or `present` (data exists and no game-specific gap is known). Nothing is called `complete`, because cross-game gaps exist.
- Each coverage gap cites a PokeAPI issue or pull request. Per version: ORAS is `partial`, citing its 526 rows against 1.5k to 4k for neighbouring games and the backfill still under way upstream (`#1542` surfing and fishing, `#1732` Routes 101 to 110, 2026-11-20). No open issue tracks the rest. XY, SM and USUM get a `#1454` shaking-grass note. Dataset-wide: trades `#1451`, single-encounter pokemon `#695`. Hisui `#1017` sits on Legends: Arceus, which is `none`.
- Granularity is the version. Gap notes may name areas.
- Consumer contract: an encounter lookup reports the coverage status of each version it covers and never returns a bare empty list. `none` means no data. `present` with no rows means not found in that game per PokeAPI. `partial` with no rows means not listed and possibly a gap, plus the notes. The return shape belongs to the client API contract ticket.
- The README coverage table is generated from the coverage record.

**Build checks** (handed to the pipeline and validation ticket)

- Fail: a `none` version gains rows. A curated `partial` or `present` version has zero rows. An encounter's PokeAPI pokemon doesn't map to a pkdex forme. An encounter's version has no Game entry.
- Warn: rates in one (area, version, method, condition set) group sum past 100. Swarm, radio and time conditions replace slots, so this is legitimate data and can't be a gate.
- Report: per-version row-count deltas against the previous snapshot, in the build report and release notes. A `partial` version whose count changes is flagged for review.

**Requirements handed to other tickets**

- Domain model / ID scheme: the PokeAPI pokemon to forme mapping is total. The Game entity has an id for every version with encounter rows, mirror versions included. Location and area ids are slugs, never numeric PokeAPI ids. Stability across upstream renames is the ID scheme's call.
- Evolution model: evolution `location` references a gazetteer location id resolved from PokeAPI's location relation. It is never a numeric id.
- Distribution: about 1,500 areas and at most 117.6k encounters (fewer once slots are summed). Fast lookups by area and by species are both needed.
- Client API contract: carries the three-way coverage semantic.
- Field inventory (fog): held items per version belong to the pokemon, with the SwSh held-items gap `#1697`.

**Excluded**

- Dropping or deferring encounters. That loses the only licensed source and its weekly upstream growth.
- Filling gaps from datamines, Serebii or hand curation, for licensing and reconciliation reasons.
- Nesting encounters inside locations as the canonical model, per-version-group rows, the hand-written 10-value method enum, per-location coverage curation, and a `complete` status.

Timing: wall 5m, active 5m, user 0s, wait 0s, blocked 0s | grill 2m, audit 1m (2 rounds), gate 43s | tools 36 (7 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 103k | cost $1.62 opus-5-5 + $0.01 haiku-5-5 + $0.13 sonnet-5-5
