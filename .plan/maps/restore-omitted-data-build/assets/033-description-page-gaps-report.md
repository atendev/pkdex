# Decision report: Read the description pages the parser cannot read

## Decisions

All were decided in auto mode.

| Question | Options | Choice |
| --- | --- | --- |
| Six pages nest one `movedescentry` inside the one before (Ampharosite, Raichunite X and Y, Scolipite, Scraftinite, Dragon Cheer) | Per-page override; cut the nested entry from the outer cell | Cut it: the nested entry is already read on its own |
| Leaf Letter marks "Pikachu" and "Eevee" inside one sentence | Leave listed as a gap; a `word` key on the table entry | `word` key, so each of the two records gets its own word |
| Solid Rock | Change the parser; do nothing | Nothing: its page already parses and was in the table before this ticket |
| Which other pages are unreadable? | Only the named ones; read the candidates | Read 19 named candidates and 561 more move and item pages found from the fixture build; only the seven above failed |
| Regenerate `tables/flavor-text-gaps.json`? | Hand-edit; wait for the next fresh build | Wait: it is generated from a real build, which was not run |

## Audit

Council, one round. Seat: claude (claude-opus-5-6), approve 9. gemini skipped: Gemini weekly quota used up. gpt skipped: 17 Copilot credits left.

Declined (minor): `docs/limitations.md` still says "a page whose markup cannot be read counts as none". It is still the rule for any page left out of the table.

## Open points

- The generated gap counts in `docs/limitations.md` change at the next fresh-source build, which also has to write `manifests/`.
- The page search used the fixture build's records, so a record missing there was not checked.
