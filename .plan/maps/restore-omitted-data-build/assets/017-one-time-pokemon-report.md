# Ship one-time Pokémon and event gifts: decision report

Auto mode. Every choice below was made by the agent while building and audited by the council. None reopens ticket 012.

## Decisions

| Question | Options | Choice |
| --- | --- | --- |
| Sword and Shield rows that list weathers | drop all; keep all; keep those with fixed IVs or moves | Keep those with fixed IVs or moves. PKHeX has no respawn flag, so this is pkdex's rule, stated in `docs/limitations.md`. |
| Roaming Pokémon, and the Galarian birds that cross areas | ship PKHeX's one route; ship no location | No `location`. |
| Dream World event promotions | one-time rows; `Forme.events`; drop | `Forme.events`. |
| Level of a Champions gift (Champions has no levels) | make `FormeEvent.level` optional (breaking); 50 | 50, the level Champions battles every Pokémon at, stated in the field docs. |
| PKHeX events with no fixed moves | drop; ship `moves: []` | Ship, documented. |
| Rows with a level range, Dream World move choices, always-shiny, alpha | add fields; omit | Omit. Ticket 012's shape has no field for them. |
| Trades that take either of two species | pick one; no `asksFor` | No `asksFor`. |
| Location join table | read names at build; generate once and check in | Checked in, numbers and ids only. An unjoined number ships no `location`. |
| Champions gifts where Bulbapedia and Serebii differ | per ticket 012 | Bulbapedia's value ships. |
| Two Shadow rows for one game | keep one; one row for each set of level, gauge and moves | As ticket 012 says. `schemaVersion` is not bumped. |

## Audit

Council in single mode: the claude seat only (opus). Gemini and GPT were skipped for low quota. Approved in round 4 with 9 of 10.

| Round | Blocking problem found | Fix |
| --- | --- | --- |
| 1 | Roaming Pokémon shipped with one route as their place | no location |
| 2 | All weather rows dropped, including one-time legendaries | keep fixed-IV rows |
| 3 | Grapploct, Beartic, Abomasnow still dropped; Galarian birds given one place | keep fixed-move rows; no location for the birds |

Minor problems declined: unknown shininess, form and ball of a gift only Serebii lists are documented, not changed in code. The current data has no such gift.

## What was not verified

- Whether the kept and dropped Sword and Shield weather rows match in-game respawning.
- The location join table was checked by sample only.
- `manifests/` were not rebuilt from fresh sources. Only the three new source records are committed. PokeAPI's flavor text has changed upstream and would change 5 golden records.
- With a built `data/`, `tests/client/pack.test.ts` fails because `INDEXED_TYPES` lacks `special`, and a sprite test expects a `home` sprite the cache lacks. Neither comes from this ticket.
