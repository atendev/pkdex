# Ticket 120 decision report: a drop record for Legends: Arceus

Branch `t3/arceus-drop-record-serebii-5` (from e346a48). Source: Serebii `legendsarceus/itemscarried.shtml`, cached on the branch, no refetch. Council: two seats (claude haiku, gemini-4-neon), APPROVE in round 2 with claude 9, gemini 9 (round 1 was 8 and 8, minor problems only). The gpt seat did not sit: Copilot had 18 credits left (below the 20 floor).

## Decisions

1. **Where the drops live.** Options: extend `HeldItem`; a new record. Choice: new `Drop` record in `indexes/forme-drops/{formeId}.json`, apart from `HeldItem` (the user's decision, the ticket's premise). Made by: user, then the implementer. Reason: Arceus has no held items, so a drop is not an item holder and should not look like one to clients.
2. **Row shape.** Options: one row per forme with item lists; one row per item slot. Choice: one row per slot: forme, item, chance (whole percent), `alpha` flag. Made by: implementer. Reason: smallest record, queryable without unpacking, matches `HeldItem`'s per-item rows. Result: 894 rows for 224 formes.
3. **Alpha.** Options: a flag on the row; a separate record; drop the Alpha column. Choice: a boolean flag. Made by: implementer. Reason: the page gives a separate column of the same shape, and a flag keeps one record type.
4. **Grit level tiers.** Options: a field on `Drop`; a separate table. Choice: separate `DropTier` record (`drop-tiers`, 19 rows: tier minimum level, item, chance) with `View.drops.levelTiers`. Made by: implementer. Reason: the tiers are per level, not per species; putting them on each row would repeat 7 tiers across the rows that drop Grit items.
5. **Forme join.** Options: species rows go to the base forme only; icon suffix picks the forme. Choice: base forme, or the Hisuian forme where the base forme is not in the game, and 17 rows whose icon suffix names a forme resolve through a checked-in `dropForms` table (each with a reason). Made by: implementer. Checks: every `dropForms` entry must be used, and every forme must be on the legends-arceus roster.
6. **The 26 Hisuian materials.** Options: ship item files; store the item ID and ship no file; drop the rows. Choice: item IDs in `dropItems` (with reasons), no item file. An entry that is also a shipped item is a build error. Made by: implementer. Consequence: `Drop.item` and `DropTier.item` can name an ID `items.get` does not know (noted in `docs/limitations.md`). A follow-up ticket is surfaced.
7. **Fixture.** Options: keep the trimmed fixture; hold the full drops. Choice: the pipeline fixture `serebii.json.gz` holds the full drops (+3 KB) so the real counts are tested. Made by: implementer.
8. **Trust and checks.** The page is `community-compiled` and the only source (PKHeX has no drop table). The build checks shape, the forme join, the roster, item names, and that a tier's chance never falls with level (`serebii:drops-rows`, `-names`, `-items`, `-tiers`). The source-manifest hash `arceus/itemscarried` is the hash of the parsed output; the basis text is unchanged because the trust test caps it at 160 characters. Made by: implementer.

## Audit (rounds 1 and 2)

- claude (haiku): APPROVE 8. Two minor.
- gemini (gemini-4-neon): APPROVE 8. Four minor.
- Fixed (5 of 6): the held-row doc comment stranded above the new drop interface (`serebiiSource.ts`); the schema wording that left out the icon-resolved formes (`src/records.ts`, `scripts/docs/schema.ts`, regenerated `docs/schema/drop.md` and `api/pkdex.d.ts`); `limitations.md` now names `DropTier.item` too; `fetchSerebiiSource` now refetches the drops when the tier list is empty; the drops test now asserts the shipped-item error.
- Round 2 (changed hunks only): claude APPROVE 9 (repeats the declined point), gemini APPROVE 9 (none).
- Declined (1): the drops test file loads `serebii.json.gz` to overwrite `arceus.drops` (gemini, minor, one seat). It reuses the fixture's other pages as a base, and the committed drops fixture is already checked by the pipeline test.
- The claude seat's note that parser and builder tests use synthetic rows is covered by the pipeline fixture test over the real cached page (894 and 19 rows).

## Not done here

- `bun run docs:check` snippet typecheck needs `dist/`, which is absent: not run.
- `manifests/build-manifest.json` and data output are not regenerated; the master's CI builds them.
- No CI run started, no merge.
