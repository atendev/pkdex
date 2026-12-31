# Ship Battle Café, Buffet and Food Court rewards: decisions

Auto mode. "Agent" means the implementing agent decided it. Shapes and values are those of [ticket 039 of the decision map](../../restore-omitted-data/tickets/039-cafe-buffet-rewards-shape.md).

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| Ticket 039 words its own marker notes, and the gate allows only the fixed note of a code | use the fixed notes; let the gate accept a worded note at these places | the gate accepts them at seven named places (`OWN_NOTE_PLACES`), so 039's notes ship as written | agent |
| The buffet's dish names and lines have no second source (Serebii's buffet page has neither) | ship them; apply 039's rule | 039's rule: nine names are markers that quote Bulbapedia, and the thirteen lines are left out. The check stays, so a line ships if Serebii ever has it | ticket 039 |
| Meal names, prices and turns | trust Bulbapedia; check | checked against Serebii's food court page; all three agree | agent |
| Café reward lists | hand-record the two conflicts only; read Serebii's town pages | read the three town pages, so the build fails on an unrecorded extra and on a stale record | agent |
| Numbers no table holds | hand-write; parse prose | fees, turns, rules, conditions and the queen are written by hand with page revisions | agent |
| Where the code lives | grow `build/eateries.ts`; new modules | `build/eateryRewards.ts` and `history/bulbapediaEateryRewards.ts` | agent |

## Audit

Council, claude seat only (`claude-opus-5-6`): APPROVE, 9, round 1 of 5. Gemini was skipped with its weekly quota used up, and GPT with 17 Copilot credits left.

Both minor problems were fixed: the gate now accepts only the ticket's wording of each note, and a food court prize is typed as one of two shapes.

No minor problem was declined.

## Not checked

- No build from fresh sources. The three Bulbapedia pages and five Serebii pages were read on 2026-12-31 and added to the two fixtures and `manifests/source-manifest.json` by script, so `manifests/` still need a fresh-source build, as earlier tickets noted.
- The three files are 4.7 kB unpacked and 1.4 kB compressed in the fixture build. A real pack was not measured.
