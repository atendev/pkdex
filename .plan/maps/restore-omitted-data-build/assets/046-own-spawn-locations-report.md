# Ship the three own locations for unplaced spawn rows: decision report

Auto mode, as a child of a wayfinder-master. The places, their regions and the doc text came from ticket 041.

## Decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| Where the region lives | a third field on each `OWN_LOCATIONS` entry; a separate map | third field | builder |
| Region names the PokeAPI check strips | `paldea` and `hisui`, from either end; each place's own region only | both, from either end | builder, as ticket 041 asks |
| "No false match today" test | a look-alike PokeAPI name must pass; only the clean fixture build | look-alike name, plus the full build from the cache | builder |
| Location count in the fixture determinism test | 1,111 to 1,114 | updated, for the three new records | builder |
| Source cache for the build | the main checkout's (245 files); a copy of the full one in the worktree of another ticket (645 files) | the copy. The original was only read | builder |
| `manifests/` rewritten by the offline build | commit; discard | discarded. They still need a fresh-source build | builder, as earlier tickets did |

## Checks, 2027-01-01

- `bun run build --offline` before and after: place rows went from 11,836 to 11,869. The 33 new rows are Colonnade Hollow 15 Scarlet and 15 Violet, Crevasse Passage 2 and Secret Hollow 1. Larvitar is in Scarlet only and Bagon in Violet only. No check removed a row.
- `docs/limitations.md` says 11,813 because its section leaves out the 56 Brilliant Diamond and Shining Pearl rows.
- `bun test tests`: 2,295 pass, 1 skip, 0 fail. `bun run typecheck` and `bun run docs:check` pass.

## Not verified

- No live build was run. Another ticket has that.
- No place name was checked in a game.

## Audit

Council approved in round 1. `claude` (`claude-opus-5-6`) 9, `gpt` (GitHub Copilot's default model; the reply did not name its model) 10. `gemini` was skipped: weekly quota used up. Copilot no longer offers `gpt-6.1-sol`. No problems were raised, and none declined.
