# Decision report: Write the final gap report

Ticket 014, the map's last. Auto mode, so no user gate; the master merges. Gap report: [final-gap-report.md](./final-gap-report.md). Working notes: [014-reconciliation-notes.md](./014-reconciliation-notes.md).

## Decisions

1. **How to reconcile.** Question: how to check gap rows against the final build, when no build check does. Options: add a build check; hand-reconcile with the build report. Choice: hand-reconcile, as [Settle the gap row check](../tickets/037-gap-row-check.md) decided. Made by the main thread. Method: an offline build at `c3b1276` with the full cache, then every `no-source` field and coverage cell matched to a gap row (no orphan marker found).
2. **Which rows to drop.** Options: keep all 76 rows; drop rows that earlier tickets named as superseded. Choice: drop 8 (lines 17, 18, 31, 34, 42 to 45): ticket 007 named lines 18, 34 and 42 to 45; ticket 009 named lines 17 and 31. Main thread. Line 17 was the only gap row touching an `absent` mechanic cell (Gen 1 held items).
3. **Item price row.** The old row said "TM01 and Beast Ball". The build lists 138 `no-source` values (TM01 21 groups, TM02 18, 99 Poké Ball values across 12 balls). Rewritten. Main thread; a council seat caught an unclear sum (see Audit).
4. **Champions learnsets.** The old row said 23 species. The count showed 67 present formes, 50 species, with no `champions` learnset and no `borrowedFrom`: 32 formes from update 1.3.0 (the 23 species' own formes plus 9 added formes of those species and of Greninja) and 35 formes of 26 older species; 23 + 26 + Greninja = 50 species. Options: quote 23; quote the count. Choice: quote the count, say the cause for the 26 is untraced. Main thread.
5. **Gender mechanic row.** No mechanic key exists, so it folds into the gender ratio history row. Main thread.
6. **docs/limitations.md link.** Options: link the report from Scope; leave it. Choice: one bullet in Scope (spec 12.5 asked, ticket 034 left it). `docs:check` and `release fingerprint --check` both pass. Main thread.
7. **gaps.md.** One superseded pointer line at the top; rows stay as the research log. Main thread.

## Audit

Council: full mode, rounds 1 to 4 of 5, gemini `antigravity` `gemini-4-neon`, gpt `acpRegistry_github_copilot`, claude haiku. Final verdict APPROVE in round 4 (claude 8, gemini 9, gpt 9).

- Round 1: claude 6, gemini 7, gpt 7, all DISAPPROVE. Fixed: item price sum (21 + 18 + 99 = 138), the Champions 67-forme evidence file, a reason for each of the eight dropped rows, off-by-two line numbers, seven minor wording and count items.
- Round 2: claude 7, gemini 8 APPROVE, gpt 7 DISAPPROVE. Fixed: closing-source status for the four items' effect text and the single-record item fields (gpt, blocking); the BDSP 150 vs 99 lead sentence, egg groups tied to reconciliation row 55, held item games vs version groups, Champions 90 wording (claude); the ticket citations for dropped rows and the full 23-group item price list (gemini).
- Round 3: claude 6, gemini 9 APPROVE, gpt 7. gpt blocked on rows 42 to 45 citing ticket 007 instead of 002: rebutted with ticket 007 line 95, which names rows 18, 34, 42 to 45 (ticket 002 only added rows 43 to 45), and the report row now says so. claude blocked on 23 + 26 = 49: rebutted, the 50th species is Greninja (scan file), now spelled out.
- Round 4: claude 8 APPROVE, gemini 9 APPROVE, gpt 9 APPROVE.
- Declined minors (1): claude round 4 said decision 4 wrongly places latias, latios, heatran and tatsugiri among the 23 update species. They are in the 23 (ticket 080 list, report line 119); the scan file's line 3 says so too. Fixed minor: the price row now says the per-group list covers all 138 values.
- Declined earlier: claude round 1 minor 4 (breeding row wording, no real conflict).

Checks at the final state: `bun test` 1207 pass, 0 fail, 11 skip; `tsc` typecheck and build typecheck clean; `docs:check` and `release fingerprint --check` pass.
