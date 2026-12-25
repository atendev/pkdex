# Decision report: Give Bulbapedia a reader

Council: APPROVE, round 2. Claude 8, Gemini 9. GPT skipped (auto two-seat: Copilot credits 17).

| Question | Options | Choice | Who |
|---|---|---|---|
| Where does the reader live? | in the source module; own module | `scripts/history/bulbapedia.ts`, built by a `bulbapedia` step | implementer |
| Where is the missing-page rule? | adapter `check`; accessors; constructor | constructor requires every page of the build, accessors throw for an unread page | implementer |
| How do partial test data work? | pad all pages; `required` argument | tests pass `required = []` through `bulbapediaOf` | implementer |
| How does the encounter builder spot special pages? | build ids from titles; reader names a kind | `BdspPage.kind` | claude seat |

Declined minors: unchecked `as T` in the reader (shapes come from the typed extractors); a non-BDSP id in `areas.pages` is now an error (the table is BDSP only); `in` instead of `Object.hasOwn` (fixed ids, JSON data); `bdspPages()` under a reduced `required` list (tests only); an unlisted BDSP page gets kind `area` (cave titles are part of the page list).

Checks: typecheck clean; `bun test tests` 1772 pass, 12 skip; `docs:check` ok; fingerprint current; offline build before and after on one filled cache gave identical `data/`, including `manifest.json`.

Note: the main checkout's cache also lacks current PokeAPI entries. Filling a copy needed `--refresh pokeapi`.
