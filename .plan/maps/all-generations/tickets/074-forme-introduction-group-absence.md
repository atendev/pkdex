---
type: grilling
blocked_by: [073-build-presence-absent-exceptions]
claimed_by: wfm-all-generations-master-1796607065
assets: [../assets/068-presence-exception-absent-report.md, ../assets/074-forme-introduction-group-absence-report.md, ../assets/074-debut-group-probe.md]
---

# Derive forme absence from PokeAPI's form introduction group

## Question

`introducedIn` is a generation, so a forme that debuts in a later group of the same generation is listed by the generation value in earlier groups that have no `@pkmn` sub-mod. [Let a presence exception say absent](./068-presence-exception-absent.md) covers the known cases with cited `absent` entries, citing PokeAPI `pokemon_forms.csv` `introduced_in_version_group_id`. Should the build read that column and derive absence itself? If so, what group order should it use? PokeAPI numbers emerald 6 and firered-leafgreen 7, but FireRed and LeafGreen came out first. Also settle which groups it applies to and how it interacts with sub-mod groups. If it lands, the eight Diamond-Pearl entries go stale and are deleted.

## Answer

Yes. The build reads PokeAPI's form debut group and derives absence itself. Full reasoning is in the [decision report](../assets/074-forme-introduction-group-absence-report.md), and the data is in the [debut-group probe](../assets/074-debut-group-probe.md).

- **Rule.** A forme reads `absent` in a group that takes generation presence for formes when its debut group is a later group of the same generation in release order. Precedence is exception, then the rule, then the source verdict. The rule runs before check 22.
- **Order.** A release-order constant beside `REFERENCE_GROUPS` in `scripts/history/groups.ts`, every version group once by first release in any region (check 105). Neither PokeAPI's group id nor `versiongroup.order` puts FireRed-LeafGreen before Emerald. The months cite Bulbapedia's list of games by release date.
- **Groups.** Only groups with no own presence source for formes. Sub-mod groups keep their own verdict. The six cells where a sub-mod disagrees go to a research ticket. A debut in a DLC group counts as the base game's group.
- **Matching.** Through the build's `resolveFormRow`, taking the earliest debut among resolving rows. All 1,579 rows resolve.
- **Stale entries.** The eight Diamond-Pearl `absent` entries go stale and are deleted in the build task. The three Emerald Deoxys entries stay.
- Spec section 6, checks 23, 105 and 106, and `CONTEXT.md` are amended. Council APPROVE in round 3 (claude 8, gemini 10, gpt 9).

Timing: wall 23m, active 19m, user 0s, wait 2m, blocked 0s | setup 3m, grill 1m, implement 1m, audit 12m (3 rounds), record 2m, handoff 32s | tools 185 (9 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 155k | cost $7.86 opus-5-5 + $0.08 sonnet-5-5 + $0.02 haiku-5-5
