# Ticket 056: Make forme height, evYield and baseExperience required. Decision report

Branch `t3/forme-required-auto-mode`, code commit `a271dd2`. Gate used: the runner's, with the master's overrides (commit with no question, no CI, no merge). Auto mode. Task ticket, so no grilling subagent ran.

## Decisions

1. **What becomes required.** `height`, `evYield`, `baseExperience`, each `T | Missing`, in the record type and the zod schema. `weight` stays optional, since Gigantamax formes leave it out. The build already wrote all three on every forme. (Ticket; main thread.)
2. **What replaces `none-in-this-game` on `evYield`.** A required field may not hold that code (spec 12.1), and the overlay builder wrote it where a past generation showed no EVs. Options: widen the code to `evYield`; write `{}`; write `no-source`; write no overlay. Choice: no overlay, so the snapshot yield stands. Reason: on the fixture build the path produced 431 overlays on 49 formes, and every case inspected was a hole in PokeAPI, not a real zero. 45 formes have no PokeAPI ID, and past-stat rows record base stat changes with `effort: 0` (208 of 235 rows). `{}` and the widened code would keep a false claim; `no-source` would hide a value the snapshot has. `pastEfforts` already says a Pokémon with no past row keeps the current yield. (Main thread.)
3. **Goldens.** No change needed; they already hold all three fields.
4. **Fingerprint, API report, `docs/schema/forme.md`.** Regenerated. The release diff reads optional to required as additive, so no changelog bullet was written.

## Verification

`bun test --timeout 60000 tests`: 1026 pass, 0 fail. At the default 5 s, one `ciFixture` gate test timed out under load from sibling tickets. tsc clean, fingerprint `--check` current, `docs:check` ok. Fixture build: 1378 formes, none missing a field, no `none-in-this-game` or empty `evYield` overlay. No full-data build was run.

## Council

Full three-seat council, round 1: APPROVE. claude 8, gemini 9, gpt 9.

Declined, both minor and from the claude seat only: the Delcatty partial yield (predates this ticket, surfaced below); and that the golden and build claims rest on the brief, with only a fixture build run (full-data builds are not part of this ticket).

## Left open

A past row with `effort: 0` can still drop one of several EV stats (Delcatty, 12 overlays in the fixture). Real past efforts exist (Blissey, Dusclops), so the rows cannot be ignored. Surfaced as a ticket.
