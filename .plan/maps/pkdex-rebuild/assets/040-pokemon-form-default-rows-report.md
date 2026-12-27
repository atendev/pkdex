# 040 Closing the pokemon-form check for default rows: decision report

Branch `t3/pokemon-form-default-rows-1`, picked up from the handoff on `t3/pokemon-form-default-rows` at `c7bde1a`. Repo rules used: wayfinder-runner gates in auto mode, with the master's changes (no commit question, no CI, single-seat council, map left to the master).

## What shipped

- The Answer in the ticket file.
- Spec section 5.3 (one line on default form rows and the `vivillon-poke-ball` entry) and section 5.5 (inheritance rule, consistency check, counts, new entries). Section 4.3 is unchanged.
- CONTEXT.md: **Crosswalk** extended, **Default form row** added.
- The partition asset [040-pokemon-form-partition.md](./040-pokemon-form-partition.md), with the row lists, the "180" evidence, the drop evidence and the snapshot pin.
- Three scripts in [040-scripts](./040-scripts/): `partition.ts` (the partition), `a3.ts` (forme-set comparison), `drops.ts` (drop reasons checked against @pkmn).

## Counts

Snapshot `pokemonForms-page-3eec776c910bc802.json` (sha256 `d4f31964bb6aa5f0256f48ed8cefa35c3e78f4cb6bf0a704951ebe67011cfdbc`, 1,579 rows), `@pkmn/dex` 0.10.11. The forme set follows spec 4.3, and names in `cosmeticFormes` count as appearances. That gives 1,379 formes and 89 appearances.

| Part | Default | Non-default |
| --- | ---: | ---: |
| Exact forme | 1,230 | 45 |
| Exact appearance | 6 | 75 |
| Existing entries (12 default appearances, 9 Alcremie merges) | 13 | 62 |
| New entries (Xerneas merge, `vivillon-poke-ball`) | 1 | 2 |
| New drops | 0 | 52 |
| Inherited from the `pokemon` row | 93 | 0 |
| **Total** | **1,343** | **236** |

The "180" in the ticket's question came from the 028 report, which recorded no method, so the figure cannot be reproduced. The counts above replace it. Before this ticket, 94 default and 54 non-default rows were unresolved under the spec 4.3 set. None of the three forme-set variants in `a3.ts` gives 180.

## Decisions

| # | Question | Options | Choice | Made by | Audit |
| --- | --- | --- | --- | --- | --- |
| 1 | How do unresolved default form rows close? | generated `map` per row; suffix rule; drop; inherit from the `pokemon` row; mix | Inherit through `pokemon_id`, explicit entries for the rest | Main thread recommendation, accepted by the grilling subagent | Approved |
| 2 | What does a default row inherit? | target only; target and primary flag; full resolution including drops | Full resolution: target, primary flag, or drop with its reason | Grilling | Approved |
| 3 | Resolution order | entry before exact; exact, entry, inherit | Exact, then entry, then inheritance | Grilling | Approved |
| 4 | Can non-default rows inherit? | yes; no | No. Appearances live there | Grilling | Approved |
| 5 | How do inheritance and the 12 default-appearance entries relate? | inheritance overrides; entries override with a consistency check | Entries win, and a check makes each default row resolved by exact match or entry target its `pokemon` row's forme. Drops and splits are exempt | Grilling | Approved |
| 6 | How does the rule stay auditable? | name-based; `is_default` and `pokemon_id` only, with a diff artifact | Reads `is_default` and `pokemon_id` only. Inherited rows carry `via: 'inherit'` and `from`. The ID diff artifact lists them. An unresolved `pokemon` row fails the build at its default form row. 029 adds a fixture test | Grilling | Approved |
| 7 | Xerneas | map `xerneas-neutral`; drop it; merge both rows | One `merge`, `xerneas-neutral` primary, target `xerneas`. @pkmn's base Xerneas is the Active look and Xerneas-Neutral is Custom | Grilling | Approved |
| 8 | `vivillon-poke-ball` | drop; `appearance` entry | An `appearance` entry to (`vivillon`, `pokeball`), because PokeAPI's name and `toId("Vivillon-Pokeball")` differ | Grilling | Approved |
| 9 | The 52 non-default leftovers | numeric-range predicate; single-row drops | Single-row drops with reasons: 8 ride builds, 38 Scatterbug and Spewpa patterns, 2 Mothim cloaks, 3 gender rows, `arceus-unknown` | Grilling | Approved |
| 10 | Where does the Xerneas rationale live? | `note` field on entries; spec 5.5 | Spec 5.5. No `note` field | Grilling | Approved |
| 11 | The unreproducible "180" | reconcile it; replace it with measured counts | Replace it. Measured counts, method and scripts are authoritative | Master | Settled, not audited |
| 12 | Cosmetic formes that `Dex.species.all()` also returns as species | count as formes; count as appearances | Appearances, per spec 4.3. 37 names, 1,416 formes become 1,379 | Council round 1, fixed by main thread | Approved |
| 13 | Minior and the consistency check | leave implicit; state the 029 requirement | The seven `minior-<colour>` `pokemon` rows need 029 `pokemon` entries that target `minior` | Council round 1, fixed by main thread | Approved |
| 14 | Are the drop reasons measured? | assert them; check them with a script | `drops.ts` lists every forme and cosmetic forme of each dropped row's species. None has a target | Council round 2, fixed by main thread | Approved |
| 15 | Reproducibility | version range; pinned versions | Snapshot file name, fetch time and sha256, and `@pkmn/dex` 0.10.11 from `bun.lock` | Council round 2, fixed by main thread | Approved |

## Audit

Single-mode council, Claude seat (haiku). Gemini and GPT seats not run.

- Round 1 (earlier thread): DISAPPROVE, 7. Four problems: the "180" (settled by the master), the cosmetic-species recount, the Alcremie row label, and the Minior requirement. All fixed.
- Round 2: DISAPPROVE, 7. One blocking problem (drop reasons unmeasured) and four minor ones (snapshot pin, spec 4.3 and 5.5 wording, the fixture test written as existing, the stale Handoff section). Four fixed. The Handoff item was rebutted: the runner deletes that section in the resolution commit.
- Round 3: APPROVE, 8. Two minor problems. The Handoff section is removed in the resolution commit. The snapshot pin item is declined (below).

Minor problems declined:

- The sha256 and `@pkmn/dex` pin are not checked by a script in the diff. Declined: the hash comes from `sha256sum` on the snapshot file and the version from `bun.lock`, and ticket 029 asserts the counts against its own fetch, so a hash check in a planning script adds nothing.

## For ticket 029

- Resolve `pokemon` rows before `pokemon-form` rows in one step. Implement `resolveFormRow` as a wrapper over `resolveRow`.
- Add the 54 `pokemon-form` entries listed in the partition asset.
- Write `pokemon` entries for the 80 rows the inheritance list names, and for the seven `minior-<colour>` pokemon targeting `minior`.
- Run the consistency check after both resources, and assert the partition counts on the fresh build.
