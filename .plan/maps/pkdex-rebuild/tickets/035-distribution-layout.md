---
type: task
blocked_by: [034-validation-gate-and-tests]
claimed_by: wfm-pkdex-rebuild-master-1796212438
claimed_at: 2026-12-02T13:10:00Z
assets: []
---

# Implement the distribution layout and notices

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md sections 13, 3.1, 3.2 (notices). Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Write the `data/` tree per section 13.2 (per-entity files, `index.json` per type, precomputed indexes, `machines.json`, `renames.json` empty), minified encoding, the 1 MB per-file and 100 MB tree limits as build errors, root NOTICE and LICENSE-DATA copied into `data/` and checked byte-equal, license field `MIT AND BSD-3-Clause`, and take `data/` out of git (gitignore, keep the build manifest committed).

Done: a fresh build writes the layout, budgets are enforced, notices are byte-equal, and `npm pack --dry-run` lists the right files. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.

## Carried over from earlier tickets

- Shard `locationAreas` (24.7 MB) and the forme-encounters output (29.8 MB) so every file stays under 1 MB (033).
- The item total is 2,236, not 2,241 (042). Check any budget figure against it.
- Sprite file encoding is still open (spec 19.2 G2), shared with 032.
