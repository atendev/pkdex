---
type: prototype
blocked_by: [005-presence-per-game, 010-storage-and-schema-version]
claimed_by:
assets: []
---

# Prototype asking the client about a game

## Question

What does asking for a record "as of" a game look like: a per-call option, a scoped client, or something else? How do list filters work for old values? `formes.get` silently ignores an unknown option today, so asking for Gen 1 returns modern data. That must not survive.
