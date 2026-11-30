# Crest expansion plan

## Goal

Hold a crest for every team that can appear in GAA results coverage: every
affiliated club in all 32 counties, plus the county boards, the LGFA and
camogie clubs, and the overseas and British boards. "All possible" is the
target; the work is delivered county by county and code by code so that
coverage is measurable at every step.

This repository is the public asset origin, so it now also owns the scraping
and normalisation pipeline. The results service describes the standards and
the resolver vocabulary; it is no longer required to run a scrape.

## Definition of done for a county and code

A county/code is **complete** when:

1. Its official directory is configured in `sources/counties.mjs`.
2. Every club the directory publishes has been discovered.
3. Every discovered crest has been downloaded, sanitised and normalised to the
   standards below, and written to `dist/crests/clubs/`.
4. The register (`dist/crests/registry.json`) records the source page, source
   format and size, licence note, retrieval date, output size, byte count and
   SHA-256 checksums for both derivatives.
5. `pnpm validate` passes and the coverage report shows no gaps for that
   county/code.
6. Amalgamations, second teams and renamed clubs are recorded rather than
   silently dropped, and any club without artwork is listed as a gap.

## Standards (the existing library contract)

- Stored format: PNG, metadata stripped, transparency preserved.
- Portal asset: longest side at most **192 px**, trimmed to the artwork with a
  4% margin, lightly optically centred. Never upscaled.
- Forum asset: **112 × 112 px** canvas, artwork fitted to a 100 px bounding
  circle so narrow shields and round crests carry similar visual weight.
- Backgrounds: flat backgrounds connected to an image corner are removed by
  flood fill; enclosed white detail is preserved. An image whose entire
  artwork would be erased is rejected instead.
- Unusable inputs (unknown signature, under 32 px, blank after trimming) are
  rejected and reported, never stored.
- Filenames: `<county>-<code>-<club-slug>.png` and `-post.png`, lowercase
  ASCII. County and fallback assets keep their existing names.
- Register IDs: `club:<county>-<code>-<club-slug>`, `county:<slug>`,
  `fallback:gaa`.

## Rollout order

Work proceeds one province at a time, one county at a time, and within a county
one code at a time (GAA first, then LGFA, then camogie). A code is only started
when its directory source is identified; otherwise it is recorded as a gap.

| Phase | Scope                                                                                                           | Status                            |
| ----- | --------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| 0     | Tooling, standards, validation, coverage reporting                                                              | done                              |
| 1     | Connacht: Roscommon, Mayo, Galway, Sligo, Leitrim                                                               | imported from the service library |
| 2     | Leinster: Carlow, Dublin, Kildare, Kilkenny, Laois, Longford, Louth, Meath, Offaly, Westmeath, Wexford, Wicklow | in progress                       |
| 3     | Munster: Clare, Cork, Kerry, Limerick, Tipperary, Waterford                                                     | in progress                       |
| 4     | Ulster: Antrim, Armagh, Cavan, Derry, Donegal, Down, Fermanagh, Monaghan, Tyrone                                | in progress                       |
| 5     | Britain and overseas: London, Lancashire, Warwickshire, New York                                                | pending                           |
| 6     | Second passes: missing artwork, amalgamations, Irish aliases                                                    | pending                           |

The first implementation pass added 927 crests from 19 county/code sources;
the second added a further 550 from 11 more sources (Clare, Dublin,
Fermanagh, Meath, Offaly, Waterford, Wexford and Wicklow GAA, plus Antrim,
Longford and Meath LGFA). The library now holds 1,873 club crests.

A third pass added a further 139 crests: Carlow's remaining directory pages
(18), Longford's CSS crest tiles (22), and Clubinfo.ie crest archives for
Louth, Derry, Limerick and 23 other counties with duplicate checking (99).
The library now holds 2,012 club crests.

A fourth pass closed the name-variant gaps and swept the archives again: 77
hand-verified entries in `sources/aliases.mjs` (Irish names, parish shorts,
nicknames and directory typos, each checked before it was added), tolerant
roster matching for punctuation, spacing and single-letter typos, the
Clubinfo.ie small-crest files with large-variant fallback (18 more Limerick
crests plus Kevin Lynch's, Brosna Gaels and St Mullin's), three Armagh clubs
whose directory titles end in "_logo", and proper names for nine
file-titled Armagh crests (two non-crest images removed). The library now
holds 2,038 club crests.

`reports/coverage.md` is generated from both the source register and
`sources/rosters.json`, an external list of affiliated clubs used only to
name gaps. It lists 166 clubs still without a crest, almost all of them
clubs whose board publishes no artwork and which no archive covers
(Limerick 37, Louth 27, Derry 22, Tyrone 16, Armagh 14, Antrim 12). Those
need club-level sources: the club's own site or social pages.

Counties that share the same county-board platform are handled by one adapter,
which is why the Leinster and Ulster phases move quickly: the WordPress club
card directory is used by Cavan, Donegal, Down, Kerry, Kildare, Kilkenny,
Laois, Monaghan, Tipperary, Tyrone and Westmeath.

## Sources register

`sources/counties.mjs` is the single list of county, code and directory. Each
entry names an adapter (`wordpress-cards`, `sportlomo-grid`, `antrim-assets`,
`wp-image-title`, `wp-alt-images`, `manual`) and a status: `ready`, `pending`
(no usable directory yet) or `blocked` (directory exists but publishes no
crest artwork). The coverage report is generated from it, so a pending county
is visible rather than forgotten.

## Per-county procedure

```sh
pnpm coverage                       # see the current gap list
pnpm scrape --county=kildare --code=gaa --dry-run
pnpm scrape --county=kildare --code=gaa
pnpm validate
pnpm coverage
```

Review the dry run: names, source URLs and skipped images. Run for real, spot
check the output, then commit the images and register in one change. Repeat for
LGFA and camogie once their directory is configured.

## Guard rails

- Downloads are cached under `.cache/` and spaced out with retries; the source
  sites are treated politely.
- A failed download or an unusable image fails the run, so a partial scrape is
  never published silently. Existing assets are kept when a run fails.
- Validation rejects duplicate IDs, checksum drift, wrong dimensions, missing
  derivatives, unregistered files and non-PNG payloads.
- The register is additive for existing entries: re-running a county only
  replaces that county/code's own assets.
- Each crest remains the property of its club or county board. The register
  records the source page and licence note for every image; inclusion only
  identifies the team in results coverage.

## Integration with the results service

The service resolves names against its crest manifest and mirrors its library
here. Until the service imports this register, a county/code added here is
usable by direct URL but not yet by fixture name. The follow-up integration is
to make the service's crest library import this register (and its images)
instead of regenerating a smaller one, so a publish cannot prune new crests.
That work is tracked as phase 0 completion in the service repository;
`INTEGRATION.md` records the contract this repository guarantees.
