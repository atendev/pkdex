# Decision report: Ship game descriptions for moves, abilities and items

## Decisions

All were decided in auto mode.

| Question | Options | Choice |
| --- | --- | --- |
| Where do Bulbapedia page titles come from? | Guess at build time; checked-in table | Table `tables/description-pages.json`, only pages that fill a gap |
| One cell holds a text per game, marked `{{sup}}` | Skip; split | Split by game |
| Pages the parser cannot read (some Mega Stones, Leaf Letters, Dragon Cheer, Solid Rock) | Widen the parser now; list as gaps | List as gaps (follow-up ticket surfaced) |
| "causes to appear" text with a missing name | Ship; drop | Drop |
| Where do the gap counts come from? | Hand-written; generated table | `scripts/docs/flavorTextGaps.ts` writes `tables/flavor-text-gaps.json` from a build |
| Commit `manifests/`? | Yes; no | No: the local source cache is partly stale or trimmed, so it would move pins back |
| `lapoke-ball` gap: use the generic Poké Ball page? | Yes; no | No: it describes another item |

## Audit

Council, three rounds. Seats: claude (claude-opus-5-6), gemini (gemini-4-neon). gpt skipped: 17 Copilot credits left.

| Round | claude | gemini |
| --- | --- | --- |
| 1 | disapprove 7 | disapprove 7 |
| 2 | disapprove 7 | approve 10 |
| 3 | approve 9 | approve 9 |

Fixed: `LICENSE-DATA` not updated (blocking, both); PSN and PRZ Cure Berry pages missed (blocking); six more item pages missed; zero-width spaces in three texts; schema text did not name Bulbapedia. Declined: none.

## Open points

- The committed `manifests/` lack the new PokeAPI queries and Bulbapedia pages. A build with fresh sources has to write them before the release.
- Ticket 008 expected 11 "other items" with no text. The build shows 8.
- The council's page search tried record names, "(item)", "(move)" and names without spaces or hyphens. A page under any other title would be missed.
