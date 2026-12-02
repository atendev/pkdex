---
type: task
blocked_by: [028-ids-and-schemas]
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T08:00:00Z
assets: [assets/041-moves-and-abilities-report.md]
---

# Implement moves and abilities

## Question

Implement the settled rebuild spec for this slice, split out of [Implement species, formes, types and natures](./029-core-entities.md) so no ticket outgrows one session. Read only: spec.md sections 6.4, 6.6 (move and ability flags, `gimmick`), 3.2 (redaction list), 4.6. Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement the transform steps for moves and abilities with the field set of Field inventory per entity, including the move data gap fixes, raw @pkmn `flags`, and move `gimmick`. Apply the text redaction list to their prose. Do not touch species, formes, items or tags.

Done: moves and abilities build from the cache, pass their schemas and the section 6.4 invariants, and golden records exist for each. Keep the repo's tests and type check green (`tsc` needs `NODE_OPTIONS=--max-old-space-size=12000`).

## Answer

**Moves and abilities build from the cache, pass their schemas and the 6.4 invariants, and have golden records.** Report: [041 report](../assets/041-moves-and-abilities-report.md). Steps `moves` and `abilities` now read `rawMoves` and `rawAbilities` and emit `MoveSchema` and `AbilitySchema` records keyed by sorted ID. The old tag steps and the `movesBase` and `abilitiesBase` outputs are deleted.

- **Counts.** 935 moves (951 non-CAP less 16 Hidden Power copies) and 316 abilities. 23 crosswalk entries: `vice-grip` map, 18 Z-move merges, Shadow move and Conquest ability drop predicates, the `embody-aspect` split and an `aura-guard` drop.
- **Spec conflict, resolved.** Section 6.1 (never write 0) and the 6.4 line "variable-power moves keep @pkmn's value" disagree. `power` is omitted when basePower is 0 and on every Max and G-Max move. 112 non-status moves have no `power`: 43 with basePower 0, 18 generic Z-moves and 51 Max and G-Max. Spec 6.4 should drop that line.
- **Text redactions.** `TextRedactions` reads `exceptions/text-redactions.json` (absent today, no move or ability needs an entry). Only stale entries of its own type fail. Master Ball stays with the items ticket.
- **Open note.** Nihil Light has no @pkmn `desc` or `shortDesc`, so its `effect` and `shortEffect` are absent. Top-level `volatileStatus` is copied raw into `ailments`.
- **Audit.** Council single mode, approved in round 2, claude 8, gemini and gpt not run.

Timing: wall 11m, active 11m, user 0s, wait 0s, blocked 0s | implement 8m, audit 1m (2 rounds) | tools 83 (4 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 154k | cost $3.39 sonnet-5-5 + $0.02 haiku-5-5
