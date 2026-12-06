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

## Handoff

Branch `t3/mark-unreleased-hidden-abilities`, wip commit below. Context limit hit during audit round 1.

Done: grilling (2 rounds, sonnet subagent, all 9 recommendations accepted, listed in the report). Edits: spec 2.1 rule 6 + appendix row 89 (flag-driven mark, `'Past'` fails), 10 Koffing/Weezing/Tapu reasons in `exceptions/history-conflicts.json`, gap row removed from `assets/gaps.md`, superseded pointers in `assets/research-sources.md` row 167 and `assets/002-version-group-history-sources.md` row 183, pointer line at the end of ticket 028, `## Answer` above. Draft report: `assets/044-unreleased-hidden-abilities-report.md`. `bun test tests/history`: 34 pass.

Council round 1 (full mode): gpt APPROVE 9, none. claude DISAPPROVE 7, blocking: the Answer said "no past rows" for Koffing/Weezing, but they have a slot 2 Gen 7 row. Fixed: the Answer now says no slot 3 past row, and the reasons never cited past rows. gemini: cancelled before it replied.

Left, in order: council round 2 (all three seats, since gemini never replied, with claude's ledger row as fixed), fix to APPROVE (rounds 2-5 left), fill the report's Audit column, then commit, push, PR to `wayfinder/all-generations-master`, Timing close, record, DONE.

Read first: this ticket, spec.md lines 27-45, the report.
