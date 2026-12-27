# 022 item tag coverage

`coverage.ts` produced the facts in [the grilling log](../022-item-tags-grilling.md). It ran on 2026-12-01 against @pkmn/dex 0.10.11, Gen 9, with CAP and Custom excluded.

To rerun it, save this GraphQL query as `q.json` and fetch the PokeAPI item table (one call, 2,223 rows, about 300 KB):

    {"query":"{ item(order_by:{id:asc}) { id name itemcategory { name itempocket { name } } itemattributemaps { itemattribute { name } } } }"}

    curl -s -X POST https://graphql.pokeapi.co/v1beta2 -H 'Content-Type: application/json' --data @q.json -o items.json

Then run `bun run .plan/maps/pkdex-rebuild/assets/022-item-tags-scripts/coverage.ts items.json` from the repo root after `bun install`.
