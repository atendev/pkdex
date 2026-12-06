---
type: grilling
blocked_by: [023-version-group-sources]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/044-unreleased-hidden-abilities-report.md]
---

# Mark the unreleased hidden abilities @pkmn leaves out

## Question

`@pkmn` 0.10.15 lists Milotic's Gen 5 hidden ability without `unreleasedHidden`, and gives Koffing and Weezing (Gens 5 to 7) and the four Tapus (Gen 7) none, against spec 2.1 rule 6. Today Milotic's ships in its slot and the others resolve to none with a gap row. Does this need an exception, a fix from another allowed source, or does it stay a gap? See audit items L2 and L7 in the [ledger](../assets/023-audit-ledger.md).

## Answer

No exception and no other source. It is not a gap either. The question rested on a research error.

- **The named list was wrong.** Spec 2.1 rule 6 named Milotic (Gen 5), Koffing and Weezing (Gens 5 to 7) and the four Tapus (Gen 7). The list came from [research-sources](../assets/research-sources.md), which mixed up two things: the hidden abilities PokeAPI lists and `@pkmn` omits, and the `unreleasedHidden` flag. None of the seven carries the flag in any generation of `@pkmn` 0.10.15. The flag does mark many other species: 38 in the Gen 5 values (Mumbao and Jumbao among them, two CAP species pkdex does not ship), 6 in Gen 6 and 3 in Gen 7. The mods `gen5bw1`, `gen6xy` and `gen7sm` add 164, 18 and 11 entries. Every flagged species has an H ability.
- **The flag drives the mark.** Rule 6 now reads: the mark ships exactly where the group's resolved `@pkmn` entry (the generation's value, then the group's mod) has `unreleasedHidden: true`. No list is curated, and the counts describe 0.10.15 only. Any other flag value, such as `'Past'` (allowed by the type, used by no species today), fails the build so a human decides. Check row 89 says the same.
- **Koffing, Weezing and the Tapus keep `@pkmn`'s value.** PokeAPI lists Stench and Telepathy as hidden and has no past row for slot 3. The only Koffing and Weezing past row is slot 2 in Gen 7, which removes Neutralizing Gas and leaves the H slot alone. `@pkmn` lists no H. Rule 4 gives the slot to `@pkmn`, so no H ability and no mark ship. The 10 excused conflicts (Koffing and Weezing at black-2-white-2, omega-ruby-alpha-sapphire and ultra-sun-ultra-moon, the Tapus at ultra-sun-ultra-moon) stay. Their reasons drop the claim that "the games hold an unreleased one", which no allowed source supports. Groups below the reference group resolve from the same base and need no entries, since conflicts are compared only at reference groups. Letting PokeAPI win was rejected, because it would claim "unreleased" (as a `no-source` mark) or "released" (with no mark) on no source's word.
- **Milotic Gen 5** ships Cute Charm in its slot with no mark. Both sources agree on the ability and neither flags it. `tests/history/base.test.ts` is unchanged.
- **The gap row is removed.** No value is missing: PokeAPI supplies the abilities, the authority rule picks `@pkmn`, and the mark exists wherever the flag does.
- **Where the work lands.** This ticket edits spec 2.1 rule 6 and check row 89, the 10 exception reasons and `gaps.md`, and adds superseded pointers to the two research rows. [Build forme and species history](./028-forme-species-history.md) builds the field. It gains a line for the per-group flag read, the failure on other flag values and the check that the mark set equals the flag set per group. No code changes here, because the source layer ships nothing yet.

Excluded: a curated list of unreleased abilities, exceptions that let PokeAPI win the H slot, a `no-source` mark for the seven, and exception entries at groups other than the reference groups.

Timing: wall 13m, active 9m, user 0s, wait 3m, blocked 0s | grill 4m, implement 1m, audit 7m (2 rounds) | tools 106 (8 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 152k | cost $4.47 opus-5-5 + $0.08 sonnet-5-5 + $0.01 haiku-5-5
