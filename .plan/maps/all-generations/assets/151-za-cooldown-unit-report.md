# Ticket 151 decision report: the unit of the Z-A cooldown

Research ticket, no grilling. Two research subagents (haiku) read the dump and the web. The main thread checked the key quotes against the raw pages and made the decisions.

| # | Question | Options | Choice | Made by |
|---|---|---|---|---|
| 1 | Does the za-textport dump settle the unit? | yes; no | No. `WazaRecastTime` has no unit, and no schema or English text gives one | research subagent, main thread |
| 2 | What is the unit? | seconds; frames; turns | Seconds, from a disassembly (Lusamine's gist, version 2.0.0; the pin is 2.0.2) and timed checks on Smogon | main thread |
| 3 | Can the docs name it? | yes, plainly; yes, with the source's tier; no | Yes, saying it is community analysis and not official. No value is taken from those sources | main thread |
| 4 | Speed and Drowsy rules | new field; docs note; ignore | Docs note, no field | main thread |
| 5 | Variant cooldowns | named; left open | Seconds by inference: same column of the same table | main thread |
| 6 | Docs edit in this ticket | here; follow-up task | Follow-up task. Research tickets produce decisions | main thread |
| 7 | `duration` and `range` units | extend; leave | Left unknown | main thread |

`assets/gaps.md`: the row for the three units now records the cooldown's status.

Sources cited in the plan files (a gist and Smogon) are not approved build inputs and nothing is read from them by the build. The follow-up would cite them in the shipped docs. Drop that citation if it is not wanted.

## Audit

Council in auto mode, two seats (claude, gemini; gpt skipped, Copilot credits 17). APPROVE at round 3: claude 8, gemini 9.

- Round 1: claude 6 and gemini 7, both DISAPPROVE. A missing report link, a timed-test claim read only through a summary, Drowsy wording, the community-source qualifier, unrecorded dump rows, the variant claim's citation and the gaps row's ticket. All fixed.
- Round 2: claude APPROVE 8, one wording fix made.
- Round 3: both APPROVE.
- Declined (3, claude): the variant row numbering is cited to a source file outside the diff (it is in the repo, `ZaTimingRow`); the 2.0.0 against 2.0.2 gap is stated in the web asset, not the ticket's answer; the 3 s floor's unit rests on the same gist, which states seconds.

No code changed, so no tests, typecheck or deslop were run.
