---
type: grilling
blocked_by: [073-build-presence-absent-exceptions]
claimed_by: wfm-all-generations-master-1796607065
assets: [../assets/068-presence-exception-absent-report.md]
---

# Derive forme absence from PokeAPI's form introduction group

## Question

`introducedIn` is a generation, so a forme that debuts in a later group of the same generation is listed by the generation value in earlier groups that have no `@pkmn` sub-mod. [Let a presence exception say absent](./068-presence-exception-absent.md) covers the known cases with cited `absent` entries, citing PokeAPI `pokemon_forms.csv` `introduced_in_version_group_id`. Should the build read that column and derive absence itself? If so, what group order should it use? PokeAPI numbers emerald 6 and firered-leafgreen 7, but FireRed and LeafGreen came out first. Also settle which groups it applies to and how it interacts with sub-mod groups. If it lands, the eight Diamond-Pearl entries go stale and are deleted.

## Handoff

Branch `t3/derive-forme-absence-pokeapi-2` (made from `545ebba`), wip commit follows. Last audit round: 1 (full three-seat council). Next round is 2. Rounds 2 to 5 are left.

Round 1 verdicts: claude APPROVE 8, gpt APPROVE 9, gemini DISAPPROVE 6.

Ledger (all fixed in the wip commit, not yet re-checked):
- claude minor 1: release months had no evidence. Fixed: probe "Release months" section. It moved `yellow` before `red-blue`; no form row debuts in either.
- claude minor 2: check 22 order unstated. Fixed: spec bullet and report decision 7 say the rule runs before check 22.
- claude minor 3: probe table showed DLC rows as hits. Fixed: "Under the rule" column.
- gemini blocking 1: Gen 1 order and red-blue debuts. Fixed and rebutted: all 151 Gen 1 forms debut in `red-green-japan` (own `gen1jpn` source); none debut in ids 1 or 2.
- gemini blocking 2: name-only matching misses suffixed default rows. Fixed: matching now uses `resolveFormRow`, earliest debut among resolving rows (spec bullet, report decision 6, 077).
- gemini blocking 3: probe used hyphen-dropping. Fixed: probe "Re-run through the build's form resolution". All 1,579 rows resolve and the hits are unchanged.
- gemini minor 4: granularity. Fixed: derived-absent cell counts as override for check 10 (spec, report decision 9, 077).

Left, in order:
1. Round 2: send gemini its rows plus `git diff 545ebba..HEAD -- .plan` hunks. Send claude and gpt the same hunks as a confirming round (their approvals are stale). Put the diff in a temp file in the checkout and delete it after.
2. On APPROVE, fill in the report's Audit line and declined list.
3. Write `## Answer`, delete this section, run the wf-time close, commit, push, and open a PR against `wayfinder/all-generations-master`.

Read first: this ticket, the report, the probe, spec section 6 (`grep -n 'Debut-group absence'`), 077.
