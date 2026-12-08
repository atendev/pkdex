---
type: grilling
blocked_by: [073-build-presence-absent-exceptions]
claimed_by: wfm-all-generations-master-1796607065
assets: [../assets/068-presence-exception-absent-report.md]
---

# Derive forme absence from PokeAPI's form introduction group

## Question

`introducedIn` is a generation, so a forme that debuts in a later group of the same generation is listed by the generation value in earlier groups that have no `@pkmn` sub-mod. [Let a presence exception say absent](./068-presence-exception-absent.md) covers the known cases with cited `absent` entries, citing PokeAPI `pokemon_forms.csv` `introduced_in_version_group_id`. Should the build read that column and derive absence itself? If so, what group order should it use? PokeAPI numbers emerald 6 and firered-leafgreen 7, but FireRed and LeafGreen came out first. Also settle which groups it applies to and how it interacts with sub-mod groups. If it lands, the eight Diamond-Pearl entries go stale and are deleted.
