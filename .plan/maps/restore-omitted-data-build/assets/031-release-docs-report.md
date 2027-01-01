# Finish NOTICE, LICENSE-DATA, limitations and README: decision report

## Decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| `NOTICE` layout ("one NOTICE with new sections") | Keep the flat list and append; group by kind of source | Grouped: sources with a licence, game data read as numbers, community sites, game text, trademarks. Each source is listed once. | agent (auto mode) |
| "Every source is named" check | Check by hand; a test | `tests/release/notice.test.ts`: a new manifest source fails it until it has a name and a `NOTICE` line | agent |
| Two Bulbapedia sections in `LICENSE-DATA` | Keep; merge | Merged | agent |
| Two copies of the `### Added` and `### Breaking (API)` headings in `CHANGELOG.md` | Keep; merge | Merged, and entries that a later change in the same release overtook were corrected | agent |
| How to get a tree to measure | Live build; offline build from the cache | Offline: it passed, so no request was made to Bulbapedia. Committed `manifests/` were not touched (ticket 034). | agent |
| Installed size figure | `du` on this compressed ZFS (47 MB); bytes and 4 KiB blocks | 116 MB of files, about 167 MB in 4 KiB blocks | agent |

## Measurements (2027-01-01, offline build from the local cache)

- npm tarball: 12,171,225 bytes. Unpacked: 116.0 MB. Files: 18,414.
- `npm install` of the local tarball into an empty project, empty npm cache, three runs: 22.6, 22.2 and 22.7 s (npm 11.21.3, Node 26, Linux, 16 threads, ZFS). No download is included.
- Packed README: 26,619 bytes (limit 60,000).

**Size warning.** The tarball is over the 12 MB warning line of ticket 014 (fails over 15 MB). Unpacked is under its 120 MB warning. Nothing was cut and no limit was changed.

## Audit

Claude seat (`claude-opus-5-6`), round 1: APPROVE, 8. Two minor problems, both fixed: the Pokéwalker file's attribution in `NOTICE`, and two pret uses missing from `LICENSE-DATA`.

Gemini seat: skipped, weekly quota used up.

GPT seat: `gpt-6.1-sol` is no longer offered by GitHub Copilot, so Copilot's `default` model sat. It reports its model as unknown, so it may not be a GPT model.
