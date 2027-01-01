# Trim fixtures: decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| How to keep the Bulbapedia pages small? | cut to an explicit list in the script; keep whatever the committed file holds empty | An explicit list (`PAGE_CUTS`): catch, place and trainer pages, which were cut by hand before | agent |
| Which trainer pages to keep? | the three whole extracts (150 pages each); by page title | By title: the committed extracts held 4 pages in all | agent, after the council |
| Dates a source was read | take the cache's; keep the committed one | Keep the committed one: tests pin them | agent |
| Commit the re-cut test sources? | commit; leave as they are | Leave them: the only cache available was pieced together from older builds | agent |

## How it was checked

No complete current source cache was on this machine. The run used a scratch cache made from every older build cache on disk. What none of them held (61 Bulbapedia pages, the pret facility and trainer data, Z-A trainers, the PokeAPI CSV files, the Pokémon forms query and some check sources) was filled from the committed test sources. The three filled trainer extracts were padded to 150 pages to stand for full ones. Nothing was fetched.

With that cache a whole run took the test sources from 5,052,761 to 5,054,957 bytes, and on the re-cut 2284 tests passed with 0 failures. The type check passed. `places-10`, no longer in the page list, drops out.

A run from a fresh full cache has not been tried. The filled sources look complete by their counts, so they should not grow.

## Audit

Council approved in round 2. `claude` (opus) 9, `gpt` (GitHub Copilot's default model; `gpt-6.1-sol` is not offered, so the model is not confirmed) 9. `gemini` skipped: weekly quota used up.

Round 1 (`claude` only) found that the three trainer extracts kept whole had been cut by hand; fixed.

Declined: the kept `retrieved` dates no longer match newly cut data after a source refresh. Tests pin them, and `CONTRIBUTING.md` says so.
