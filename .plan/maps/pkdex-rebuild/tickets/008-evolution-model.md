---
type: grilling
blocked_by: [001-bulbapedia-dependency, 002-pokeapi-coverage, 004-domain-model]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T13:46:02Z
assets: []
---

# Evolution model

## Question

What shape does an evolution record take?
- How are conditions encoded, both typed and composable (time of day, held item, location, party, trade partner, move, gender, coins)?
- How are branching and form-specific evolutions represented (Hisuian Sliggoo, Galarian Mr. Mime)?
- Do references use canonical IDs instead of PokeAPI numbers?

Espeon and Umbreon currently come out identical, and Bulbapedia fields leak free text.

Evidence: [02-ingestion-secondary.md](../assets/review/02-ingestion-secondary.md), [03-data-accuracy.md](../assets/review/03-data-accuracy.md).

## Answer

Decided in auto mode over two grilling rounds. The main thread wrote the questions, and a Sonnet grilling subagent answered them. The facts come from all 702 live PokeAPI `pokemonevolution` rows, fetched 2026-12-01. New terms are in [CONTEXT.md](../../../../CONTEXT.md). Full reasoning: [decision report](../assets/008-evolution-model-report.md).

**Shape.** An Evolution chain record holds its member species, an optional `babyTriggerItem`, and a flat list of Evolutions.
- **Chains.** Every species belongs to exactly one chain, single-species chains included, and Species holds `evolutionChain`. The chain key is the root species' ID, not PokeAPI's numeric chain id. Formes carry no `prevo` or `evos` copies; clients derive them from the chain.
- **Incense babies.** `babyTriggerItem` is the item a parent must hold for an egg to hatch as the chain's root, such as Full Incense for Munchlax. The build checks it against the nine known incense babies. Today it is null on all 540 chains.

**Evolution endpoints.** An Evolution goes from one forme to another, and either end may also name an appearance.
- A PokeAPI row with no required form means the species' default forme. So Sneasel's two Weavile rows sit on one Sneasel→Weavile edge, and Goomy→Sliggoo-Hisui and Mime Jr.→Mr. Mime-Galar are their own edges.
- An omitted appearance means "any appearance" on the from side, as with Mothim from any male Burmy (`gender` M). On the to side it means the evolution doesn't decide it, as with Spewpa→Vivillon. A named appearance is exact (Shellos East→Gastrodon East, Milcery→each Alcremie sweet and cream).
- So the base look can be named, a forme that has appearances gets a **default appearance** entry, named from @pkmn `baseForme` (Burmy `plant`, Shellos `west`). This extends 004's appearance list for those formes only.
- A PokeAPI-only required form resolves through 004's explicit form table, never as an ID. This ticket adds a third outcome to that table: besides becoming an appearance or being dropped, a PokeAPI-only form can become a condition. `rockruff-own-tempo` becomes an `ability` condition (Own Tempo) on Rockruff→Lycanroc-Dusk.

**Methods.** An Evolution has one or more evolution methods, and any one of them is enough. A method has one evolution event and a list of typed evolution conditions that must all hold. Nothing today needs NOT or nested OR.
- **Event.** `event` is PokeAPI's trigger vocabulary as a closed enum, with its 17 values from `level-up` to `meltan-candies`. An unknown upstream trigger fails the build until it is mapped. "Trigger" stays reserved for forme changes.
- **Conditions.** Each condition is a tagged object from a closed catalogue: level {min}, friendship {min}, affection {min}, beauty, timeOfDay {values ⊆ day/night/dusk}, fullMoon, gender {M or F}, heldItem {item}, useItem {item}, knowsMove {move}, knowsMoveType {type}, location {location}, nearRock {moss or ice}, region {region}, partySpecies {species}, partyType {type}, tradePartner {species}, relativeStats {atk>def, atk=def or atk<def}, overworldRain, upsideDown, multiplayer, moveUsed {move, times}, steps {min}, damageTaken {min}, criticalHits {count}, defeatedLeaders {species, count}, itemCount {item, count}, candy {species, count}, nature {values}, ability {ability}, individualChance {percent} and spin {direction, duration}. Field inventory may rename these but may not add free-text kinds.
  Superseded by [Alcremie cream and sweet rows](./026-alcremie-cream-and-sweet-rows.md), for the spin condition's fields
- **Validation.** The validator holds an event-to-allowed-conditions matrix (`spin` only on spin, `moveUsed` only on use-move and the style events, exactly one `useItem` on use-item). `individualChance` percents must add up across sibling methods that share one hidden value (Wurmple 50/50, Maushold 1/99).
- **Source translation.** PokeAPI's `condition_expression` RPN is parsed into `individualChance` and `spin`, and an unknown expression fails the build. `time_of_day: full-moon` becomes `fullMoon`. `near_special_rock` becomes `nearRock`, with the rock taken from a build table keyed by target.
- **Implied conditions.** A pkdex-owned table keyed by event lists the conditions each event implies but PokeAPI doesn't carry, with a cited source per entry: `gimmighoul-coins` → itemCount {gimmighoul-coin, 999}, `meltan-candies` → candy {meltan, 400}, `three-defeated-bisharp` → defeatedLeaders {bisharp, 3}, `three-critical-hits` → criticalHits {3}. Every event has an entry, and most are empty. `tower-of-darkness` and `tower-of-waters` imply nothing: the event names the tower and the target forme (Urshifu Single Strike or Rapid Strike) is the outcome. An event missing from the table fails the build. The count gap is also filed upstream.

**Versions.** Every PokeAPI row ships.
- Rows with identical event and conditions merge into one method with a `versionGroups` set, meaning "the games PokeAPI records this method for", not "only valid in".
- `current` is true when any merged row is `is_default`. Espeon and Umbreon now differ by their current method's timeOfDay: PokeAPI's only rows are gold-silver, `is_default`, friendship 160, with `time_of_day` day for Espeon and night for Umbreon. It marks the Gen 9 snapshot method, such as the Leaf Stone for Leafeon, while the moss-rock methods stay as older methods.
- Every Evolution must have at least one current method, unless an exceptions table lists it with a reason. Otherwise the build fails.
- This is not per-game fidelity. pkdex ships PokeAPI's version-group tags as recorded and does not check or complete each method per game, as Locations ships encounters as recorded.
- Evolutions take no generation overlays. Version-group tags and `current` already carry the game-specific fact.

**References.** Every reference is a pkdex canonical ID resolved at build time from PokeAPI numeric ids: forme, appearance, species, item, move, type, location, region, nature and version group. An unresolvable reference fails the build. The ID format and the crosswalk belong to the Canonical ID scheme ticket, and this answer assumes only that each of those entities has a stable string ID. The item references require item data to include every evolution item (Peat Block, Linking Cord, Gimmighoul Coin, the Alcremie sweets), which today's `items.json` lacks.

**Cross-check.** The build compares the current-method forme edges with @pkmn's forme-level `prevo`. A mismatch fails the build unless an exceptions table lists it with a reason. That check would have caught Sliggoo-Hisui under Sliggoo and the missing Goodra-Hisui.

**Excluded:** a nested per-species tree, PokeAPI numeric chain ids and references, a flat optional-field bag, a general boolean expression tree, any free-text field (Bulbapedia text and @pkmn `evoCondition` prose alike), shipping only `is_default` rows, generation overlays on evolutions, `prevo`/`evos` copies on formes, and Mega, Primal and Gmax as evolutions (they stay `changesFrom`/`revertsTo` per 004).

Timing: wall 7m, active 7m, user 0s, wait 0s, blocked 0s | grill 5m, audit 2m (2 rounds) | tools 36 (6 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 135k | cost $2.37 opus-5-5 + $0.01 haiku-5-5 + $0.10 sonnet-5-5
