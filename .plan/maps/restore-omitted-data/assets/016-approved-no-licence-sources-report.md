# Report: whether the approved no-licence sources stay

Ticket: [016](../tickets/016-approved-no-licence-sources.md). Decided on 2026-12-27.

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| What happens to Serebii, Almar's Guides and pret | A. keep, allow new numbers; B. keep, nothing new; C. remove their data | A | user |
| How far the permission for new numbers goes | any page of the three; only what is already approved; ask for each new page | any page of the three | user |
| Which source goes first for new data | licensed source or Bulbapedia; most reliable source | licensed source or Bulbapedia | user |
| Which number ships when pret contradicts the licensed source or Bulbapedia | pret's; the licensed source's; neither | pret's, with the conflict recorded | user, after audit round 1 |
| What happens when Serebii or Almar's Guides contradicts them | report the difference for review | the licensed source's or Bulbapedia's number ships | main thread, stated to the user in the question above |
| What if a site's terms forbid the reading | stop and ask; read anyway | stop and ask | main thread, from the user's answer that terms are checked first |
| Where it is recorded | ticket only; ticket and ADR 0005 | ticket and ADR 0005, which holds every earlier approval | main thread |

Every option chosen by the user was the recommended one. The three sources stay numbers only, which the first question stated.

## Audit

Council APPROVE in round 2: claude (claude-opus-5-6) 9, gemini (gemini-4-neon) 10. gpt was skipped, with 17 Copilot credits left where the council needs more than 20.

Round 1: claude 8 approve, gemini 7 disapprove. Fixed:

- Blocking: the record did not say which number ships when pret contradicts the source that goes first. The user was asked and chose pret's.
- Blocking: the ticket wrongly said the research for tickets 001 and 005 left the three out.
- Minor: differences with Serebii and Almar's Guides are reported for review, not build failures.
- Minor: the sentence on Bulbapedia prices now covers new prices only.

No problems declined. No code changed, so no tests were run. `bun run docs:check` was not run, because this worktree has no `node_modules`.
