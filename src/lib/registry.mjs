import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import {
  CREED,
  crestRoot,
  indexPath,
  readmeFile,
  registryFile,
  STANDARDS,
} from "./util.mjs";

const KIND_ORDER = { club: 0, county: 1, fallback: 2 };

export const emptyRegistry = () => ({
  generatedFrom: {
    repository: "https://github.com/rwflan/gaa-crest-assets",
    repositoryVisibility: "public",
    path: "dist/crests",
    retrievedAt: new Date().toISOString(),
  },
  standards: {
    format: STANDARDS.format,
    crestMaxPixels: STANDARDS.crestMaxPixels,
    postCanvasPixels: STANDARDS.postCanvasPixels,
    postArtPixels: STANDARDS.postArtPixels,
  },
  counts: { clubs: 0, counties: 0, fallback: 0 },
  assets: [],
});

export const loadRegistry = async () => {
  if (!existsSync(registryFile)) return emptyRegistry();
  return JSON.parse(await readFile(registryFile, "utf8"));
};

const countAssets = (assets) => ({
  clubs: assets.filter((asset) => asset.kind === "club").length,
  counties: assets.filter((asset) => asset.kind === "county").length,
  fallback: assets.filter((asset) => asset.kind === "fallback").length,
});

const GENERIC_ALIASES = new Set(["club", "clubs", "home", "all clubs"]);

export const saveRegistry = async (registry) => {
  const assets = registry.assets
    .map((asset) => ({
      ...asset,
      aliases: (asset.aliases ?? []).filter(
        (alias) => !GENERIC_ALIASES.has(alias.toLowerCase()),
      ),
    }))
    .sort(
      (left, right) =>
        (KIND_ORDER[left.kind] ?? 9) - (KIND_ORDER[right.kind] ?? 9) ||
        left.id.localeCompare(right.id),
    );
  const next = {
    ...registry,
    generatedFrom: {
      repository: "https://github.com/rwflan/gaa-crest-assets",
      repositoryVisibility: "public",
      path: "dist/crests",
      retrievedAt: new Date().toISOString(),
    },
    standards: {
      format: STANDARDS.format,
      crestMaxPixels: STANDARDS.crestMaxPixels,
      postCanvasPixels: STANDARDS.postCanvasPixels,
      postArtPixels: STANDARDS.postArtPixels,
    },
    counts: countAssets(assets),
    assets,
  };
  await mkdir(dirname(registryFile), { recursive: true });
  await writeFile(registryFile, JSON.stringify(next, null, 2) + "\n");
  return next;
};

export const mergeAsset = (registry, asset) => {
  const index = registry.assets.findIndex((entry) => entry.id === asset.id);
  if (index >= 0) registry.assets[index] = asset;
  else registry.assets.push(asset);
};

export const removeAssets = (registry, predicate) => {
  const removed = registry.assets.filter((asset) => predicate(asset));
  registry.assets = registry.assets.filter((asset) => !predicate(asset));
  return removed;
};

const coverageRows = (coverage) => {
  if (!coverage?.counties) return [];
  return coverage.counties.map((county) => {
    const cells = ["gaa", "lgfa", "camogie"].map((code) => {
      const entry = county.codes[code] ?? {};
      if (entry.status === "pending") return "pending";
      if (entry.status === "blocked") return "blocked";
      if (entry.status === "imported") return `${entry.registered} imported`;
      return `${entry.registered}/${entry.discovered}${entry.missing?.length ? ` (${entry.missing.length} gap)` : ""}`;
    });
    return `| ${county.name} | ${county.province} | ${cells.join(" | ")} |`;
  });
};

const coverageSection = (coverage) => {
  const rows = coverageRows(coverage);
  if (!rows.length) return "";
  return [
    "## Coverage",
    "",
    "County by county and code by code. `registered/discovered` is what this",
    "library holds against what the source directory published; `pending` means",
    "no usable directory has been identified yet.",
    "",
    "| County | Province | GAA | LGFA | Camogie |",
    "| ------ | -------- | --- | ---- | ------- |",
    ...rows,
    "",
    "The full report is in `reports/coverage.md` at the repository root.",
    "",
  ].join("\n");
};

export const buildReadme = (registry, coverage) =>
  [
    "# GAA crest assets",
    "",
    "This repository is the public asset origin for GAA team crests. It holds",
    "the images, the register and the pipeline that collects and normalises",
    "them, so a refresh needs nothing but this repository.",
    "",
    "Published base URL:",
    "https://raw.githubusercontent.com/rwflan/gaa-crest-assets/main/dist",
    "",
    "## What is here",
    "",
    `- \`crests/clubs/<slug>.png\` - ${registry.counts.clubs} club crests, each`,
    "  alongside the 112px square `<slug>-post.png` derivative that ProBoards",
    "  posts embed.",
    `- \`crests/counties/<slug>.png\` - ${registry.counts.counties} county boards,`,
    "  including London, New York, Lancashire and Warwickshire.",
    `- \`crests/fallback/gaa-logo.png\` - the GAA mark used for amalgamations,`,
    "  second teams and any name with no crest of its own.",
    "- `crests/registry.json` - the register: names, aliases, source pages,",
    "  licences, sizes and SHA-256 checksums for every stored image.",
    "",
    "## Standards",
    "",
    `- PNG, metadata stripped, transparency preserved.`,
    `- Portal asset: longest side at most ${STANDARDS.crestMaxPixels}px, trimmed`,
    "  to the artwork with a 4% margin.",
    `- Forum asset: ${STANDARDS.postCanvasPixels}x${STANDARDS.postCanvasPixels}px canvas, artwork fitted to a`,
    `  ${STANDARDS.postArtPixels}px bounding circle.`,
    "- Flat backgrounds connected to an image corner are flood-filled away;",
    "  enclosed white detail is kept.",
    "",
    coverageSection(coverage),
    "## Sources",
    "",
    "The source register is `sources/counties.mjs`: one entry per county and",
    "code, naming the official directory and the adapter that understands it.",
    "Each asset in the register records its own source URL and licence note.",
    "County and club crests remain the property of their boards and clubs.",
    "",
    "## Refreshing",
    "",
    "```sh",
    "pnpm coverage                                  # county/code gap report",
    "pnpm scrape --county=kildare --code=gaa --dry-run",
    "pnpm scrape --county=kildare --code=gaa",
    "pnpm scrape --force --code=gaa                 # every ready GAA source",
    "pnpm validate                                  # standards and register checks",
    "```",
    "",
    "## How a team resolves to a crest",
    "",
    "The results service resolves a fixture name in this order: a registered",
    "name or alias, a county club matched on the post abbreviation rules, a",
    "county name, otherwise the GAA mark. Amalgamations take the GAA mark.",
    "Qualified aliases such as `<club> <county> GAA` keep identically named",
    "clubs in different counties apart.",
    "",
    CREED,
    "",
  ].join("\n");

const indexPage = (registry) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>GAA crest assets</title>
    <style>
      body {
        font-family: system-ui, sans-serif;
        max-width: 40rem;
        margin: 3rem auto;
        padding: 0 1.5rem;
        line-height: 1.6;
        color: #17222d;
      }
      h1 { margin-bottom: 0.5rem; }
      li { margin: 0.25rem 0; }
    </style>
  </head>
  <body>
    <h1>GAA crest assets</h1>
    <p>
      This origin serves the ${registry.counts.clubs} club, ${registry.counts.counties} county and
      ${registry.counts.fallback} fallback crest image embedded in GAA results posts.
      It is a generated library: images are collected from official
      directories and normalised by the pipeline in this repository.
    </p>
    <ul>
      <li><a href="crests/registry.json">crests/registry.json</a> - the register behind the images</li>
      <li><a href="crests/README.md">crests/README.md</a> - standards, sources and coverage</li>
    </ul>
    <p>Each crest remains the property of its club or county board, and inclusion here identifies the team in results coverage only.</p>
  </body>
</html>
`;

export const writeDocs = async (registry, coverage) => {
  await mkdir(crestRoot, { recursive: true });
  await writeFile(readmeFile, buildReadme(registry, coverage));
  await writeFile(indexPath, indexPage(registry));
};
