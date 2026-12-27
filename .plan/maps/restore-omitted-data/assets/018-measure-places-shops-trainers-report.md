# Decision report: ticket 018

Auto mode. All choices by the agent.

| Question | Options | Choice |
| --- | --- | --- |
| How to measure | sample pages; read every page that uses the templates | every page, batched, so coverage is counted and not guessed |
| Who does the research | research subagents; this thread | this thread, because the launching message asked it to act as the research sub-agent |
| Size measure | per-file gzip; tarball gzip | tarred then gzip -9, as a package ships |
| Item list gift rows | count as pickups; count apart | apart, and flagged for the build |
| Champions gifts, after the council | leave as a gap; read Serebii's page | read it, as ticket 012 names it as the fill |
| Dropped shop lines claim (council: about a third of lines missed) | accept; check | checked: nested `shopitem` calls were already parsed; only 62 blocks with templates in their heading were missed, now counted |

## Audit

Council, two rounds. The GPT seat was skipped: 17 Copilot credits left.

- Round 1: claude (claude-opus-5-6) 6, gemini (gemini-4-neon) 6, both disapproved. Fixed: special encounter count, Z-A rows, X and Y shaking grass, Champions gifts, shop blocks, gap list, Paldea special levels.
- Round 2: both approved, 9, no problems.
- Declined: parsing the trainer rows that came out with no team; the findings state the undercount. Counting Game Boy era event gifts as special encounters; they belong in `Forme.events`.
