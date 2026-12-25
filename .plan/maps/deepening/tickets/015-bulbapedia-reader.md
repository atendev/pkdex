---
type: task
blocked_by: [6]
claimed_by: wfm-deepening-master-1798173382
claimed_at: 2026-12-25T04:36:22Z
---

# Give Bulbapedia a reader

## Question

The Bulbapedia adapter hands out untyped extracts and its `check` is empty, so every caller must know the page id, the shape and what a missing page means, and several read a missing page as an empty list. Put one reader behind the raw value, built by one pipeline step as `Pret`, `Almars` and `Serebii` are, that owns page ids, shapes, joins and the missing-page rule.

Found by the 2026-12-24 architecture survey. Call sites it named (check them first, they come from reading the code only): `scripts/history/bulbapediaSource.ts`, `settleMoves.ts`, `moveOverlays.ts`, `arceusStyles.ts`, `undergroundZones.ts`, `bulbapediaPrices.ts`, `scripts/build/effortLevels.ts`, `statusConditions.ts`, `scripts/checks/mechanics.ts`, `scripts/pipeline/steps.ts`.

Done when:

- No caller outside the reader casts a Bulbapedia extract or knows a page id.
- A missing page fails the build loudly, and a test holds that. No page is missing in today's data.
- An `--offline` build on a copy of the filled source cache gives the same `data/` and source manifest, byte for byte, before and after.
- Typecheck, `bun test tests` and `docs:check` pass.

## Answer

`Bulbapedia` (`scripts/history/bulbapedia.ts`) is the one reader over the raw value, built by the `bulbapedia` step. It owns page ids, shapes, move joins and the missing-page rule: its constructor requires every page of the build, and asking for an unread page throws. No caller casts an extract or builds a page id. Built data is unchanged.

Excluded: a rule in the adapter's `check`, and runtime shape validation beyond the typed extractors.

Timing: wall 37m, active 37m, user 0s, wait 0s, blocked 0s | setup 28m, audit 1m (1 round), fix 7m | tools 57 (3 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 198k | cost $1.64 sonnet-5-6 + $0.02 haiku-5-5
