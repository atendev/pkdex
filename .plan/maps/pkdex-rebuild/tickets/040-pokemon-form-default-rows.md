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
