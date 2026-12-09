# Decision report: add the six sub-mod absent entries

Ticket: [Add the six sub-mod absent entries](../tickets/083-add-submod-absent-entries.md). Run on 2026-12-08, auto mode. Task ticket.

## What changed

- `exceptions/presence-unknown.json` has six new `absent` entries: Deoxys Attack, Defense and Speed in Ruby-Sapphire, Deoxys Speed in FireRed-LeafGreen, Keldeo-Resolute in Black-White and Totem Togedemaru in Sun-Moon.
- `tests/presence/build.test.ts` has a golden case for each of the four groups.

## Decisions

| Question | Options | Choice | By |
|---|---|---|---|
| Copy the proposed reasons word for word? | copy all six, rewrite the two PKHeX ones | The four Deoxys reasons are verbatim. Keldeo and Togedemaru now carry full file paths and lines, as the ticket asks. | implementer |
| Cite the B2W2 record size too? | omit, cite | Cite `PersonalInfo5B2W2.cs:11` (`0x4C`). The comparison byte cannot be read with the Black-White record size of `0x3C`. | implementer |
| What should the golden cases assert for the plain forme? | `present` list only, full cell | Full cell. Deoxys in Ruby-Sapphire and FireRed-LeafGreen and Keldeo in Black-White carry the sources' own `unobtainable` mark. | implementer |
| Commit the manifests the build rewrote? | commit, revert | Revert. Their diff covers earlier tickets' output as well as this one. | implementer |

## Checks

- The four new golden cases failed before the entries were added.
- Full suite: 1164 pass, 11 skip, 0 fail. Typecheck, release fingerprint `--check` and `docs:check` pass.
- Full offline build: 0 errors, 92 cache hits, 0 fetched, on ticket 078's `.cache/real` source cache. The six formes are out of their groups' rosters.
- A first build on 078's other cache directory (`.cache/sources`) failed with 48 errors, with and without the six entries, with the same presence errors. That cache is not the one 078's passing build used.
- PKHeX `cd20cbed`: the `SIZE` and `FormCount` lines match, and the form counts read 1 (`personal_bw` 647), 2 (`personal_b2w2` 647), 1 (`personal_sm` 777) and 2 (`personal_uu` 777).
- pret/pokeruby and pret/pokefirered: the cited line ranges match at the pinned commits. The statement that `src` holds no other Deoxys stat table or forme code rests on ticket 078's research.

## Audit

Council APPROVE in round 1: claude 8, gemini 10, gpt 10. One minor problem (claude seat): the pret line citations were not re-read in this run. They were checked after the round and match, so nothing changed. No problems declined.
