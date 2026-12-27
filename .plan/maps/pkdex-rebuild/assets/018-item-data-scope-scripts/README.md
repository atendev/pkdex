# 018 item census

`census.ts` produced the counts in [the grilling log](../018-item-data-scope-grilling.md). It ran on 2026-12-01 against @pkmn/dex 0.10.11, Gen 9, with CAP and Custom excluded.

To rerun it, save this GraphQL query as `q.json` and fetch the PokeAPI item table (one call, 2,223 rows, about 1.9 MB):

    {"query":"{ item(order_by:{id:asc}) { id name fling_power itemprices_aggregate { aggregate { count } } itemflingeffect { name } itemcategory { name itempocket { name } } itemattributemaps { itemattribute { name } } itemsprites { sprites } itemeffecttexts(where:{language_id:{_eq:9}}) { short_effect } itemflavortexts(where:{language_id:{_eq:9}}) { version_group_id } itemgameindices { generation_id } itemnames(where:{language_id:{_eq:9}}) { name } machines_aggregate { aggregate { count } } pokemonitems_aggregate { aggregate { count } } } }"}

    curl -s -X POST https://graphql.pokeapi.co/v1beta2 -H 'Content-Type: application/json' --data @q.json -o items.json

Then run `bun run .plan/maps/pkdex-rebuild/assets/018-item-data-scope-scripts/census.ts items.json` from the repo root after `bun install`.
