# Build the Serebii value once from its five cache entries: decision report

## Decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| How is the extract typed once the three fields are required? | keep them optional on a shared type; a `SerebiiExtract` type without the four later parts | `SerebiiExtract`, which `extractSerebii`, `fetchSerebiiPages` and the `fetchSerebii` seam return | implementer |
| Does the extract keep its empty `drops` placeholder? | keep it and overwrite; drop it | dropped, since the `drops` entry always supplies it. An older cached extract that holds the empty placeholder is overwritten the same way | implementer |
| Where do the styles, move effects and drops emptiness checks live? | inline in `fetch`; in the adapter's `check` | in `check`, with the other emptiness checks. `fetch` calls it, so a bad cache still fails, and fake values are now checked too. One difference: an empty styles entry no longer stops before the later entries are read | implementer |
| How do tests replace the effects read, which had no seam? | stub global `fetch`; add `fetchEffects` | added `fetchEffects` beside the other four | implementer |
| What happens to the extract's own `retrieved`? | remove it from the extract; overwrite it | overwritten by the newest entry date, so the extract body and `extractSerebii` stay as they were | implementer |
| Read the entries in parallel? | parallel; in order | in order, so requests to the site stay one at a time | implementer |
| Docs | leave; update "The Serebii pages" | updated, since it said the cache holds one extract | implementer |

## Evidence

- `HEAD` and the working tree were each built `--offline` on one copy of a filled cache: `data/` and both manifests are identical, 228 hits and 0 fetched, and no cache file changed.
- The cache copy merges the newest entry per key from the main checkout and earlier sessions, because the main cache alone misses entries. Its `showdown` entry differs from the committed manifest in both builds alike. The `serebii` entry equals the committed one.
- Typecheck, `bun test tests` (1769 pass), `release fingerprint --check`, `docs:check` and `api-report --check` pass.
- The new date test and the empty-styles rejection failed before the source change.

## Audit

Single mode: Gemini weekly quota used up, Copilot 17 credits. Round 1: Claude seat (`haiku`) APPROVE, 9, no problems. None declined.

## Gates

Auto mode, child of wayfinder-master: the commit gate was not asked, CI was skipped (billing-blocked), and the branch is not merged.
