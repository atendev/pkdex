# Decision report: Should Z-A's Self-Destruct and Explosion carry `hpCut` 1/1?

Auto mode, grilling ticket. The user has not confirmed these choices. The main thread recommended and the grilling subagent (sonnet) accepted each one, in one round.

| # | Question | Options | Choice |
|---|---|---|---|
| 1 | Fill from the legacy table's `EffectSequence` 7 | yes; no | No. ADR 0004 calls the table an earlier game's, and it is wrong for Z-A on Volt Tackle's recoil. |
| 2 | Fill from Bulbapedia's Battle Club sentence | both moves; Explosion only; neither | Neither. It gives no amount and names one move. The subagent added that Life Orb in the same sentence shows self-inflicted damage need not be the whole HP. |
| 3 | Fill from the sources taken together | yes; no | No. The one direct statement is on an unapproved page, and approving a source is the user's decision. |
| 4 | Outcome | keep `no-source`; ship 1/1 | Keep `no-source` on both moves in both groups. No code change. |
| 5 | Follow-up ticket to approve Serebii's list | ticket; gap row | Gap row. Four manual-fill entries do the same for two moves. The row also says that approving the list would close it (subagent's addition). |

The subagent raised two checks:

- `no-source` must not read as "no cost". It does not: the limitations page says the Z-A groups hold `no-source` for every move, and absence is the "no cost" form.
- Whether both groups share a table. They do: the dump has one, so both groups get the same entries.

Evidence: [191-za-self-destruct-explosion-hp-cut](./191-za-self-destruct-explosion-hp-cut.md). No term or ADR changed.

Audit: APPROVE, round 3, single-mode Claude seat (haiku), score 8. Rounds 1 and 2 scored 7. The other two seats were skipped for quota.

- Round 1, blocking, rebutted and explained in the text: a fill equal to the top level leaves the overlay. That is the documented canonical form, and the entry itself is the Z-A evidence. The seat dropped it.
- Round 2, blocking, fixed: the text counted `EffectSequence` 7 as pointing to 1/1 although nothing states its meaning.
- Two minor wording problems on counts and units, fixed.

Four minor problems declined in round 3:

- The recoil difference does not show which table is right. ADR 0004 already takes Z-A's own table as the game's value.
- The limitations page is not quoted. The line is `docs/limitations.md:227`: "The Z-A groups hold `no-source` for every move."
- The output behind "no column is set only for these two moves" is not shown. It comes from a value count over all columns of the pinned table.
- The manual-fill effect rests on a small test. The evidence file says so.

Gates: no commit question, as the master's brief sets. No CI run (billing-blocked). `deslop` skipped, since the diff is Markdown under `.plan/` only.
