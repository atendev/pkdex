# Decision report: read the item rows of x-y and sun-moon in presence

## Decisions

| Question | Options | Choice | Who |
|---|---|---|---|
| How to read the rows | add both groups to `DEX_MOD_ITEMS`; read the mod tables directly | Add them to `DEX_MOD_ITEMS` | research ticket, implementer |
| How to pin the change | counts only; exact item IDs | Exact IDs: 19 absent and 6 marks for `x-y`, 6 absent for `sun-moon`, compared with the generation value, so any other change fails | implementer |
| Coverage row source | keep `@pkmn/data`; say `@pkmn/mods` | `@pkmn/mods` with the mod and its labels named, `added` moved to 2026-12-08 | implementer |
| Changelog place | Unreleased `Added`; a breaking section | `Added`, beside `presenceCoverage`. Presence has not been released | implementer |
| Spec, README, `CONTEXT.md` | edit; leave | Leave. Spec 6 already says `gen6xy` and `gen7sm` give their groups their own presence, and the other two already call `unobtainable` `@pkmn`'s label | implementer |

## Evidence

The new test failed before the source change, with empty change lists. `bun test --timeout 30000 tests`: 1159 pass, 12 skip, 0 fail. Typecheck, the release fingerprint check and docs:check pass.

A full offline build of the base commit (1d1009b) and of this change, on the same cached sources, passes both times and differs only in:

| File | Difference |
|---|---|
| `presence/x-y.json` | items present 763 to 744, unobtainable 29 to 35 |
| `presence/sun-moon.json` | items present 1041 to 1035, unobtainable unchanged |
| 25 item records | lose that group's history overlay, nothing else |
| `version-groups.json` | gains `presence.items: version-group` for the two groups |
| `manifest.json` | follows the above |

The cache was merged from two other sessions' caches. PokeAPI was not refetched.

## Gates

No grilling. No commit question and no CI run, as the master's brief says. TDD was used.

## Audit

Council, full mode. **APPROVE in round 1.**

| Round | claude | gemini | gpt |
|---|---|---|---|
| 1 | APPROVE 8 | APPROVE 10 | APPROVE 10 |

Two minor problems, both from the claude seat, both declined.

- The diff hunk does not show that the changelog line is under Unreleased. It is: `## Unreleased` is at line 5 and the line sits in its `### Added` list.
- The changelog does not say the 25 item records lose that group's history overlay. An absent item has no overlay by design, the line already says the items are absent, and no released data held the overlays.
