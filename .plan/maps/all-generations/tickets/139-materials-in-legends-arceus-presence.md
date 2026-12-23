---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1798013448
assets: [../assets/131-hisuian-drop-material-items-report.md, ../assets/139-materials-in-legends-arceus-presence-report.md]
---

# Mark the 26 Hisuian drop materials present in Legends: Arceus

## Question

[Add item files for the 26 Hisuian drop materials](./131-hisuian-drop-material-items.md) ships the 26 materials as item records, but items coverage for Legends: Arceus still reads `not-in-sources` for them. Which source can show the 26 are items in that game (PKHeX's item table, Serebii's drop page), and what presence value do the records take? Fill it if an approved source supports it, and report the rest.

## Answer

PKHeX's Legends: Arceus bag list (`PKHeX.Core/Items/ItemStorage8LA.cs` at cd20cbed, item numbers only) holds all 26, so the 26 read `present` in `legends-arceus`. Items coverage there goes from `not-in-sources` to `partial` (source `pkhex`, empty scope), each material has a cited entry in `exceptions/presence-unknown.json`, and every other item reads `unknown`. Serebii's drop page was not needed, and a scraped page cannot be cited for a presence exception.

Left out: the rest of PKHeX's bag list (general, recipe and key items), which needs a committed join from item numbers to pkdex ids. No full data build was run, and `tables/side-game-fields.json` was edited by hand. ([report](../assets/139-materials-in-legends-arceus-presence-report.md))

Timing: wall 10m, active 9m, user 0s, wait 1m, blocked 0s | setup 7m, audit 3m (2 rounds) | tools 55 (4 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 169k | cost $1.34 sonnet-5-6 + $0.01 haiku-5-5
