---
type: grilling
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T07:10:00Z
assets: []
---

# Closing the pokemon-form check for default rows

## Question

Surfaced by [Implement IDs, crosswalk and schemas](./028-ids-and-schemas.md). The `pokemon-form` resource is closed ([Canonical ID scheme](./006-id-scheme.md), spec section 5.5): every PokeAPI row must resolve by exact match or a crosswalk entry. After the 12 default-appearance entries of [Default appearance identity](./023-default-appearance-identity.md) and the nine Alcremie merges, 180 PokeAPI default rows still have no entry (for example `mothim-plant`, `cherrim-overcast`, `arceus-normal`). They are default looks of formes whose @pkmn name does not carry the suffix.

Decide the rule that closes the check for them: a generated `map` entry per row, a suffix rule over the forme's default look, a `drop` with reason, or a mix. State how the rule stays auditable, how it relates to the default-appearance entries, and the count each part covers. Then update `spec.md` sections 5.3 and 5.5 if the rule changes them.

Row evidence: the `pokemonForms` source (1,579 rows) in `.cache/sources/` and the report [028-ids-and-schemas-report.md](../assets/028-ids-and-schemas-report.md).

## Answer

**Rule: a mix of inheritance and explicit entries.** Default form rows follow their `pokemon` row. The non-default leftovers get explicit entries. No `map` entries are generated and no suffix rule is added.

- **Inheritance (93 default rows).** A `pokemon-form` row with `is_default` true, no exact match and no entry takes its `pokemon` row's resolution through `pokemon_id`: same target, same primary flag, or the same drop and reason. The order is exact, then entry, then inheritance. Non-default rows never inherit. 13 of these rows inherit through a `pokemon` name that is already a forme ID (`mothim-plant` → `mothim`). The other 80 inherit through `pokemon` entries that ticket 029 has to write anyway for the closed `pokemon` resource (`deoxys-normal` → `deoxys`).
- **Explicit entries (54 new).** One `merge` (`xerneas-neutral` primary, `xerneas-active`, target `xerneas`), one `appearance` (`vivillon-poke-ball` → `vivillon`/`pokeball`), and 52 single-row drops: 8 ride builds, 38 Scatterbug/Spewpa patterns, 2 Mothim cloaks, 3 gender rows, `arceus-unknown`. The rows and reasons are in [the partition](../assets/040-pokemon-form-partition.md).
- **Relation to default appearances.** The 12 `appearance` entries and the Alcremie primary win over inheritance. A consistency check requires every default row resolved by exact match or entry to target its `pokemon` row's forme (a pair compares by its forme). Drops and splits are exempt.
- **Auditability.** Every entry is explicit. Inheritance reads `is_default` and `pokemon_id`, never the name. An unresolved `pokemon` row fails the build at its default form row and names the `pokemon` row. Inherited rows carry `via: 'inherit'` and `from`, and the ID diff artifact lists them. Ticket 029 adds a fixture test that pins `deoxys-normal`, `mothim-plant`, `burmy-plant` precedence, a drop pass-through, and `pyroar-female` not inheriting.
- **Counts.** Of 1,579 rows, 1,343 are default: 1,236 exact (1,230 formes, 6 Minior appearances), 14 by entry, 93 inherited. The 236 non-default rows are 120 exact (45 formes, 75 appearances), 64 by entry (62 Alcremie rows, 1 Xerneas, 1 Vivillon) and 52 drops. The forme set is spec 4.3's (@pkmn `num > 0`, minus CAP, Custom and Pokestar). A name in `cosmeticFormes` counts as an appearance even where `Dex.species.all()` also lists it as a species (37, such as `Minior-Orange`), which leaves 1,379 formes. Before this ticket, 148 rows were unresolved: 94 default and 54 non-default. Ticket 029 asserts the partition on its fresh build.
- **The "180".** The question's "180 default rows" came from the 028 report, which recorded no method, so the figure cannot be reproduced. The counts above replace it (master decision). The asset gives the method, a three-way forme-set comparison (none gives 180), and the scripts in `assets/040-scripts/`.
- **For 029.** Pokemon rows resolve before form rows in one step. The consistency check needs the seven `minior-<colour>` `pokemon` rows (`minior-red` to `minior-violet`) to target `minior`, so 029 writes `pokemon` entries for them. Implement `resolveFormRow` as a wrapper over `resolveRow`, add the 54 entries, and run the consistency check after both resources.
- **Spec.** Sections 5.3 and 5.5 are updated. Section 4.3 is unchanged. CONTEXT.md extends **Crosswalk** and adds **Default form row**.
- **Excluded.** Hand-written or generated `map` entries per row, because they would duplicate 80 `pokemon` entries in a second resource and could drift from them. A suffix rule, banned by 5.5 and 5.7. Merging PokeAPI-only variants onto a forme, because 4.3 allows only an appearance or a drop. A numeric-range drop predicate for the builds. A `note` field on entries; the Xerneas rationale lives in spec 5.5.

## Handoff

Branch `t3/pokemon-form-default-rows`, base `24f16e9`. Grilling is done (2 rounds, all recommendations accepted). The Answer, spec 5.3/5.5, CONTEXT.md and the asset `assets/040-pokemon-form-partition.md` are drafted. Council: single-mode, Claude seat (haiku). Round 1: DISAPPROVE, 7. Last round: 1. Rounds 2 to 5 remain.

Open problems, to fix in order:
1. Blocking: the 180 is not reconciled. Rerun `assets/040-scripts/a3.ts` (three forme-set variants: all `num > 0` gives 93/54 unresolved, minus CAP/Custom/Pokestar gives 94/54, standard only gives 549/115; none gives 180, and the 028 report states no method). Put that table in the asset as evidence.
2. Recount bug: `Dex.species.all()` includes some cosmetic formes as species (Minior-Orange and others), so `partition.ts` counts them as exact formes. Exclude species named in another species' `cosmeticFormes` from the forme set, rerun `partition.ts` (copy `.cache/sources` from `/home/aten/.t3/worktrees/pkdex/t3-69d3772a/.cache/sources` and run `bun install`), and fix the exact forme and exact appearance splits (default and non-default) in the asset, the Answer and spec 5.5. The 1,416 forme figure changes too.
3. Minor: relabel the asset row "Alcremie merge non-primaries 62" to "Alcremie rows: 8 non-default primaries, 54 non-primaries".
4. Minor: state that the consistency check needs 029 `pokemon` entries for owners whose `pokemon` name is not a forme ID: `minior-red` and the other six `minior-<colour>` pokemon must target `minior`.

Then run council round 2 with the changed hunks. Read first: this section, the Answer, the asset, spec 5.5.
