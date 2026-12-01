# Decision report: Domain model and vocabulary

This ticket ran as a grilling ticket in auto mode. The main thread wrote the questions, options and recommendations. A Sonnet grilling subagent answered for the project owner over two rounds. Forme facts were checked against @pkmn/dex 0.10.11 Gen 9 data with a probe script. The audit was a council audit in single mode (Claude seat on Haiku). The gates came from the runner skill, because the repo has no workflow file of its own.

Outputs: the `## Answer` in [the ticket](../tickets/004-domain-model.md), [CONTEXT.md](../../../../CONTEXT.md) and [ADR 0001](../../../../docs/adr/0001-species-and-forme-split.md).

## Decisions

| # | Question | Options | Choice | Made by |
| --- | --- | --- | --- | --- |
| 1 | Core entities | Species + Forme + Appearance; PokeAPI's Species + Pokemon + Form; one flat Pokemon record | Species + Forme + Appearance. "Pokémon" is not a record name | Main thread recommended, grilling subagent accepted |
| 2 | Default forme identity | Shares the species ID in a separate namespace; species addressed only by the default forme; species addressed by dex number | Shares the ID. Display name comes from @pkmn `baseForme`. The PokeAPI slug crosswalk goes to the ID scheme ticket | Main thread, accepted. The subagent added the suffixed-default warning |
| 3 | Which variants are formes | @pkmn entry or PokeAPI `pokemon` row; @pkmn alone; drop gmax, totem, Future and LGPE | @pkmn alone decides. PokeAPI-only rows go through an explicit map-or-drop table. CAP and Custom are excluded | The subagent narrowed the main thread's rule |
| 4 | Pikachu caps | Forme; appearance through an exceptions table | Forme. @pkmn models them as non-cosmetic entries, and they can't evolve and have different move legality | The subagent first proposed appearances. The main thread pushed back in round 2 and the subagent accepted |
| 5 | Forme classification | One `kind` enum; the old 11-value FormeType; boolean flags | One `kind` plus a separate `region`, `changesFrom` and `revertsTo`. Battle-only is derived from `revertsTo`, and a table assigns kind | Main thread. The subagent split battle-only out as its own derived property |
| 6 | Gmax battle-only | Trust @pkmn `battleOnly` only; derive it | Derive `revertsTo = [changesFrom]` for Gmax formes @pkmn doesn't mark, and record it as a build rule. Eternamax goes in the kind table | Main thread, from the probe |
| 7 | Field ownership | Separate records; copy species fields onto formes; sparse override-only formes | Separate records, complete formes, no placeholders, and the build fails on a missing required field. Recorded as ADR 0001 | Main thread, accepted |
| 8 | Gender | Ratio on species; fixed gender on gender formes | Both, validated against each other. A genderless species has no fixed gender | Subagent added the validation |
| 9 | Availability | One shared enum; per-entity enums | One enum mirroring @pkmn `isNonstandard`. There is no "gigantamax" value, because Gmax is `past` | Main thread. The subagent's "Gigantamax" value was disproved by the probe |
| 10 | Legends Z-A content | Ship it flagged `future`; drop it | Ship it, including its moves, abilities and mega stones. This reverses today's drop | Main thread, accepted |
| 11 | Per-gen room | Generation overlays on a latest-known base; `{gen: value}` wrappers now; defer | Overlays on any entity. The dataset declares its snapshot generation once | Main thread. The subagent renamed the base "latest known" and extended overlays to species |
| 12 | Pokédex entries | Species only; species plus optional forme | Species plus an optional forme, never battle-only. Filling it stays in the Pokédex coverage fog | Subagent changed the recommendation |
| 13 | Minior ownership | Appearances on Minior-Meteor; on core Minior | The core colours are appearances of Minior. PokeAPI's per-colour meteor rows are dropped | Subagent raised it, the probe settled it |

## Audit

- **Round 1: DISAPPROVE, score 6.**
  - **Gmax contradiction (blocking).** CONTEXT.md listed Gigantamax Charizard as battle-only, but the ticket's rule as written left Charizard-Gmax without `revertsTo`, so not battle-only. Fixed: the ticket now says every Gmax forme is battle-only and that the build derives `revertsTo` for the ones @pkmn doesn't mark.
  - **Minior-Meteor (minor).** It read as dropped. Fixed: only PokeAPI's per-colour meteor rows are dropped.
  - **Missing report (minor).** This report was missing. Fixed: it now exists.

- **Round 2: APPROVE, score 8.** One minor problem: this report described the round 1 Gmax defect too weakly. Fixed in the report wording above. The audited work did not change.

Council result: `COUNCIL APPROVE | round 2 single-mode (haiku) | claude 8 | gemini skipped | gpt skipped`.

## Declined problems

None.

## Handed to other tickets

- **ID scheme:** default-forme slug crosswalk, Z-A mega ID collisions (`-mega-z`), appearance ID format.
- **Learnset model:** fallback for formes without a source learnset (battle-only formes, Gmax, totems).
- **Evolution model:** edges that name formes.
- **Sprite model:** appearance sprite keys and visual-only gender differences.
- **Field inventory (fog):** trigger fields (`requiredItem` and similar), the per-entity availability field, optional forme overrides of species fields.
- **Pokédex coverage (fog):** filling the optional forme pointer.
