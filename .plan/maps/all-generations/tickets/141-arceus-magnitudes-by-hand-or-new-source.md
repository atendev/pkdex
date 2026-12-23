---
type: grilling
blocked_by: []
claimed_by: wfm-all-generations-master-1798013448
assets: [../assets/141-arceus-magnitudes-by-hand-or-new-source-report.md, ../assets/132-arceus-effect-magnitudes-pkhex-report.md]
---

# Fill Arceus effect magnitudes and chances by hand, or approve a new source?

## Question

[Source Arceus effect magnitudes and secondary-effect chances from PKHeX's move table](./132-arceus-effect-magnitudes-pkhex.md) found that PKHeX's `MoveInfo8a` holds only PP and dummied-move bits, so no `no-source` marker was filled. Stat stage magnitudes, drain, recoil and heal fractions, and secondary-effect chances stay `no-source`. Should they be filled by hand from a page the user reads, should a new source be approved, or should they stay `no-source`?

## Answer

None of the three. The two sources already approved hold the numbers in their per-move pages, which ticket 121 did not read, so a build ticket fills them with no new approval and no hand filling. Counts and evidence are in [the report](../assets/141-arceus-magnitudes-by-hand-or-new-source-report.md).

Rules for the build ticket:

- **Source.** Bulbapedia's `LegendsMove` block on each of the 177 move pages, through the API, gives the Standard value. Serebii's 153 approved per-move pages are the check. A different Serebii number makes the field `no-source`; no number, or no approved page, lets Bulbapedia's ship alone, marked as such in the report and limitations. Read no other Serebii page.
- **Ticket 121's gates stay.** The type and category gate, and the rule that the two list pages must not disagree, still apply. One widening: on a status-category move whose list sentence ticket 121 could not turn into an effect (such as Poison Powder or Swords Dance), the block fills the effect it states, unless an approved Serebii page names another one. The report lists these moves.
- **Chance.** A row takes the Chance parameter, or `Burn` on Magma Storm (100%, which is a certain row). Infernal Parade's block names no status, so take burn from the ticket 121 reading. Fail on a parameter name the parser does not know. A row with no `chance` means certain, so the build writes one only where there is no Chance parameter and the description has no "may". Any mismatch leaves that field `no-source`: `statChanges` of Psychic, Psyshield Bash and Springtide Storm, `ailments` of Sandsear Storm.
- **Stat stages.** +1 or -1, on `atk` and `spa` for offensive stats and on `def` and `spd` for defensive stats, from Bulbapedia's `Stat modifier` page (revision 4687649). Action speed, obscured and primed are no stat change.
- **Fractions.** `drain` and `recoil` are shares of damage dealt, `heal` of maximum HP. Use the fraction form the shipped data uses (33% is `[33, 100]`). Rest's `heal`, Head Smash's `recoil` and Draining Kiss's `drain` conflict and stay `no-source`. The veto compares numbers; Serebii's "damage inflicted" on Recover and Soft-Boiled, two status moves, is a page error and no conflict.
- **No `recoil`** for Self-Destruct, Struggle, Steel Beam and Chloroblast, whose cost is a share of maximum HP. Document the numbers.
- **`no-source`, not expressible:** `ailments` of Tri Attack and Dire Claw (one chance shared by several statuses), `statChanges` of Mystical Power, Springtide Storm and Power Shift.
- **Two blocks.** Roar of Time, Spacial Rend and Shadow Force have a second block for the Origin Forme. Read the first.
- **Extract.** Keep all three styles' numbers and the turns, numbers and short names only.

Excluded: hand filling (over 80 values with no repeatable check, and the map leaves that file to the user), a new source (not needed), and leaving the gap.

For the user: this was decided in auto mode, and it uses the 153 Serebii pages, approved for the crit ratio, as a check on other numbers and on the status or stat an effect names. Say so if that goes past the approval. 22 moves with a parameter, mostly new in Legends: Arceus, have no approved Serebii page. Extending the ticket 114 approval to them would give those values a second check.

Surfaced: a build ticket for the fill, and a decision on style chances, turns and HP costs.

## Handoff

Branch `t3/arceus-effect-magnitudes-chances`, work at 333f20e. The answer above is a draft until the council approves.

**Done:** research, grilling (one round, all accepted), answer, report, gap row, ADR 0005 note, audit rounds 1 to 3. Last round: 3. Rounds 4 and 5 remain.

**Council (two-seat, gpt skipped, Copilot credits 17):** gemini APPROVE 9 in round 3, stale after the fixes since. claude DISAPPROVE 6 in round 3:

1. blocking: the scope paragraph did not cover reading Serebii's status and stat names. Fixed in the report and the ticket.
2. minor: Baby-Doll Eyes was left out of the stat count. Fixed, now 8 of 8 with Dark Void.
3. minor: Bulbapedia alone ships for four status moves. To decline: decision 11, disclosed.

Declined in round 2: three unapproved Serebii pages read by mistake (disclosed, feed no value).

**Left, in order:**

1. Round 4 with both seats on the changed hunks. Evidence files: `/tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-739b4b00-2f2fb3190417be61/ae47ce46-ca1a-4efd-b018-578201d1eae6/scratchpad/` (`lm.txt`, `compare.txt`, `may.txt`, `status.txt`, `statmod.txt`; brief to adapt: `b3.txt`).
2. Replace `AUDIT_PLACEHOLDER` in the report with the rounds and declined problems, and add a Council line to the answer.
3. Delete this section, run the timing close, commit, push, open the PR against `wayfinder/all-generations-master` if the repo uses PRs, return DONE. No Co-Authored-By line.

**Surfaced tickets to return:**

- Fill Legends: Arceus effect numbers from the per-move pages | task | this ticket
- Should Arceus styles carry effect chances and turns, and moves an HP cost? | grilling | the fill ticket

**Read first:** this file and the report.
