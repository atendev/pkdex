# Distribution shape: decision report

Auto mode. The main thread (Opus) wrote the questions. A Sonnet grilling subagent decided them over two rounds. A Sonnet research subagent checked host limits ([hosting limits](./013-hosting-limits.md)). The main thread measured learnset encodings on the full 665,810-row fetch ([scripts and output](./013-distribution-scripts/)). A single-seat council (Haiku) audited the result. The Gemini and GPT seats were skipped (single mode).

## Decisions

| # | Question | Options | Choice | Made by |
|---|---|---|---|---|
| 1 | Channels | npm only; Pages only; npm + jsDelivr from the tarball + release zip; that plus Pages | npm + jsDelivr + release zip. One artifact, version-pinned immutable URLs, nothing to deploy | grilling subagent, accepting the main thread |
| 2 | One package or two | one; client + data split | One for 0.x, data under `data/` so a split is a move | grilling subagent |
| 3 | Version in the path | `data/v1/`; package version pins it | Package version pins it, `meta.json` states it; docs say to pin exact CDN versions | grilling subagent |
| 4 | Granularity | per dataset; per entity; per entity + `index.json` + single files for closed sets | Per entity + index + closed-set files | grilling subagent |
| 5 | Species, formes, appearances | embedded in species file; separate trees; per-forme copies | Embedded, plus a forme-to-species index | grilling subagent |
| 6 | Learnset encoding | records (49.9 MB); grouped (9.36 MB); integer-indexed (5.97 MB) | Grouped per forme with one tuple shape | grilling subagent |
| 7 | `machine` field | per record; once per (version group, move) | Once in `machines.json`; build fails on two machines for one pair | grilling subagent, adding the build check |
| 8 | Borrowed learnsets | pointer only; marked copy | Pointer kept on the forme, marked copy in the file under `borrowedFrom` | grilling subagent |
| 9 | Event order | promise stability; content IDs; valid within one data version | Within one data version; stability can't be confirmed from @pkmn | grilling subagent; wording fixed after audit |
| 10 | Indexes | as proposed; fewer; more | move-learners (vg-grouped, with events), forme-species, species-chain | grilling subagent |
| 11 | Encounters | per area + generated forme copies; per area only; per forme only | Per area + generated forme copies | grilling subagent |
| 12 | Built data in git | keep committing; build output; separate branch | Build output, gitignored | grilling subagent |
| 13 | Root files | meta + manifest + NOTICE; fewer; per-file envelopes | meta + manifest (sha256) + NOTICE + data license in the tree | grilling subagent |
| 14 | Encoding of other files | minified, full names | Minified, fixed key order, absent fields omitted | grilling subagent |
| 15 | Sprites | assumption | No images ship; content is the Sprite model ticket's call | grilling subagent |
| R2 | Budget | caps; tighter; file-count cap | Fail over 1 MB per file or 100 MB tree; warn over 20,000 files | grilling subagent |
| R3 | Borrowed file shape | top-level `borrowedFrom`; per-group wrapper; reserved key | Top-level `borrowedFrom` | grilling subagent |
| R4 | Where events ship | in the forme record; separate files | In the forme record | grilling subagent (retracted its round-1 hint) |
| R5-R8 | Enumeration, contract, reserved names, zip | as recommended | Accepted; build also fails on directory-name collisions | grilling subagent |

The grilling subagent proposed a merge rule for formes that both own and borrow in one group, and a "3x" size check on encounter copies. The main thread showed both premises false: the learnset model forbids owning and borrowing in one group, and each encounter is copied exactly once. The subagent withdrew both.

## Audit

Single mode, Claude seat (Haiku). Gemini and GPT: skipped.

| Round | Verdict | Score | Problems and outcome |
|---|---|---|---|
| 1 | DISAPPROVE | 5 | Blocking: jsDelivr many-file serving and file-count claims unverified. Fixed by testing `@mdi/svg` (7,453 files, deep file 200, CORS `*`). Blocking: npm "general purpose database" term and unread jsDelivr terms not addressed. Fixed: risks named, fallback given. Minor, fixed: 4.6 MB vs 9.36 MB reconciled, tuple null-level case, event-order evidence, PokeAPI-name caveat, unmeasured copy bytes. Minor, rebutted: report link (the report is written after approval); single pointer (007 says `learnsetFrom` is a list). |
| 2 | DISAPPROVE | 7 | Minor, all fixed: 20 MB limit attribution, 194-row citation, move-learner sizes exclude `events`, budget derivation. |
| 3 | APPROVE | 8 | Minor, fixed: null level is the encoding's choice, not a census fact; proxy sizes cited. |
| 4 | APPROVE | 8 | Minor, fixed: tarball range 4 to 6 MB corrected to 4 to 7 MB. |
| 5 | APPROVE | 9 | None. |

Minor problems declined: none.

## Assumptions and hand-offs

- Sprite model: no images in the tree; `sprites/{speciesId}.json` content is that ticket's call.
- Pipeline and validation: deterministic output, `generatedAt` from the release input, and enforcing the size caps and build checks.
- Client API contract: index fields, the `exports` map, loading mode, rebuilding learn records from tuples, machines and borrowed copies.
- Release and versioning: Pages as a fallback or extra host, a package split, the exact-version pinning advice, and a stored baseline or change report now that data leaves git.
- Unverified: jsDelivr's policy on data-API traffic. Encounter and borrowed-copy sizes are bounded, not measured.
