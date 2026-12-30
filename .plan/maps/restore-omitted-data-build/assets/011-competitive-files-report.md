# Decision report: Ship tiers, formats and ability ratings, read weekly

## Decisions made while building

All by the agent, in auto mode.

| Question | Options | Choice |
| --- | --- | --- |
| Call names | one call per file, one call for all | `dex.competitive.tiers(ruleset)`, `.formats()`, `.abilityRatings()`, `dex.cap.tiers()` |
| A forme's debut generation in a mod | main data only, let a mod override | a mod may override it (`gen8bdsp/pokedex.ts`) |
| Functions that set `hasCodeRules` | top level only, nested too | nested too: 51 formats at `3d04c821`, not the ticket's 48 (3 change battle code in `actions`, `side` or `battle`) |
| Appearance names in a tier file | unmatched, matched | matched; matched names are kept in the build manifest |
| Committed `manifests/source-manifest.json` | leave, add the key | gained `showdownCompetitive: null` and its trust entry |
| Test fixture | latest Showdown, the `@pkmn/sim` commit | `7aa073fb`, the commit `@pkmn/sim` 0.11.2 was built from; `trim-fixtures` leaves it alone |

## Council

Seats: `claude` (opus, ran as `claude-opus-5-6`) and `gemini` (`gemini-4-neon`). `gpt` was skipped: 17 Copilot credits left.

- Round 1: both approved (8 and 8), no blocking problem.
- Fixed: a new tier string on an unmatched name now fails the build; the release notes name the Showdown commit; `formats()`, `abilityRatings()` and `cap.tiers()` no longer claim they can return `undefined`.

## Minor problems declined

- The `@pkmn/sim` comparison checks for a missing `doubles` or `nationalDex` only in Generation 9. In older files an omission is often the intended rule that a newer row lends only its singles tier, which the simulator cannot show.
- 13 game files are not compared with `@pkmn/sim`, which does not carry those mods at its commit. They get schema and finding checks only.
- A function reference such as `Math.trunc` in 19 Custom Game formats does not set `hasCodeRules`. Their rule and ban lists are complete.

## Not checked

- No full data build from fresh sources. The Showdown read and parse ran on live `3d04c821` (346 formats, 165 rules, unmatched `amoongus` and `mysteria`, no errors); the rest rests on fixtures.
- The weekly workflow itself has not run.
