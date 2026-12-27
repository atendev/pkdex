# 006 ID scheme measurement scripts

These scripts produced the counts in [the grilling log](../006-id-scheme-grilling.md). They ran on 2026-12-01 against @pkmn/dex 0.10.11, Gen 9, with CAP and Custom excluded.

To rerun them, run these from the repo root. First fetch the PokeAPI name lists into a `pokeapi/` folder there:

    for r in pokemon move ability item; do curl -s "https://pokeapi.co/api/v2/$r?limit=5000" -o pokeapi/$r.json; done

Then run `bun run .plan/maps/pkdex-rebuild/assets/006-id-scheme-scripts/<script>.ts`. `@pkmn/dex` resolves from `node_modules` after `bun install`. Delete `pokeapi/` afterwards.

- `counts.ts`: kebab collisions, PokeAPI matches and misses per table
- `roundtrip.ts`: checks that removing the dashes gives the Showdown id, and splits the species misses into default formes and other formes
- `cosmetics-types.ts`: cosmetic forme owners, the Unown suffixes, Gen 9 types, egg groups, and moves that share one id
- `pokeapi-unmatched.ts`: PokeAPI rows with no exact match to an ID
