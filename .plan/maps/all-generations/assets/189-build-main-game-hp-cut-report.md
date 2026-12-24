# Ticket 189: build `hpCut` on main-game moves

Auto mode, child of the master. The rules come from ticket 184's Answer.

## Decisions while building

| Question | Options | Choice | Who |
|---|---|---|---|
| Where the reading lives | inside `moveEffectFields`; a separate build step | `hpCutOf`, called by `moveEffectFields`, so snapshot and history share it | implementer |
| How rule 7 fails the build | throw while reading; a report finding | Throw, as `buildMoves` does for a stale table. It covers every move and group the build reads. | implementer |
| Repeated Arceus values | keep; drop | Drop. An overlay never repeats the snapshot value. Ticket 184 allowed either. | implementer |
| `@source` of `Move.hpCut` | two tags; one chain | `pkmn > bulbapedia > serebii`, because the docs test takes exactly one tag | implementer |
| Count test for Arceus | overlay values; effective values | Effective values, still four | implementer |

## Checks

- Real build: passed. 16 top-level moves, matching ticket 184's list.
- `bun test tests`: 1749 pass, 12 skip, 0 fail. Typecheck and `docs:check` clean.
- Regenerated: schema docs, `api/pkdex.d.ts`, `tests/golden/moves.json`, `tables/side-game-fields.json` and the limitations table.
- No CI ran.

The real build used a copy of another worktree's source cache, because PokeAPI answered 429 to a refresh and the main checkout's cache was stale (5 presence errors on it).

## Audit

One Claude seat on haiku; Gemini and GPT have no quota. Round 1: approve, 8. Round 2 re-checked a one-line cast removal: approve, 8.

Declined minor problems:

- A future "50%" text would read as 50/100 and fail against a 1/2 flag. No move's text does that today, and the build would fail loudly.
- `onOwnValue` fires when the Arceus value equals the snapshot and no overlay is written. That is right: the Arceus source supplies the value.
- "Every other move holds `no-source` in this game" in limitations. The bullet sits in the Legends: Arceus section.
