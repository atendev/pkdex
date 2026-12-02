---
type: grilling
blocked_by: [013-assemble-the-spec]
claimed_by:
assets: []
---

# Settle which fields a view may be missing

## Question

[Prototype asking the client about a game](./011-client-api-for-games.md) makes a view field optional only when its governor can be `not-in-sources` or it is an optional field that can be `unset`, and the build fails if `unsourced` names any other field. [Decide source authority for historical values](./004-source-authority-and-conflicts.md) and [Represent mechanics that did not exist yet](./006-missing-mechanics.md) require unsourced values in required fields with no such governor: Legends: Arceus and Z-A move values as a whole (`pp` has no governor), Growth's type in Z-A, and Meditite and Medicham Attack in Z-A (`baseStats`, whose governor is a shape).

Settle which fields the view types make optional and what the check allows. Settle also whether one unsourced stat drops all of `baseStats` or the key path allowlist of [Decide validation and release checks for history](./012-validation-and-release-checks.md) grows.
