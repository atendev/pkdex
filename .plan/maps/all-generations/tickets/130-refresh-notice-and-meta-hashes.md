---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1798013448
assets: [../assets/119-bulbapedia-source-report.md]
---

# Refresh the NOTICE and meta.json hashes in the build manifest

## Question

[Add Bulbapedia as a community-compiled source](./119-bulbapedia-source.md) changed `NOTICE` and the source manifest, and could not rebuild `meta.json` offline, so `manifests/build-manifest.json` holds a stale `NOTICE` hash and a stale `meta.json` hash (the `NOTICE` hash was already stale before that ticket). The master's CI build refreshes them. Confirm the refresh on the batch CI run, commit the refreshed manifest, and say whether any other hash moved. Needs a build with the full source cache, which this checkout does not have.

Ticket 122 adds to this: `manifests/build-manifest.json` `entities` and `files` lack `statusConditions` and `status-conditions.json`, and the `NOTICE`, `LICENSE-DATA` and `meta.json` hashes are stale. The same refresh covers them.

## Handoff

Covers this ticket and 149 (one session, one report, one Decision line each). Branch `t3/refresh-notice-meta-hashes`, work commit `9d903dc`. This worktree holds the warm real source cache in `.cache/sources` (the copy from the main checkout was a trimmed fixture cache; its entries were deleted).

Done: full build passes (0 errors, 13926 files); manifests, side-game table, fingerprint refreshed; fixed BDSP div labels vs prose guard, Almar item markup change (matches Dec 10 extract, 185 items per game), stale bulbapedia/serebii/zatextport fixtures, golden moves. `bun test tests` 1661/0, typecheck and docs:check clean, api-report no diff.

Left: (1) council audit, round 2 onward; (2) `## Answer` in both tickets, report at `assets/<ticket-file>-report.md`, timing close, push, PR to `wayfinder/all-generations-master`.

Hash answer: build-manifest gained entities dropTiers, effortLevels, formeDrops, formeWildPlaces, formeWildZones, statusConditions; changed encounters:brilliant-diamond/shining-pearl (0 to 1581/1579), history.forme/item/move, items; 1098 files added, 1889 changed (NOTICE, LICENSE-DATA, meta.json among them), none removed. PokeAPI upstream moved formSprites, itemPrices, sprites. Side-game rows: all gain new fields; arceus loses missing forme.abilities, forme.evYield, move.pp, species.eggGroups; lets-go loses forme.evYield, species.eggGroups; za's own list grew. Verify these against `git show 9d903dc`.

Audit: round 1 of 5 used. claude DISAPPROVE 5: brief gave no proof of commit or table diff (answer: it is in `9d903dc`), wants exact counts and upstream vs ticket split (minor). gemini: cancelled unread. Seats: two (gpt out of credits). One Bash command was held by the guard and the user approved it.
