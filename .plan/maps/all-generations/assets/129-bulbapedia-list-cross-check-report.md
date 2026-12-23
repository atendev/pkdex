# Decision report: ticket 129

| Question | Options | Choice | Made by |
| --- | --- | --- | --- |
| How to read the pages | the build's requester or a new fetcher | `createRequester`, five pages, nothing added to `BULBAPEDIA_PAGES` | implementer |
| What "shipped" means | release data or a fresh build | build step output at `a57a221`; the full build fails on the local cache | implementer |
| Which higher tier for Z-A | PKHeX `personal_za` or za-textport | za-textport's personal table, already pinned, which holds all four fields | implementer |
| Fill anything | fill or ticket | ticket only, as the question says | ticket |
| Who runs the research | subagent or this thread | this thread, which the master named as the research sub-agent | master |

## Limits of the check

- Species records only. Forme rows on the pages were read by eye, not compared by script.
- The first build was stopped after about 20 minutes because it looked hung. It was fetching Serebii, so some Serebii pages were requested twice.

## Audit

Round 1, claude seat: 6, DISAPPROVE. Fixed: Shadow catch rate rows added to the table, Mega Dimension and no-source answer spelled out, Generation 2 gender compared, the Shadow source and the build baseline explained. Declined: the Serebii requests (the normal build fetches it), per-row Mega proof (the two names are given).
