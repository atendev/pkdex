---
type: task
blocked_by: [119]
claimed_by:
assets: [../assets/122-status-condition-record-report.md]
---

# Add a status record for frostbite and drowsy

## Question

Legends: Arceus replaced freeze with frostbite and sleep with drowsy, and Legends: Z-A has drowsy. No pkdex field says what a status does. Bulbapedia's Status condition page gives the rules: frostbite deals 1/12 of max HP each turn and halves the damage of special moves, drowsy raises damage taken by 1.33 times and may stop the Pokémon from acting, with weather and cure-by-move rules. Design the smallest record that holds the numbers and the version groups it applies to, add it to the schema, client and docs, and build it from the page. Rules that the schema cannot express (the snow weather chances, the cure-by-move list) are stated in `docs/limitations.md` as rules with no field.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.

## Answer

A closed set `dex.statusConditions` (`status-conditions.json`) holds frostbite and drowsy, each `{id, name, replaces, rules[]}`. A rule names its `versionGroups` and the numbers that hold there: `residualDamage` (Fraction), `specialDamageDealt`, `damageTaken`, `cooldownMultiplier`, `mayFailToAct`, `immuneTypes`.

- Frostbite, Legends: Arceus: 1/12 residual, special damage 0.5, Ice immune. Drowsy, Legends: Arceus: damage taken 1.33 and may fail to act. Drowsy, Legends: Z-A: cooldown x2 only.
- Built from the Status condition page (revision 4680223) by `scripts/history/bulbapediaStatus.ts`, the first entry of `BULBAPEDIA_PAGES`. Phrases the extractor expects fail the build when the page changes. Schema, client (`dex.statusConditions`, view pass-through), docs (`docs/schema/status-condition.md`), `LICENSE-DATA` (CC BY-NC-SA 2.5 text) and `NOTICE` updated; `ailments` unchanged.
- No higher tier states these rules, so no value is cross-checked; the report and `docs/limitations.md` say so. Rules with no field (snow chances, cure-by-move, Rest, Shaymin, Z-A per-move cooldown, Mega Dimension) are in the "Status condition rules with no field" section.
- The build manifest pins only the new source manifest hash; the next CI or release build refreshes its `entities` and `files`.

Council: round 2 approved, claude 8, gemini 9 (gpt skipped, Copilot credits 18). Report: [the report](../assets/122-status-condition-record-report.md).

Timing: wall 47m, active 45m, user 0s, wait 2m, blocked 0s | setup 8m, implement 13m, audit 24m (2 rounds) | tools 136 (8 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 154k | cost $4.24 sonnet-5-5 + $0.02 haiku-5-5
