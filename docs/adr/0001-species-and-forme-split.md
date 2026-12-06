# Species and formes are separate records, and formes never carry placeholders

Each creature is stored as one Species record and one or more Forme records. Species-level fields (dex number, category, catch rate, growth rate, egg groups, hatch cycles, base friendship, gender ratio, flavor text, species tags) live only on the species. Forme-level fields (types, base stats, abilities, height, weight, EV yield, base experience) live on every forme, complete, with no fallback copied from the default forme. If a source has no value for a required forme field, the build fails. It never writes a placeholder.

We chose this because the old flat record shipped 444 formes with placeholder species data (catch rate 0, growth rate "Erattic", category "Pokemon") and 49 Legends Z-A megas with their base species' stats, all of which looked like real values. A forme's lack of a catch rate is surprising at first, but a consumer reads it from the forme's species.

Evolution chains group species. An individual evolution may name a forme (Galarian Meowth evolves into Perrserker), so chain membership alone does not say which formes evolve. The evolution model ticket owns that shape.

## Considered options

- Copy species fields onto every forme. Rejected: it duplicates data and hides which source owns a value.
- Store sparse formes holding only overrides and merge on read. Rejected: the 49 Z-A megas show that fallback-to-base hides missing data.

## Consequences

- A field that later turns out to vary by forme can be added to Forme as an optional override without breaking readers.
- Per-generation values arrive later as generation overlays on either record, so neither record encodes a generation in its fields. Superseded by [ADR 0002](./0002-history-keyed-by-version-group.md): history is keyed by version group, and overlays are version group overlays.
