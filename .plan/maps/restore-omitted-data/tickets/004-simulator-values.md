---
type: research
blocked_by: []
claimed_by:
claimed_at:
---

# Simulator and competitive values

## Question

Which Showdown values are plain data: tiers, format legality, ability ratings, item and move flags, variable power, CAP and Custom entries, type-chart effects?

## Done when

- [ ] Each field listed with type, coverage and size
- [ ] Fields that exist only as code listed as excluded
- [ ] How often tiers and legality change upstream

## Answer

Plain data: tiers, format lists, ability ratings, CAP and Custom entries (83 and 19 species), type-chart immunities and some move and item settings. Move and ability flags already ship. Excluded as code: legality checks, variable power formulas, ability and item effects. Upstream tier lines changed on 45 days and format rules on 85 in the past year. Separate licence terms for CAP designs are unverified.

Full findings: [004-simulator-values.md](../assets/004-simulator-values.md).
