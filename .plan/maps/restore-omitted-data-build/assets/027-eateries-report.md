# Ship restaurant, café and stall food: decisions

Auto mode. "Agent" means the implementing agent decided it.

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| File shape and lookup | one list; `{versionGroups, ...}` per file | each file is `{versionGroups, ...}` and a view returns it whole or `undefined`, as cooking does | agent |
| Numbers no table holds | scrape; hand-write | restaurants, juices, strengths, rules, malasadas and prices are written by hand with page revisions | agent |
| Treasure Eatery, cafeteria, Fried Noodle Stand have no location table | leave out branches; one branch each | one branch each: Medali, `blueberry-academy`, Kitakami Hall | agent |
| Missing Meal Power levels | assume 1; Serebii or marker | Serebii for three; Quesadilla's Teensy level is `no-source` | ticket 037 |
| Where Serebii differs | ship Serebii; ship Bulbapedia and record | Bulbapedia ships, recorded under a new conflict kind `eatery` (4 dishes' powers, Café Gallant's Sparkling Water, Sushi High Roller access) | ticket 037, agent |
| Café menu rows only one source has | fail; report | reported by the build and listed in limitations | agent |
| Spellings | follow Serebii; keep | "Robstaryu" becomes "Robustaryu"; "Dabutante" and "Clamperl Grey Tea" stay | ticket 037, agent |
| Alola daily bonus and bean reward games | marker; both Alola groups | both, confirmed by the items' pages; a marker if a page stops saying so | agent |
| How to test "not an Item or Shop record" | compare IDs; check the step's outputs | the step's outputs, because `Potato Tortilla` is both a dish and a sandwich ingredient item | agent |
| Berry colors against Pokéblocks' | copy; keep apart and report | kept apart, mismatches reported | ticket 037 |

## Audit

Council, claude seat only (`claude-opus-5-6`). Gemini was skipped with 7% of its 5-hour quota left, and GPT with 17 Copilot credits left.

- Round 1: DISAPPROVE, 7. Fixed: the missing Item/Shop test; the sandwich piece gap in limitations; "four" Serebii levels that are three; the pointer to Trainer records; levels now compared with Serebii.
- Round 2: APPROVE, 9. One minor note: it could not run `docs:check` without `dist/`; it was run after building `dist/` and passes.

No minor problem was declined.

## Not checked

- No build from fresh sources: `manifests/source-manifest.json` got the `eateryChecks` entry by hand and the Bulbapedia page hashes are not refreshed, so `manifests/` still need a fresh-source build, as earlier tickets noted.
- The new data's size in a real pack was not measured. The five files are about 51 kB unpacked and 10 kB compressed.
