# GAA crest assets

This repository is the public asset origin for GAA team crests. It holds
the images, the register and the pipeline that collects and normalises
them, so a refresh needs nothing but this repository.

Published base URL:
https://raw.githubusercontent.com/rwflan/gaa-crest-assets/main/dist

## What is here

- `crests/clubs/<slug>.png` - 1873 club crests, each
  alongside the 112px square `<slug>-post.png` derivative that ProBoards
  posts embed.
- `crests/counties/<slug>.png` - 36 county boards,
  including London, New York, Lancashire and Warwickshire.
- `crests/fallback/gaa-logo.png` - the GAA mark used for amalgamations,
  second teams and any name with no crest of its own.
- `crests/registry.json` - the register: names, aliases, source pages,
  licences, sizes and SHA-256 checksums for every stored image.

## Standards

- PNG, metadata stripped, transparency preserved.
- Portal asset: longest side at most 192px, trimmed
  to the artwork with a 4% margin.
- Forum asset: 112x112px canvas, artwork fitted to a
  100px bounding circle.
- Flat backgrounds connected to an image corner are flood-filled away;
  enclosed white detail is kept.

## Coverage

County by county and code by code. `registered/discovered` is what this
library holds against what the source directory published; `pending` means
no usable directory has been identified yet.

| County | Province | GAA | LGFA | Camogie |
| ------ | -------- | --- | ---- | ------- |
| Antrim | Ulster | 47/104 (19 gap) | 35/35 | pending |
| Armagh | Ulster | 47/122 (56 gap) | pending | pending |
| Carlow | Leinster | 8/28 (18 gap) | pending | pending |
| Cavan | Ulster | 41/48 (3 gap) | pending | pending |
| Clare | Munster | 52/74 (4 gap) | pending | pending |
| Cork | Munster | 169/204 (16 gap) | pending | pending |
| Derry | Ulster | pending | pending | pending |
| Donegal | Ulster | 40/74 (6 gap) | pending | pending |
| Down | Ulster | 48/60 (7 gap) | pending | pending |
| Dublin | Leinster | 87/172 (7 gap) | pending | pending |
| Fermanagh | Ulster | 23/40 | pending | pending |
| Galway | Connacht | 85 imported | 41 imported | 35 imported |
| Kerry | Munster | 70/94 (16 gap) | pending | pending |
| Kildare | Leinster | 48/59 (9 gap) | 40/40 | 26/26 |
| Kilkenny | Leinster | 41/52 (2 gap) | pending | 34/34 |
| Laois | Leinster | 48/61 (3 gap) | 19/19 | pending |
| Leitrim | Connacht | 25 imported | 19 imported | 0 imported |
| Limerick | Munster | pending | pending | pending |
| Longford | Leinster | pending | 16/16 | pending |
| Louth | Leinster | pending | pending | pending |
| Mayo | Connacht | 60 imported | 35 imported | 4 imported |
| Meath | Leinster | 60/74 | 51/51 | pending |
| Monaghan | Ulster | 32/47 (14 gap) | pending | pending |
| Offaly | Leinster | 41/51 (6 gap) | pending | pending |
| Roscommon | Connacht | 32 imported | 7 imported | 6 imported |
| Sligo | Connacht | 26 imported | 21 imported | 0 imported |
| Tipperary | Munster | 71/106 (10 gap) | pending | pending |
| Tyrone | Ulster | 52/108 (24 gap) | pending | pending |
| Waterford | Munster | 103/118 (11 gap) | pending | pending |
| Westmeath | Leinster | 46/60 (1 gap) | pending | pending |
| Wexford | Leinster | 44/79 (15 gap) | pending | pending |
| Wicklow | Leinster | 38/76 (4 gap) | pending | pending |
| London | Britain and overseas | pending | pending | pending |
| New York | Britain and overseas | pending | pending | pending |
| Lancashire | Britain and overseas | pending | pending | pending |
| Warwickshire | Britain and overseas | pending | pending | pending |

The full report is in `reports/coverage.md` at the repository root.

## Sources

The source register is `sources/counties.mjs`: one entry per county and
code, naming the official directory and the adapter that understands it.
Each asset in the register records its own source URL and licence note.
County and club crests remain the property of their boards and clubs.

## Refreshing

```sh
pnpm coverage                                  # county/code gap report
pnpm scrape --county=kildare --code=gaa --dry-run
pnpm scrape --county=kildare --code=gaa
pnpm scrape --force --code=gaa                 # every ready GAA source
pnpm validate                                  # standards and register checks
```

## How a team resolves to a crest

The results service resolves a fixture name in this order: a registered
name or alias, a county club matched on the post abbreviation rules, a
county name, otherwise the GAA mark. Amalgamations take the GAA mark.
Qualified aliases such as `<club> <county> GAA` keep identically named
clubs in different counties apart.

Each crest remains the property of its club or county board, and inclusion
here identifies the team in results coverage only. It does not imply
affiliation or endorsement.
