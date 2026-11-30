# Results-service integration

`rwflan/gaa-crest-assets` is now the crest library and the pipeline that
maintains it. The results service still has its own copy in
`apps/web/public/crests` and mirrors that copy here with
`scripts/sync-crest-assets.mts`.

That direction has to change before the service next publishes, because the
mirror script prunes any file the service register does not reference. A
publish from the old library would delete every crest added here.

## Contract this repository guarantees

- Images live at `/crests/clubs/<id>.png` and
  `/crests/clubs/<id>-post.png`, plus `/crests/counties/` and
  `/crests/fallback/gaa-logo.png` relative to `dist/`.
- `dist/crests/registry.json` is the register. Every asset has:
  `id`, `kind`, `county` and `code` (clubs), `name`, `aliases`, `sourceUrl`,
  `sourcePage`, `sourceLabel`, `sourceFormat`, `sourceWidth`, `sourceHeight`,
  `sourceBytes`, `licence`, `retrievedAt`, `file`, `width`, `height`, `bytes`,
  `sha256`, `postFile`, `postWidth`, `postHeight`, `postBytes`, `postSha256`.
- Counts and checksums are verified by `pnpm validate`; `ci/local` is the gate.

## Required service change

Replace the mirror direction with an import:

1. Read `registry.json` from a pinned commit of this repository (or from the
   published raw URL in a scheduled job).
2. Copy the referenced images into `apps/web/public/crests`.
3. Regenerate `apps/api/src/crest-manifest.ts` from the register instead of
   scraping a smaller list.
4. Keep `crests:publish:check` as a one-way drift check: the service library
   must match the imported commit, not the other way round.

Until that lands, do not run `pnpm crests:publish` in the service repository:
it will prune this library. `crests:publish:check` will report the new crests
as `extra` and fail, which is the expected warning that the import is
outstanding.
