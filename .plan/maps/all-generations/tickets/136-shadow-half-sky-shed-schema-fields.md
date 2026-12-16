---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1797425899
claimed_at: 2026-12-16T13:05:00Z
assets: [../assets/125-shadow-move-effects-report.md]
---

# Add schema fields for Shadow Half's HP cut, Shadow Sky's weather and Shadow Shed's screen removal

## Question

[Fill the five Shadow move effects from Bulbapedia](./125-shadow-move-effects.md) reads these three effects from Bulbapedia's sentences but the move record has no field to hold them. Add fields for the HP cut, the weather and the screen removal, fill them from the Shadow move page the build already reads, and cover them with tests and schema docs.

## Answer

`ShadowMove` gains `hpCut` (`HpCut[]`: target `user` or `all`, fraction, base `current` or `max`), `weather` (`{ id, turns }`) and `removesScreens` (`MoveId[]`), each `| Missing`, in `src/records.ts` and the zod schema. Shadow Half fills `hpCut` (half of current HP, all Pokémon), Shadow Sky `weather` (5 turns), Shadow Shed `removesScreens` (Light Screen, Reflect, Safeguard). Shadow End keeps `hpCut` and `recoil` markers.

- Bulbapedia's sentence is held to PokeAPI's effect text, and the build stops if they disagree. PokeAPI supplies Shed's list. The Bulbapedia page version is 2.
- Half's `of: 'current'` is the rule's reading, cited to Bulbapedia's own Shadow Half page. No source on the Shadow move page or PokeAPI names the base.
- Docs (`docs/limitations.md`, `docs/maintaining.md`, `CHANGELOG.md`), the API report and the schema fingerprint are updated. `docs:check` snippets and `generate` need `data/`, so they run in CI.
- `bun test tests` 1619 pass, typecheck clean.

Council: round 3 approved, claude 8, gemini 9 (gpt skipped, Copilot credits 18). Details in [the report](../assets/136-shadow-half-sky-shed-schema-fields-report.md).

Timing: wall 19m, active 17m, user 0s, wait 1m, blocked 0s | implement 14m, audit 4m (3 rounds) | tools 100 (3 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 155k | cost $3.55 sonnet-5-5 + $0.02 haiku-5-5
