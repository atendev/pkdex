# Bulbapedia as a community-compiled source (ticket 119)

Branch `t3/add-bulbapedia-community-source-1`, picked up from `b1cdfb0`, 2026-12-14. No page is read and nothing is filled: the page list is empty.

## Decisions

| Question | Options | Choice | Made by |
| --- | --- | --- | --- |
| Which tier and cadence | community-compiled or curated-database | community-compiled, `manual` (volunteer wiki, CC BY-NC-SA 2.5) | ticket, implementer |
| How to read | API wikitext or scraped HTML | API only (`action=query&prop=revisions&rvslots=main`) | ticket |
| Revision field | `rvprop=content` or `ids\|content` | `ids\|content`, so each page pins a revision id | implementer |
| What is cached | wikitext or extract | the extract and revision id only, never the wikitext, like `serebii` | implementer |
| Prose guard | none or an extract check | `proseProblems` rejects strings over 40 characters, sentence breaks and markup | implementer |
| Rate | fixed sleeps or one shared chain | one throttle chain, 5 s apart, robots.txt read first and the build stops if it asks for more | implementer |
| Client name | personal or generic | `pkdex-data-build`, no personal details | ticket |
| Hand-pinned hashes | recompute NOTICE and `meta.json` or only the source manifest hash | only `sourceManifest.sha256`; a rebuilt `meta.json` could not be reproduced offline (old hash `d5c59c13…` did not match), and the NOTICE hash was already stale, so CI/release refreshes them | implementer |
| Cross-check rule | per fill | stated in ADR 0005: a filled field is checked against a higher tier, and a value with none says so in its report | ticket |

## Audit

- Round 1: claude 8 APPROVE, gemini 8 APPROVE. Problems: stale `## Handoff` in the ticket (fixed by this commit), `rvprop` deviation (noted above), test evidence (shown in the ticket), stray diff files (deleted), ADR out-of-scope wording (declined: the line reads "other than Bulbapedia through its API"), `robotsRules` group handling (fixed).
- Fix: consecutive `User-agent` lines form one group, and an empty `Crawl-delay:` is ignored; three new test cases.
- Round 2: claude 9, gemini 9, no problems. Gpt seat skipped (Copilot credits 18, under the 20 floor).
- Minor problems declined: 1 (ADR wording).

## Left for the master

- `manifests/build-manifest.json` file hashes for `NOTICE` and `meta.json` need a CI or release build to refresh.
- No CI run was started and nothing merged.
