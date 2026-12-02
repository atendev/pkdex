---
type: task
blocked_by: [009-tag-sources, 016-copyrighted-content, 018-item-data-scope, 019-public-docs-set, 020-pokedex-coverage, 022-item-tags]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T14:55:00Z
assets: []
---

# Assemble the rebuild spec

## Question

Write `spec.md` in this map's folder, the map's destination. It gathers every resolved ticket's Answer into one implementation-ready spec covering the data model, ID scheme, sources, pipeline, validation, distribution, client API and release policy. It cites each ticket and invents no new decisions. Any contradiction between Answers found while assembling becomes a new ticket instead of being settled in the spec.

## Handoff

Branch `t3/assemble-rebuild-spec-auto-2` (pushed), from `c81f422`. Master merges; the branch never merges itself. Audit rounds used: 2 (single-mode, Claude seat, haiku). Last verdicts: round 1 DISAPPROVE 5, round 2 DISAPPROVE 5. Gemini and GPT seats: `-`.

**Done:** spec.md is complete, sections 1-19 (3.2, 13 to 19 written this thread, unslopped). Round 1 and 2 fixes applied. Last commit holds the round 2 fixes.

**Left, in order:**
1. Round 3 audit (round 3 of 5). Re-check hunks from the last commit (`git diff HEAD~1 -- spec.md`) plus section 19. Seat evidence files go in `.cache/` (gitignored); `.cache/audit-021-r1.md` and `r2.md` show the format. Raise the seat's brief with the ledger below.
2. Write `assets/021-assemble-rebuild-spec-report.md` (unslop it): decisions (what each section drew from, the renames to `num` and `introducedIn`, C1, C2, G1-G3, supersession table), audit rounds, declined minors.
3. Push. Run the timing close (`python3 -I ~/.claude/skills/wayfinder-runner/wf-time.py close --slug pkdex-rebuild --ticket 021 --name 'Assemble the rebuild spec' --ticket-file .plan/maps/pkdex-rebuild/tickets/021-assemble-rebuild-spec.md`), write the resolution into the ticket (delete this Handoff), commit, push, return DONE.

**Ledger (open from round 2):**
- Renames table (006 vs 015): was fixed as C2, a tension, ticketed as `renames-table-timing` (grilling). Seat wanted it ticketed, so this should clear.
- G2 wording fixed. Section 17 now cites 022. 2,241 items: rebutted, it is in the 018 Answer (Coverage paragraph).

**Surfaced tickets for the report:**
- `023-default-appearance-identity` | grilling | none (C1, master adds it)
- `prevo-egg-move-resolution` | grilling | none (G1, 007 handed it to 008, neither defined it)
- `renames-table-timing` | grilling | none (C2)

**Read first:** spec.md sections 19 and 16.2, this ticket.
