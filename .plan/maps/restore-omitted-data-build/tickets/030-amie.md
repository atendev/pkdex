---
type: task
blocked_by: [029-pelago-refresh]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-31T14:01:00Z
---

# Ship Pokémon-Amie data

## Question

`side-features/pokemon-amie.json`, `dex.amie`, and puff IDs in `poke-puffs.json`.

Implements: [How Pokémon-Amie data ships](../../restore-omitted-data/tickets/036-amie-shape.md). Read their Answers. Do not reopen them.

## Tests

- 206 Décor items, none of them a bag item.
- Visitor stay chances do not ship.
- A name the second source does not match keeps Bulbapedia's spelling and is listed.

## Done when

- [ ] Ticket 036's file ships and `dex.amie` reads the shared petting and message files.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch `t3/ship-amie-data-auto-mode`, the `wip:` commit that adds this note. Base for the diff: `022c4415`.

**Done.** The build is complete and verified: `bun test tests` 2260 pass, 13 skip, 0 fail; `bun run typecheck` and `bun run docs:check` pass. Docs, NOTICE, LICENSE-DATA, ADR 0005, limitations, CHANGELOG, api report, fingerprint and source manifest are updated. The `no-publish` marker is set.

**Left, in order.**
1. Deslop the diff.
2. Council audit (round 1; none run yet).
3. Decision report in `assets/030-amie-report.md`.
4. Add `## Answer`, tick Done when, delete this section, commit `feat:`, push, return `DONE`.

**Decisions so far** (all by the agent; no user answers needed except one shell-guard "Run it" for a test edit).
- Field name `puffs` in `cooking/poke-puffs.json` for the 26 IDs.
- `dex.amie.get(file)` takes `pokemon-amie`, `petting` or `affection-messages`, as ticket 014 says; `refreshRows` became `gameRows`.
- Amie is built inside the `side-features` step by `scripts/build/amie.ts`.
- Second source for Décor names is Serebii's decorations page (15 unmatched, listed). Rating titles have no second source: they ship as game text and all 24 are listed.
- No second source for the doubled Deluxe Mint: the page's list ships and limitations names the doubt.
- Fingerprint made from the committed build manifest, so the new file pattern is absent, as in ticket 029. `manifests/build-manifest.json` still needs a fresh-source build; no real-source build was run for this ticket.
- Test fixtures: the five new Bulbapedia extracts and `amieChecks` were added from pages fetched 2026-12-31, not cut by `fixtures:trim`.

**Gotcha.** `bun run build:fixtures` and `generate` rewrite `src/generated/`; restore it with `git checkout -- src/generated`.

**Read first:** this ticket, `restore-omitted-data/tickets/036-amie-shape.md`, `git diff 022c4415 --stat`.

Limit reset: none, this is a context handoff.
