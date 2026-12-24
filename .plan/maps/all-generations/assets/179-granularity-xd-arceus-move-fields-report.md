# Decision report: name the XD and Legends: Arceus move fields in `granularity`

Status: approved by a single Claude seat. All decisions by the implementer unless noted.

| Question | Options | Choice and why |
|---|---|---|
| Which fields? | Only what a move "table" holds; every field a source of the group supplies | Every one, as ticket 176 did: XD-Code and the Shadow records for `xd`; PKHeX PP, Serebii and Bulbapedia for `legends-arceus`. |
| Where to note them? | In the resolver; in the move overlay builder | The builder, where each value is taken. The resolver never sees the Arceus sources. |
| Pipeline cycle | A second writer of `versionGroups`; `moves-history` reads `versionGroupSnapshots` | The snapshots, which hold the same ids and generations. It returns `moveHistoryGranularity`. |
| A source value that is a missing marker | Note it; skip it | Skip. |
| XD Shadow records | Leave out; note their filled fields | Note `pp`, `flags`, `critRatio`, `statChanges`, `ailments`, `hpCut`. |
| Old fixture assertion that Arceus `move.pp` is inferred | Keep; update | Updated. PKHeX's table supplies it. |

## Evidence

Two builds from one source cache, before and after, differ only in `version-groups.json` and `manifest.json`. `xd` gains `move.` accuracy, ailments, critRatio, flags, hpCut, power, pp, priority, statChanges and type. `legends-arceus` gains accuracy, ailments, critRatio, drain, heal, hpCut, multihit, ohko, power, pp, recoil, statChanges and styles. The first build of the copied cache failed on the 5 known `presence:22-no-learnset-row` errors, and refreshing PokeAPI cleared them.

1734 tests pass, 12 skip. Type check, `docs:check` and the schema fingerprint check pass.

## Audit

Round 1, single mode. claude: APPROVE 8. gemini: failed twice with "Individual quota reached", reset in about 93 hours, although `get_usage` seated it (its weekly window was nearly empty). A refreshed `get_usage` then reported the weekly window used up and `council.mode: single`, so the master thread ruled the Claude seat the round's verdict. gpt: skipped (Copilot credits 17).

Declined, minor: claude said Shadow fields are noted from the record rather than from XD's table, and a missing XD roster counts as present. `shadow.ts` fills those fields only from XD's sources, and an unlisted roster reads as unknown everywhere in the builder.
