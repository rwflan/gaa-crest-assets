# GAA crest assets

This repository is the public asset origin for GAA team crests. It holds
the images, the register and the pipeline that collects and normalises
them, so a refresh needs nothing but this repository.

Published base URL:
https://raw.githubusercontent.com/rwflan/gaa-crest-assets/main/dist

## What is here

- `crests/clubs/<slug>.png` - 1323 club crests, each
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
| Antrim | Ulster | 47/47 | pending | pending |
| Armagh | Ulster | 47/47 | pending | pending |
| Carlow | Leinster | 8/8 | pending | pending |
| Cavan | Ulster | 41/41 | pending | pending |
| Clare | Munster | pending | pending | pending |
| Cork | Munster | 169/169 | pending | pending |
| Derry | Ulster | pending | pending | pending |
| Donegal | Ulster | 40/40 | pending | pending |
| Down | Ulster | 48/48 | pending | pending |
| Dublin | Leinster | pending | pending | pending |
| Fermanagh | Ulster | pending | pending | pending |
| Galway | Connacht | 85 imported | 41 imported | 35 imported |
| Kerry | Munster | 70/70 | pending | pending |
| Kildare | Leinster | 48/48 | 40/40 | 26/26 |
| Kilkenny | Leinster | 41/41 | pending | 34/34 |
| Laois | Leinster | 48/48 | 19/19 | pending |
| Leitrim | Connacht | 25 imported | 19 imported | 0 imported |
| Limerick | Munster | pending | pending | pending |
| Longford | Leinster | pending | pending | pending |
| Louth | Leinster | pending | pending | pending |
| Mayo | Connacht | 60 imported | 35 imported | 4 imported |
| Meath | Leinster | pending | pending | pending |
| Monaghan | Ulster | 32/32 | pending | pending |
| Offaly | Leinster | pending | pending | pending |
| Roscommon | Connacht | 32 imported | 7 imported | 6 imported |
| Sligo | Connacht | 26 imported | 21 imported | 0 imported |
| Tipperary | Munster | 71/71 | pending | pending |
| Tyrone | Ulster | 52/52 | pending | pending |
| Waterford | Munster | pending | pending | pending |
| Westmeath | Leinster | 46/46 | pending | pending |
| Wexford | Leinster | pending | pending | pending |
| Wicklow | Leinster | pending | pending | pending |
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
