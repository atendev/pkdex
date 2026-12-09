# Decision report: Write the final gap report

Ticket 014, the map's last. Auto mode, so no user gate; the master merges. Gap report: [final-gap-report.md](./final-gap-report.md). Working notes: [014-reconciliation-notes.md](./014-reconciliation-notes.md).

## Decisions

1. **How to reconcile.** Question: how to check gap rows against the final build, when no build check does. Options: add a build check; hand-reconcile with the build report. Choice: hand-reconcile, as [Settle the gap row check](../tickets/037-gap-row-check.md) decided. Made by the main thread. Method: an offline build at `c3b1276` with the full cache, then every `no-source` field and coverage cell matched to a gap row (no orphan marker found).
2. **Which rows to drop.** Options: keep all 76 rows; drop rows that earlier tickets named as superseded. Choice: drop 8 (lines 17, 18, 31, 34, 42 to 45), all named by tickets 007 and 009. Main thread. Line 17 was the only gap row touching an `absent` mechanic cell (Gen 1 held items).
3. **Item price row.** The old row said "TM01 and Beast Ball". The build lists 138 `no-source` values (TM01 21 groups, TM02 18, 99 Poké Ball values across 12 balls). Rewritten. Main thread; a council seat caught an unclear sum (see Audit).
4. **Champions learnsets.** The old row said 23 species. The count showed 67 present formes, 50 species, with no `champions` learnset and no `borrowedFrom`: 32 formes from update 1.3.0 (23 species and 9 added formes) and 35 formes of 26 older species. Options: quote 23; quote the count. Choice: quote the count, say the cause for the 26 is untraced. Main thread.
5. **Gender mechanic row.** No mechanic key exists, so it folds into the gender ratio history row. Main thread.
6. **docs/limitations.md link.** Options: link the report from Scope; leave it. Choice: one bullet in Scope (spec 12.5 asked, ticket 034 left it). `docs:check` and `release fingerprint --check` both pass. Main thread.
7. **gaps.md.** One superseded pointer line at the top; rows stay as the research log. Main thread.

## Audit
