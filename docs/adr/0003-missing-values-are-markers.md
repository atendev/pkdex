# A missing value is a marker written where the value belongs

A value that is missing for a reason ships as a static object in the raw JSON, in the place the value would take: `{"missing": "<code>", "note": "<plain sentence>"}`. There are three codes. `no-source` means no source supplies the value. `did-not-exist` means the mechanic or thing did not exist in that game. `none-in-this-game` means an optional field has a value in the snapshot and none in that game.

The marker covers history overlays and the known holes in the snapshot, such as the fields an exceptions entry leaves without a source. Every history entry is a value or a marker. No history value is `null`, and an overlay has no side lists of missing fields. A field that does not apply to an entity is still left out.

The record types list exactly where a marker can sit, as `T | Missing`, and the build fails on a marker anywhere else. The client gives the marker back and offers `isMissing()`, because plain JavaScript treats the object as truthy.

An empty manual fill file lets the user supply a missing value later, with its origin and date. A filled value replaces the marker. Filling is not part of the build work.

## Considered options

- `null` for a missing mechanic, an `unsourced` list for no source and an `unset` list for no value. Rejected: three forms for one idea, and a reader of the raw data has to join a list to a field. A missing stat or map key also needs a path syntax.
- Leave a missing field out. Rejected: in an overlay a left-out field already means "same as the snapshot", and in the snapshot it can't be told apart from a field that does not apply.
- Mark every left-out field. Rejected: a status move has no power, and saying so on every record adds bytes and no fact.

## Consequences

- A field that can hold a marker is no longer a bare value. Readers must check with `isMissing()`, and a truthiness test is wrong. Widening a field type to include `Missing` is a breaking change.
- The raw data explains its own holes without the library.
- Markers repeat across version groups. The estimate is 1 to 4 MB, unmeasured, on a tree planned at about 69 MB against a 100 MB cap. The build measures it.
- Some side-game values that [ADR 0002](./0002-history-keyed-by-version-group.md) describes as wrong broadcasts, such as Legends: Arceus move PP, ship as `no-source` markers instead.
- No build check matches markers to the gap list. The build report lists every missing value, and the final gap report reconciles the two by hand.

## Update 2026-12-27: accuracy, PP and chance

Decided in [ticket 013](../../.plan/maps/restore-omitted-data/tickets/013-battle-values-rules.md), not built yet. Move accuracy and PP become mechanics, so in Legends: Z-A they read `did-not-exist` and not `no-source`. A marker may also stand in the `chance` of one effect, so a known effect with an unknown chance still ships.
