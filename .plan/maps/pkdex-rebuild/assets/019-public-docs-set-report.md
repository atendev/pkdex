# 019: Public docs set decision report

Ticket: [Public docs set](../tickets/019-public-docs-set.md). Auto mode. The main thread wrote two grilling rounds, and a Sonnet grilling subagent answered them for the owner ([grilling log](019-public-docs-set-grilling.md)). A Sonnet research subagent checked how npm and jsDelivr treat README and docs files ([packaging facts](019-npm-docs-packaging.md)). The council ran in single mode, with only the Claude seat (Haiku).

## Evidence used

- The current README is 504 lines and documents a static `Dex.load()`, which the Client API contract (014) excluded.
- npm always packs package.json, README, LICENSE and COPYING. CHANGELOG and NOTICE need `files`. npmjs.com renders only the root README. Source: docs.npmjs.com `package.json#files` and the npm-packlist source.
- The registry `readme` for webpack measured exactly 65,536 characters against an 80 KB README. That points to a 64 KiB truncation, which npm doesn't document.
- Only secondary sources describe how npmjs.com handles relative links. They say it resolves them against `repository` on the main branch.
- jsDelivr serves `.md` files raw, as `text/markdown`.
- `tsconfig.build.json` doesn't set `removeComments`, so TSDoc survives into the shipped `.d.ts`.
- Field inventory (017) left no machine-readable field list, so under 015 the fingerprint comes from the TypeScript record types.

## Decisions

The main thread proposed every decision below, and the grilling subagent accepted it. The subagent wrote the amendments, and the main thread adopted them all.

| # | Question | Options | Choice | Amendments |
|---|---|---|---|---|
| 1 | Doc inventory and locations | one big README; short README plus `docs/` with CONTRIBUTING and CHANGELOG at the root; that plus API and CDN pages | short README plus `docs/schema/`, `docs/limitations.md`, `docs/maintaining.md`, CONTRIBUTING, CHANGELOG | Docs link table at the top of the README. No SECURITY.md, because License and legal covers rights requests |
| 2 | Source of truth for schema docs | hand-written pages; a separate field registry; the TS record types with TSDoc and `@source` | the record types, plus a hand-written `docs/schema/README.md` for layout and encodings | missing summary or `@source` fails; tag vocabulary defined in the schema README |
| 3 | Per-field provenance | its own page; a Source column in the generated pages; a per-record field | Source column | state cross-checks; name the upstream package once per page |
| 4 | Known limitations | hand-written plus generated regions; all generated; all hand-written | split, with the README holding only the coverage summary | deterministic regions; at most five example IDs with counts; one generator for README and page; `none` means zero rows |
| 5 | When generated docs are written | release only; every push; code-derived in ci.yml and data-derived at release | split | ci.yml checks markers; docs say `main` shows the last release's figures |
| 6 | npm contents | add CHANGELOG and docs/; CHANGELOG only; nothing more; a `data/README.md` | CHANGELOG only, no `data/README.md` | absolute links in the packed README; exact packed file list check |
| 7 | Contributor and maintainer docs | split or one file | CONTRIBUTING plus `docs/maintaining.md` | none kept (see 11) |
| 8 | README API depth | README tour plus TSDoc; plus TypeDoc; links only | README tour plus TSDoc | snippets typecheck and run |
| 9 | README links on npmjs.com | relative in repo, rewritten to tag URLs in the packed copy; main-branch URLs; hand-kept tag URLs | rewrite in the packed copy, 60,000-byte cap | rewrite images too; keep anchor-only links; measure the cap on the packed copy |
| 10 | Testing doc snippets | typecheck in ci.yml and run README blocks on the packed tarball; typecheck only; run on fixtures through an injected reader | typecheck plus release run, `<!-- no-run -->` opt-out | resolve `pkdex` to the built types |
| 11 | Pre-merge changelog check (the subagent's round-1 idea) | add it; leave it to the release gate | not added | withdrawn by the subagent: 015's gate already covers it |
| 12 | Packed file list | exact set; also ship `docs/schema/` | exact set of eight entries | also require `meta.json`, `manifest.json` and every `index.json` in `data/` |
| 13 | `@source` vocabulary | structured tag with fallback and `@crosscheck`; free text; prose | structured | `derived` fields state their rule; declare tags in `tsdoc.json` if a lint is added |
| 14 | Link checking | offline relative links and anchors; plus scheduled external checks; none | offline only | GitHub slug rules; the packed README gets only the no-relative-link rule |
| 15 | Upgrade note for 0.1.x | migration guide; CHANGELOG Breaking lists plus a README line; nothing | CHANGELOG plus README line | each bullet names the old and new form |
| 16 | README outline | legal last; legal near the top | legal last | the Install note and the Docs table link to it |

## Assumptions about parallel tickets

- Pokédex coverage (020): any pokedex coverage record becomes one more generated region in `docs/limitations.md`.
- Item tags (022): new tag fields take `@source` tags and appear in the item schema page. They appear in the README filters only if they are index fields.

## Audit

Council audit in single mode (Claude seat only, Haiku). The Gemini and GPT seats were skipped.

- Round 1: DISAPPROVE, 6.
  1. Blocking: the Answer linked this report before it existed. Fixed by writing the report before round 2.
  2. Minor: the `removeComments` claim had no evidence. Fixed: the grep result is now in the grilling log and the Answer.
  3. Minor: the `### Breaking (API)` heading's role was unstated. Fixed: the Answer now says either heading forces a minor under 015 and only the schema heading needs a `schemaVersion` bump.
- Round 2: APPROVE, 8.
  1. Minor, declined: the seat said the Answer infers that the `### Breaking (API)` heading forces a minor. 015's list of bump signals opens with "Any one of these forces a minor in 0.x" (`015-release-and-versioning.md`), so the claim is cited, not inferred. Only one seat raised it, and it is minor.

Result: APPROVE in round 2 (single mode). Claude 8, Gemini `-`, GPT `-`. One minor problem declined.

## Gates skipped or changed by the master's brief

- Commit gate: committed with no question to the user, as the master's brief directs. The master merges.
- CI: skipped. The repo has no test CI for plan changes, and the master runs CI on the merged batch.
- Map: `map.md` is left alone. The master adds the Decisions line.
