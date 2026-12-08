---
type: research
blocked_by: []
claimed_by: wfm-all-generations-master-1796607065
assets: [../assets/059-version-group-granularity-report.md]
---

# Check the unread item presence rows in three mods

## Question

The `ruby-sapphire`, `firered-leafgreen` and `black-white` mods have `Items` `isNonstandard` rows that the presence builder never reads. Only `champions` and BDSP items use the mod. Does a source support those rows, and should presence read them? Found by [Write version group granularity to version-groups.json](./059-version-group-granularity.md).

## Answer

**Yes to both. Presence should read the three mods' item rows.** The change is a build task, surfaced as "Read the item rows of the three version sub-mods in presence".

- **Source.** The pinned `@pkmn/mods` is the source. [Model what exists in each game](./005-presence-per-game.md) already says `gen3rs`, `gen3frlg` and `gen5bw1` give their group its own presence, and that the unobtainable mark comes from `@pkmn`. Skipping their items is a gap in the build, not a decision.
- **Effect.** No item changes between present and absent. The marks added are 6 in Ruby-Sapphire, 35 in FireRed-LeafGreen and 10 in Black-White.
- **What the mark means.** `unobtainable` means "`@pkmn` labels this item Unobtainable for the group". It is not a pkdex claim that no route exists. Neither Showdown nor `@pkmn` documents the criterion.
- **Checks.** The pret reading and PokeAPI wild held items found no single-player way to get any Gen 3 row. 14 FireRed-LeafGreen berries can be got through link play or Wonder News. They keep the mark: it is `@pkmn`'s label as [Model what exists in each game](./005-presence-per-game.md) defines it, pret is a check and not a value source, and a `present` entry in `presence-unknown.json` is for presence findings, not for overruling a label. They stay present either way.
- **Black-White.** All ten ship marked. No primary source exists. Serebii's grid marks Custap Berry and Soul Dew "Yes" for Black and White, but it also marks Soul Dew "Yes" for FireRed-LeafGreen, which has no in-game source for it, so the grid does not show an in-game route.
- **For the task.** Add the three groups to `DEX_MOD_ITEMS`; `hasOwnPresenceSource` then also makes `presence.items` `version-group` granularity for them, and the items reason in `tables/presence-coverage.json` needs to say so. Ship a test that pins the three mark counts. Where the docs describe `unobtainable`, say it is `@pkmn`'s label.

**Excluded:** leaving the rows unread; hand-removing marks for the link-play berries; implementing the change in this research ticket.

Evidence: [findings](../assets/066-unread-mod-item-rows.md). Decisions: [report](../assets/066-unread-mod-item-presence-report.md).

## Handoff

Branch `t3/unread-item-presence-rows` (see its last commit). Rounds used: 1 of 5.

**Done:** research, findings, `## Answer`, draft report. `bun test` 1111 pass, 12 skip, 0 fail; typecheck and fingerprint pass; no code changed. Round 1: gpt APPROVE 9 (no problems), gemini APPROVE 8, claude DISAPPROVE 7. All their problems are fixed in the text after those verdicts:

- claude, blocking: link-play berries versus the mark's meaning. Fixed: the mark is `@pkmn`'s label.
- claude, minor: Black-White decision, and flag meaning unverified. Fixed.
- gemini, minor: Black-White checks relied on a subagent (main thread read Serebii; Dittobase still not re-read); Mystery Gift wording conflated presence and the mark. Fixed.

**Left, in order:**
1. Round 2: all three seats (claude dissented; the other approvals predate the edits). Full-mode.
2. Add the verdicts to the report's `## Audit`.
3. Run the timing close, delete this section, commit with `[skip ci]`, push. `docs:check` not run.

**Surfaced:** Read the item rows of the three version sub-mods in presence | task | no blockers.

**Read first:** this ticket, `../assets/066-unread-mod-item-rows.md`, `../assets/066-unread-mod-item-presence-report.md`.
