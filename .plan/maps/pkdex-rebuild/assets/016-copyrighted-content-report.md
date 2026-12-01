# 016 Copyrighted content: decision report

Ticket: [Copyrighted content and notices](../tickets/016-copyrighted-content.md). Mode: auto, as a wayfinder-master child. The main thread wrote the questions and recommendations. A Sonnet grilling subagent answered them for the owner in two rounds ([log](016-copyrighted-content-grilling.md)). A single-mode council audited the result (Claude seat only, on Haiku). The Gemini and GPT seats did not run. This is not legal advice.

Gates skipped under the runner's confirmation override: the owner interview, since the grilling subagent answered instead, and the commit question, since the master's brief says to commit every time. CI was not run, per the brief.

## Decisions

Each entry gives the question, the options, the choice and who made it.

1. **Do Pokédex entries ship?** Options: the core tree with a disclaimer, an opt-in companion package, opt-in files in the same package, or drop them. **Choice: drop.** `flavorText` leaves the species fields set by the Field inventory. Consumers fetch PokeAPI `pokemon-species/{sourceIds.pokeapi}`. Why: it is the largest copyrighted payload and a straight copy, and an npm takedown would pull whole versions, code included. Opt-in files are still in the tarball. A companion package keeps the exposure and adds a second package. Recommended by the main thread, accepted by the grilling subagent.
2. **Text rule.** Options: a rule by source, the same rule plus an exact-match check against PokeAPI flavor text, or dropping all prose. **Choice: the source rule.** Game text is never the source of a field. Upstream prose (@pkmn `desc`/`shortDesc`, PokeAPI effect entries) ships as the upstream ships it. Labels ship under the trademark notice. The exact-match check was rejected because it fetches text pkdex never ships and misses near-verbatim strings. Main thread, accepted by the subagent. In audit round 2 the council seat pointed out that "game text never ships" was not true, because some upstream strings copy game text. The rule now promises only that no field comes from game text, and it says those copies ship at risk.
3. **Does species `category` (genus) ship?** Options: ship it as a label, or drop it. **Choice: ship it as a label.** In audit round 1 the council seat found that the first "Game text" definition also covered the genus. The fix limits Game text to descriptive passages and gives the label reason (short phrases, 37 CFR 202.1(a)). Main thread, accepted by the subagent, refined after the audit.
4. **Removing one string on complaint.** Options: a per-record provenance flag, a checked-in text redaction list, or hand edits. **Choice: the redaction list** (entity type, ID, field, reason, date). The field becomes absent through the Field inventory's exception rule, and a stale entry fails the build. Pipeline and validation owns the file format. Main thread, accepted by the subagent, which added the reason and date requirement. After audit round 3, copies of game text found by review also get entries. The list starts with the @pkmn Master Ball `desc`, which is redacted on the 003 asset's evidence.
5. **License for pkdex's own data work.** Options: MIT, CC0, CC-BY-4.0, ODbL. **Choice: MIT.** Main thread, accepted.
6. **`package.json` `license`.** Options: "MIT", "MIT AND BSD-3-Clause", "SEE LICENSE IN NOTICE". **Choice: "MIT AND BSD-3-Clause".** It is accurate SPDX, scanners can read it, and it no longer labels all data MIT. Main thread, accepted. The subagent confirmed that BSD-3 PokeAPI data does ship.
7. **Notice files.** Options: root `LICENSE`, `NOTICE` and `LICENSE-DATA` copied into `data/` with a byte-equality build check, or a `licenses/` folder. **Choice: root files plus copies**, with `NOTICE` and `LICENSE-DATA` added to `files`. `LICENSE-DATA` holds pkdex's MIT terms followed by the upstream texts, with copyright lines copied exactly. Main thread, accepted. The subagent added the exact-copy rule.
8. **NOTICE text.** Based on the 003 draft, without the Bulbapedia line (001 dropped Bulbapedia) and without the Pokédex-entry line. It adds a line on upstream text that copies game text. The ownership sentence says "belong to", with a separate trademark line, because names are trademarks, not copyrighted works. Main thread, with wording changes from the subagent.
9. **README.** A "License and legal" section replaces the bare "MIT" and names NOTICE as the authoritative text. Main thread, accepted. The subagent added the authoritative-text line.
10. **LICENSE holder.** Options: NateDev, aten.dev, atendev, or a legal name. **Choice: "aten.dev", 2026**, to match the `package.json` author. Git history is not rewritten. The 003 answer called this the owner's call. In round 1 the council seat flagged that a subagent made it. It stays an auto-mode decision. **Owner: please confirm or replace the name.** Changing it needs no spec change.
11. **Rights requests.** Options: no policy, or a documented one. **Choice: documented.** A rights holder opens a GitHub issue or uses the `package.json` author email. pkdex acts promptly, with no fixed deadline, removes the content in a patch, and runs `npm deprecate` on affected versions with no unpublish. Main thread, accepted. The subagent added the route that needs no GitHub account.
12. **Commercial rule.** **Choice:** pkdex never charges for data and runs no hosted API. Main thread, accepted.
13. **Published 0.1.x versions.** Options: no step now, or proactive deprecation. **Choice: no step now.** 0.2.0 drops the field. A 0.1.x version is deprecated only when a notice names it. Main thread, accepted.
14. **Vocabulary.** CONTEXT.md gains Game text, Upstream prose, Label, Text redaction and Notice files. The subagent proposed refinements, and the main thread added Label and Notice files.

## Assumptions for parallel tickets

- Item data scope: item prose is upstream prose, never PokeAPI item `flavor_text_entries`. Item names are labels. The redaction list covers item prose.
- Tag sources: tags are structured values, never prose, and need only the NOTICE credit for their source.
- Public docs set: it carries the README section, and its schema docs say a redaction may remove `effect`/`shortEffect`.

## Audit

The council ran in single mode: one Claude seat on Haiku, and the Gemini and GPT seats skipped (`-`). It approved in round 5 of 5 with a score of 8.

| Round | Verdict | Score | Findings and handling |
|---|---|---|---|
| 1 | DISAPPROVE | 6 | The report link pointed at a file that didn't exist yet (rebutted: step 5 writes the report after approval, and it is committed with the Answer). The holder was chosen by a subagent (marked pending owner confirmation). The genus conflicted with the Game text definition (fixed: labels excluded). Three minor findings: the email is in `package.json:5-8`, the Master Ball claim is cited to 003 line 12, and the year ranges come from 003 lines 29 and 78 |
| 2 | DISAPPROVE | 6 | "Game text never ships" was false because upstream prose copies some of it (fixed: the rule now covers field sources, and the residue ships at risk). The holder still read as settled (fixed) |
| 3 | DISAPPROVE | 7 | The at-risk shipping wasn't recorded in the grilling log (rebutted with the transcript, and the log now quotes Q2 (a) in full). "No reliable way to find them" was overstated (fixed: known copies are redacted). The log's Q8 row was fixed |
| 4 | DISAPPROVE | 7 | The seat thought the Q2 clause had been added after the fact (rebutted: the subagent transcript has it word for word, and the log records the expansion). The NOTICE contradicted the redaction (fixed). The Master Ball redaction was left to implementation (fixed: now decided) |
| 5 | APPROVE | 8 | Two minor findings, both declined |

Minor problems declined:
- The 37 CFR 202.1(a) point about labels is a legal conclusion. Declined because the Answer already says it is not legal advice, and 003 lists copyrightability as an open point. The owner should read it as a working assumption.
- The report wasn't in the reviewed diff. Declined because the report is committed in the same commit as the Answer.

## For the owner

- Confirm or replace "aten.dev" as the LICENSE and NOTICE holder.
- Field inventory (017) still lists `flavorText`. The master should note in the map that this ticket removed it.
