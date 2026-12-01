# 020 Pokédex census

`census.ts` produced the counts in [the grilling log](../020-pokedex-coverage-grilling.md). It ran on 2026-12-01 against @pkmn/dex 0.10.11, Gen 9, with CAP and Custom excluded.

To rerun it, save this GraphQL query as `q.json` and fetch every PokeAPI dex with its entries and every version group (one call, about 550 KB):

    {"query":"{ pokedex(order_by:{id:asc}) { id name is_main_series region { name } pokedexnames(where:{language_id:{_eq:9}}) { name } pokedexdescriptions(where:{language_id:{_eq:9}}) { description } pokedexversiongroups { versiongroup { name } } pokemondexnumbers(order_by:{pokedex_number:asc}) { pokedex_number pokemonspecy { id name } } } versiongroup(order_by:{order:asc}) { name generation_id pokedexversiongroups { pokedex { name } } } }"}

    curl -s -X POST https://graphql.pokeapi.co/v1beta2 -H 'Content-Type: application/json' --data @q.json -o dexes.json

Then run `bun run .plan/maps/pkdex-rebuild/assets/020-pokedex-coverage-scripts/census.ts dexes.json` from the repo root after `bun install`. The per-dex duplicate, contiguity and version-group counts in the log came from a short Python pass over the same file.
