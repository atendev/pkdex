# Add the missing Arceus and Z-A items: decisions

All choices were made in auto mode by the implementing agent.

| Question | Options | Choice |
| --- | --- | --- |
| Where the new rows live | `drop-materials.json`; a new table | `tables/added-items.json` (135 Arceus, 42 Z-A), read with `drop-materials.json`. Seed of Mastery was already a drop material |
| New fields | none; named fields | `level`, `plushEffect`, `hpRestored` (Canari Bread, za-textport `WorkRecvPower`) |
| Dire Hit | new item; link | link: Bulbapedia treats it as the same item |
| Snowball | link to the held item; own item | `snowball-hisui`: a separate thrown bag item in Legends: Arceus |
| Poké Ball key item; Strange Ball | | `poke-ball-key-item`; Strange Ball stays unmapped as unreleased |
| Z-A presence | state it; leave unknown | unknown (no source); `flavorText` names the game |
| Arceus text and price | add; leave | left out, not in the ticket |
| Numbers 2651 to 2683 | | unmapped as the 33 Hyper Berries, which ship with the berry data |
| Repeated names | | use the id; the client has no lookup by name |

## Audit

Council of Claude (opus) and Gemini; GPT skipped (Copilot credits 17).

- Fixed: Cherished Ring side missions in the docs, stale presence bullet, Snowball link, golden records for the new fields, generic unmapped reason, thin tests, changelog sentences.
- Declined: Canari Bread has a `legends-za` price although it is a Mega Dimension item. za-textport is one table for both, every Z-A price goes to both groups, and base-game presence reads unknown.

## Notes

- `manifests/` except the schema fingerprint stay as at 7447070.
- The cached sprite tree was stale (no HOME sprites); refetching it fixed the sprite URL test.
