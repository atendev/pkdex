# Hosting limits for a static JSON tree (checked 2026-12-01)

## jsDelivr (npm and /gh/)
| Fact | Value | Source |
|---|---|---|
| Package size | >150 MB not supported by default; higher limit via issue | https://github.com/jsdelivr/jsdelivr (README, Restrictions) |
| Per-file size | 20 MB for GitHub files; no npm per-file limit stated | same |
| File count | none stated | same |
| Versioned URL cache | 1 year headers, permanent S3 copy. Observed: `public, max-age=31536000, s-maxage=31536000, immutable` | README Caching; curl on cdn.jsdelivr.net/npm/lodash@4.17.21/package.json |
| Alias/@latest/range cache | 7 days on CDN. Observed on `lodash@4`: `max-age=604800, s-maxage=43200` | README Caching; curl |
| Branch cache (gh) | 12 hours | README Caching |
| Purge | API; semver releases only, not static files, rate limited, access by emailing d@jsdelivr.com; clears CDN only | README Purge cache |
| Bandwidth/fair use | "no bandwidth limits or premium features"; no data-API policy on page | README |
| CORS | `access-control-allow-origin: *` observed (also `expose-headers: *`) | curl |
| Serves all tarball files | not stated; files served by path from the package. HTML served as text/plain | README |

Unverified: file-count limit; jsDelivr fair-use/ToS text for data-API use (only the README was readable; the /terms page was not fetched); that /npm/ serves every tarball file (not tested on a many-file package); /gh/ per-repo limits beyond 150 MB.

## npm registry
| Fact | Value | Source |
|---|---|---|
| Max tarball/unpacked size | no limit stated in docs | https://docs.npmjs.com/cli/v10/configuring-npm/package-json |
| File count limit | none stated | same |
| Usage terms | no size or bandwidth cap; do not strain infrastructure, 5M requests/month by one party is not reasonable; "using the Public Registry as a general purpose database is not allowed" | https://docs.npmjs.com/policies/open-source-terms |
| CORS (registry metadata) | `access-control-allow-origin: *`, `cache-control: public, max-age=300` | curl registry.npmjs.org/lodash |

Unverified: any hard publish size limit (community reports of ~100-200 MB exist, no primary source); tarball CDN CORS (registry.npmjs.org tarballs not tested; registry is not meant as a browsing host).

## GitHub Pages
| Fact | Value | Source |
|---|---|---|
| Site size | published site max 1 GB; repo recommended 1 GB | https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits |
| Bandwidth | soft limit 100 GB/month | same |
| Build/deploy | 10 min timeout; soft 10 builds/hour (not for custom Actions workflows) | same |
| Rate limiting | HTTP 429 possible | same |
| Per-file / file count | not stated | same |
| API-host use | page does not address it; not allowed as free hosting for commercial SaaS/online business | same |
| CORS | `access-control-allow-origin: *`, `cache-control: max-age=600` observed on pages.github.com | curl |

Unverified: per-file limit; explicit permission to serve JSON API traffic; CORS on a user-site github.io (tested only pages.github.com).

## Checked by the main thread (2026-12-01)

- jsDelivr `/npm/` serves files from a many-file package. `@mdi/svg@7.4.47` has 7,453 files by the jsDelivr data API (`data.jsdelivr.com/v1/packages/npm/@mdi/svg@7.4.47?structure=flat`). A deep file (`svg/zodiac-aquarius.svg`) returned HTTP 200 with `access-control-allow-origin: *`.
- jsDelivr README "Restrictions" lists only the 150 MB package and 20 MB GitHub file limits and the `text/plain` HTML rule. Its terms page renders client-side and could not be read, so a usage policy for data-API traffic stays unverified.
