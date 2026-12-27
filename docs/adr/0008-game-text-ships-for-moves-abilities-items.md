# Game text ships for moves, abilities and items

Replaces the Scope section of [ADR 0007](./0007-pokedex-entries-ship.md). The rest of ADR 0007 stands.

Moves, abilities and items hold the games' own English descriptions as `flavorText`, a list of `{ text, versionGroups }` with each different text once. PokeAPI is the source, and Bulbapedia's copies of the game text fill the version groups PokeAPI has nothing for. The owner decided this on 2026-12-27.

Wording that matches the games is no longer a reason to redact. The text redaction list stays, starts empty, and takes an entry only when a rights holder names a text. It covers `flavorText` as well as the effect fields.

## The risk taken

It is the risk of ADR 0007 with far more text: about 3,000 more records. No license covers the text, and an npm takedown removes whole package versions, code included. `NOTICE` and the README say whose text it is and how to ask for removal.

## Considered options

- Only the latest text. Rejected: a view of an older game would show modern wording.
- One row per version group, like the species entries. Rejected: most texts repeat across games, and paired games always share them.
- The name `description`. Rejected: it gives game text a second name beside the species' `flavorText`.
- Delete the redaction list. Rejected: a takedown request would then need new code first.
- A separate text package. Rejected: users would install and load two packages.
