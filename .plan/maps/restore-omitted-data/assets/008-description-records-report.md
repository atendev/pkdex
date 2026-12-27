# How descriptions ship: decision report

For [ticket 008](../tickets/008-description-records.md). The owner answered every question on 2026-12-27.

| Question | Options | Choice | Who |
|---|---|---|---|
| How many texts per record | every game merged; one row per game; latest only | every game, merged | owner |
| Master Ball rule | restore and keep the tool; restore and delete it; keep redacted | restore, keep the tool | owner |
| Fill gaps from Bulbapedia | yes; PokeAPI only | yes | owner |
| Dynamax Crystals and machines | leave out; fill crystals; fill both | leave out, list the gap | owner |
| Field name | `flavorText`; `description` | `flavorText` | owner |
| DLC views | base game's text; DLC's own only | base game's text, species too | owner |
| Text where the record is not listed as present | keep; drop | keep on the record | owner |
| Risk | accept and say so; separate package | accept and say so | owner |

The agent proposed these, and the owner approved them in the closing summary: `effect` text unchanged, broken text dropped, Bulbapedia's per-generation ability text used for each version group of the generation where the ability is present and PokeAPI has no text, the redaction list covering `flavorText`, and no text in the lists.

The agent added these while writing the answer: exact match after unwrapping as the merge rule, the empty list in views (the species behavior today), the replacement gate test, no Bulbapedia fill for a DLC group whose base game has text, and the `--physical` row as the text of a typed Z-move.

## Audit

Council approved in round 2: Claude (`claude-opus-5-6`) 9, Gemini (`gemini-4-neon`) 10. GPT was skipped because Copilot had 17 credits left.

Round 1 found one blocking problem: Bulbapedia's per-generation ability text would have filled DLC groups and so replaced the base game's text. It and six minor problems were fixed. None were declined.

Checks: the schema, region marker and link parts of `bun run docs:check` pass. The code snippet part needs a built `dist/`, and this ticket changes no code or snippets, so it was not run.
