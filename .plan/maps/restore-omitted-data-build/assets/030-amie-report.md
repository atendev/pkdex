# Ship Pokémon-Amie data: decisions

The data shapes come from [ticket 036](../../restore-omitted-data/tickets/036-amie-shape.md) and were not reopened.

## Build decisions

All were made by the agent. The one user answer was a shell-guard "Run it" for a test edit.

| Question | Options | Choice |
| --- | --- | --- |
| Field for the 26 puff IDs | a new field, or read them from `levels` and `supreme` | `puffs` in `cooking/poke-puffs.json` |
| What `dex.amie.get(file)` takes | only its own file, or also the shared files | `pokemon-amie`, `petting`, `affection-messages`, as ticket 014 says; `refreshRows` became `gameRows` |
| Where it is built | a new pipeline step, or inside `side-features` | inside `side-features`, by `scripts/build/amie.ts` |
| Second source for Décor names | Serebii's decorations page, or none | Serebii; 15 unmatched names keep Bulbapedia's spelling and are listed |
| Second source for rating titles | none found | ship as game text; all 24 are listed |
| Doubled Deluxe Mint | ship the page's list, or change it | no second source, so the page's list ships and limitations names the doubt |
| Schema fingerprint | from the committed build manifest, or a fresh build | committed manifest, so the new file pattern is absent, as in ticket 029 |
| Test fixtures | cut by `fixtures:trim`, or add pages by hand | the five new Bulbapedia extracts and `amieChecks` were added from pages fetched 2026-12-31 |

`manifests/build-manifest.json` still needs a fresh-source build. No real-source build was run for this ticket.

## Audit

Council round 1, one seat: `claude` (claude-opus-5-6), APPROVE, score 8. Gemini was skipped (weekly quota used up) and GPT was skipped (17 Copilot credits left).

| Minor problem | What was done |
| --- | --- |
| The bag-item test compared Décor IDs with only seven Berries | Fixed: it now compares them with all 2223 items in the items fixture |
| No test read `affection-messages` through `dex.amie` | Fixed: a test reads it and checks the game filter |
| Rating titles were reported as "kept Bulbapedia's spelling" | Fixed: the findings are prefixed `Pokémon-Amie:` |

No problem was declined. No blocking problem was raised.

## Gates

Deslop ran before the audit and renamed one variable. No planning gate was skipped.
