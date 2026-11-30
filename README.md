# GAA crest assets

The public crest library for GAA results coverage, and the pipeline that builds
it. Images are served from
`https://raw.githubusercontent.com/rwflan/gaa-crest-assets/main/dist`.

This repository is self-contained: it discovers clubs from official county
directories, downloads their crests, normalises them to one standard, writes
the register and reports coverage. It does not need the results service
repository to run a scrape.

## Commands

```sh
pnpm install
pnpm coverage                                # county/code gap matrix
pnpm scrape --county=kildare --code=gaa --dry-run
pnpm scrape --county=kildare --code=gaa
pnpm scrape --code=gaa                       # every ready GAA source
pnpm scrape --force --county=down --code=gaa # re-download and re-normalise
pnpm validate                                # standards, checksums, orphans
node scripts/build-rosters.mjs               # refresh the external gap list
pnpm coverage                                # name clubs still without crests
pnpm test
```

`pnpm check` runs validation and tests; `ci/local` is the merge gate.

## Layout

| Path                        | Purpose                                                        |
| --------------------------- | -------------------------------------------------------------- |
| `dist/crests/clubs/`        | club crests and `-post.png` forum derivatives                  |
| `dist/crests/counties/`     | county board crests                                            |
| `dist/crests/fallback/`     | the GAA mark                                                   |
| `dist/crests/registry.json` | names, aliases, sources, licences, sizes and SHA-256 checksums |
| `dist/crests/README.md`     | generated standards, coverage and source summary               |
| `sources/counties.mjs`      | the county/code source register and adapters                   |
| `sources/rosters.json`      | external club names used to report gaps                        |
| `sources/counties.mjs`      | also lists duplicate-checked third-party mirror directories    |
| `src/lib/`                  | fetch, extract, normalise, register, coverage and validation   |
| `reports/coverage.md`       | generated county-by-code coverage report                       |
| `PLAN.md`                   | the rollout plan this pipeline implements                      |
| `INTEGRATION.md`            | how the results service should consume this register           |

## Standards

- PNG, metadata stripped, transparency preserved.
- Portal asset: longest side at most 192 px, trimmed to the artwork with a 4%
  margin and lightly optically centred. Never upscaled.
- Forum asset: 112 × 112 px canvas, artwork fitted to a 100 px bounding circle.
- Flat backgrounds connected to an image corner are flood-filled away while
  enclosed white detail is kept. Unusable inputs are rejected, not stored.
- Filenames and IDs are `<county>-<code>-<club-slug>` so identically named
  clubs in different counties never collide.

## Adding a county or code

1. Add the directory to `sources/counties.mjs` with the right adapter and
   status `ready`.
2. Dry-run it: `pnpm scrape --county=<slug> --code=<code> --dry-run`.
3. Scrape, inspect the contact sheet or a sample of files, then `pnpm validate`.
4. Commit the images, register and reports together.

Each crest remains the property of its club or county board. Inclusion here
identifies the team in results coverage only; it does not imply affiliation or
endorsement.
