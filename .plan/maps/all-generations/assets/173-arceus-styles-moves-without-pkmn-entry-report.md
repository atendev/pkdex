# Ticket 173: styles of the Legends: Arceus moves with no `@pkmn` entry

Auto mode, child of the master.

## Result

The 24 moves ship `Move.styles` in their `legends-arceus` history. The 19 that deal damage have Agile and Strong values and the action time. Lunar Blessing, Power Shift, Shelter, Take Heart and Victory Dance have the action time alone. None is `no-source`, so there is no gap row. No source, rule or schema field is new.

Cause: `buildMoveHistory` skipped `styles` for a move with no `@pkmn` entry. The fix is one condition.

A fixture build before and after differs in exactly these 24 move records plus the manifest, and only by the new `styles` key. Over the whole group that build has 174 moves with `styles` (152 with power or accuracy, 22 with the action time alone) and 3 `no-source`. The real build was not rerun.

Typecheck and docs check are clean. `bun test tests`: 1707 pass, 12 skip, 0 fail. The new test failed before the fix.

`bun run release fingerprint --check`, which `ci.yml` runs, fails on this branch's base: the committed fingerprint lacks fields from earlier tickets (`shadowPokemon`, `duration` and others). This ticket changes no schema and left the file alone.

## Decisions

| Question | Options | Choice | Who |
|---|---|---|---|
| Which rule reads the 24 | the rule of tickets 123 and 142; a looser one | The same rule. All 24 pass it. | main thread |
| Stale schema fingerprint | regenerate here; leave | Leave. It is not this ticket's change. Surfaced. | main thread |

## Audit

Claude (haiku) and Gemini sat. The GPT seat was skipped: Copilot had 17 credits left and the council needs more than 20.

- Round 1: claude 8, gemini 8. Both pointed at the sentence in `docs/limitations.md` that says what the counts rest on. Fixed.
- Round 2: claude 8, gemini 9. Approved.

Minor problems declined, both from claude in round 2:

- The counts cannot be checked from the diff. They were counted over the fixture build's move files.
- "Committed trimmed sources" is not shown in the diff. `scripts/build-fixtures.ts` says so in its header.

No runner gate was skipped beyond the commit question, which the master's brief removes. Repo and skill rules used: the runner skill's.
