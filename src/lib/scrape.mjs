import { mkdir, readdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  configuredSources,
  countyBySlug,
  counties,
} from "../../sources/counties.mjs";
import { curatedAliasesFor } from "../../sources/aliases.mjs";
import { extractCandidates } from "./extract.mjs";
import { fetchBuffer, fetchText } from "./http.mjs";
import { normaliseCrest, UnusableImageError } from "./image.mjs";
import { computeCoverage, writeCoverage } from "./coverage.mjs";
import {
  loadRegistry,
  mergeAsset,
  removeAssets,
  saveRegistry,
  writeDocs,
} from "./registry.mjs";
import {
  absoluteUrl,
  aliasFromSlug,
  aliasesFor,
  clubsRoot,
  codeLabel,
  confidentMatch,
  CODES,
  reportsRoot,
  sha256,
  slugify,
} from "./util.mjs";

const slugFor = (candidate, county, code, taken) => {
  const hint = candidate.slugHint?.split("/").filter(Boolean).pop();
  const fromHint = hint && /^[a-z0-9-]+$/i.test(hint) ? hint : "";
  const base = slugify(fromHint || candidate.name) || "crest";
  let slug = `${county.slug}-${code}-${base}`;
  if (slug.length > 90) slug = slug.slice(0, 90).replace(/-+$/, "");
  let suffix = 2;
  while (taken.has(slug)) {
    slug = `${county.slug}-${code}-${base}-${suffix}`;
    suffix += 1;
  }
  taken.add(slug);
  return slug;
};

const writeDerivative = async (file, buffer) => {
  await mkdir(clubsRoot, { recursive: true });
  await writeFile(join(clubsRoot, file), buffer);
  return {
    bytes: buffer.byteLength,
    sha256: sha256(buffer),
  };
};

const readCandidateImage = async (candidate, { force }) => {
  const urls = [candidate.url, candidate.fallbackUrl].filter(
    (value, index, all) => value && all.indexOf(value) === index,
  );
  let lastError;
  for (const url of urls) {
    try {
      return { url, buffer: await fetchBuffer(url, { force }) };
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError ?? new Error("no downloadable image URL");
};

const dedupeCandidates = (candidates, source) => {
  const excluded = new Set(
    (source.exclude ?? []).map((value) => value.toLowerCase()),
  );
  const byName = new Map();
  for (const candidate of candidates) {
    const name = candidate.name.trim();
    if (excluded.has(name.toLowerCase())) continue;
    const key = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
    if (!key) continue;
    const existing = byName.get(key);
    if (!existing) {
      byName.set(key, candidate);
      continue;
    }
    if (existing.url === candidate.url) continue;
    // The same club can appear twice in a directory (for example under two
    // codes). Keep the first and merge the page URL as provenance.
    existing.aliases = [
      ...new Set([
        ...(existing.aliases ?? []),
        ...(candidate.aliases ?? []),
        name,
      ]),
    ];
  }

  // One image can be published under a short and a long club name. Keep the
  // longer, more explicit name and carry the other as an alias.
  const byUrl = new Map();
  for (const candidate of byName.values()) {
    const existing = byUrl.get(candidate.url);
    if (!existing) {
      byUrl.set(candidate.url, candidate);
      continue;
    }
    const [keep, other] =
      candidate.name.length > existing.name.length
        ? [candidate, existing]
        : [existing, candidate];
    keep.aliases = [...new Set([...(keep.aliases ?? []), other.name])];
    byUrl.set(candidate.url, keep);
  }
  return [...byUrl.values()];
};

const storeCandidate = async ({ registry, candidate, source, slug, force }) => {
  const { county, code } = source;
  const { url, buffer } = await readCandidateImage(candidate, { force });
  const normalised = await normaliseCrest(buffer);
  const crestFile = `${slug}.png`;
  const postFile = `${slug}-post.png`;
  const crest = await writeDerivative(crestFile, normalised.crest.buffer);
  const post = await writeDerivative(postFile, normalised.post.buffer);
  const asset = {
    id: `club:${slug}`,
    kind: "club",
    county: county.slug,
    code,
    sourceId: source.id ?? code,
    name: candidate.name,
    aliases: [
      ...new Set(
        [
          ...aliasesFor(candidate.name, county.name, code),
          aliasFromSlug(candidate.pageUrl ?? candidate.slugHint),
          ...(candidate.aliases ?? []),
          ...curatedAliasesFor(county.slug, code, candidate.name),
        ].filter(Boolean),
      ),
    ],
    sourceUrl: url,
    sourcePage: candidate.pageUrl ?? source.url,
    sourceLabel: source.label,
    sourceFormat: normalised.source.format,
    sourceWidth: normalised.source.width,
    sourceHeight: normalised.source.height,
    sourceBytes: normalised.source.bytes,
    licence: `${codeLabel(code)} club crest, used to identify the club (see source page)`,
    retrievedAt: new Date().toISOString(),
    file: `/crests/clubs/${crestFile}`,
    bytes: crest.bytes,
    width: normalised.crest.width,
    height: normalised.crest.height,
    sha256: crest.sha256,
    postFile: `/crests/clubs/${postFile}`,
    postBytes: post.bytes,
    postWidth: normalised.post.width,
    postHeight: normalised.post.height,
    postSha256: post.sha256,
  };
  mergeAsset(registry, asset);
  return asset;
};

const discoveryPath = join(reportsRoot, "discovery.json");

const readDiscovery = async () => {
  try {
    return JSON.parse(
      await (await import("node:fs/promises")).readFile(discoveryPath, "utf8"),
    );
  } catch {
    return {};
  }
};

/** WordPress club directories put later clubs on /page/2/, /page/3/ etc. */
const discoverPages = (html, page, limit) => {
  const origin = new URL(page).origin;
  const basePath = new URL(page).pathname.replace(/\/?$/, "");
  const found = new Set();
  for (const match of html.matchAll(
    /href=["']([^"']*\/page\/\d+\/?(?:[?#][^"']*)?)["']/gi,
  )) {
    const url = absoluteUrl(match[1], page);
    try {
      const parsed = new URL(url);
      if (parsed.origin !== origin) continue;
      if (!parsed.pathname.startsWith(`${basePath}/page/`)) continue;
      found.add(url);
    } catch {
      // Ignore malformed hrefs.
    }
  }
  return [...found]
    .sort((left, right) => {
      const number = (value) => Number(value.match(/\/page\/(\d+)/)?.[1] ?? 0);
      return number(left) - number(right);
    })
    .slice(0, limit);
};

export const scrape = async ({
  countySlugs = [],
  codes = [],
  force = false,
  dryRun = false,
  limit = 0,
  quiet = false,
} = {}) => {
  const log = (...values) => {
    if (!quiet) console.log(...values);
  };
  const wantedCounties = new Set(countySlugs);
  const wantedCodes = new Set(codes);
  for (const slug of wantedCounties)
    if (!countyBySlug.has(slug)) throw new Error(`unknown county "${slug}"`);
  for (const code of wantedCodes)
    if (![...CODES, "gaa-clubinfo"].includes(code))
      throw new Error(`unknown code "${code}"`);

  const sources = configuredSources().filter(
    (source) =>
      (wantedCounties.size === 0 || wantedCounties.has(source.county.slug)) &&
      (wantedCodes.size === 0 ||
        wantedCodes.has(source.code) ||
        wantedCodes.has(source.id)) &&
      (!source.mirror || wantedCodes.size === 0 || wantedCodes.has(source.id)),
  );
  if (!sources.length)
    throw new Error(
      "No ready sources match those filters. Run `pnpm coverage` to see what is pending.",
    );

  const registry = await loadRegistry();
  const discovery = await readDiscovery();
  const taken = new Set(
    registry.assets
      .filter((asset) => asset.file?.startsWith("/crests/clubs/"))
      .map((asset) =>
        asset.file.replace("/crests/clubs/", "").replace(/\.png$/, ""),
      ),
  );
  const failures = [];
  let written = 0;
  let skipped = 0;

  for (const source of sources) {
    const { county, code } = source;
    log(
      `\n${county.name} ${codeLabel(code)} — ${source.label}\n  ${source.url}`,
    );
    let candidates;
    let pages = [source.url];
    try {
      pages = [source.url, ...(source.pages ?? [])];
      const discovered = [];
      const visited = new Set();
      const maxPages = source.maxPages ?? 12;
      for (
        let index = 0;
        index < pages.length && visited.size < maxPages;
        index += 1
      ) {
        const page = pages[index];
        if (visited.has(page)) continue;
        visited.add(page);
        const html = await fetchText(page, { force });
        discovered.push(...extractCandidates({ ...source, url: page }, html));
        for (const next of discoverPages(html, source.url, maxPages)) {
          if (!visited.has(next) && !pages.includes(next)) pages.push(next);
        }
      }
      candidates = dedupeCandidates(
        [
          ...discovered,
          ...(source.extraClubs ?? []).map((club) => ({
            ...club,
            pageUrl: club.pageUrl ?? source.url,
          })),
        ],
        source,
      );
    } catch (error) {
      failures.push(`${county.slug}/${code}: ${error.message}`);
      log(`  failed to read directory: ${error.message}`);
      continue;
    }
    discovery[`${county.slug}/${source.id ?? code}`] = {
      status: "ready",
      source: source.url,
      sourceId: source.id ?? source.code,
      pages,
      capturedAt: new Date().toISOString(),
      names: candidates.map((candidate) => candidate.name).sort(),
    };
    if (!candidates.length) {
      failures.push(`${county.slug}/${code}: no club candidates found`);
      log("  no club candidates found — check the adapter");
      continue;
    }
    log(`  discovered ${candidates.length} club names`);

    if (dryRun) {
      for (const candidate of candidates)
        log(`    ${candidate.name}\n      ${candidate.url}`);
      continue;
    }

    const keep = new Set();
    let sourceWritten = 0;
    let sourceSkipped = 0;
    for (const candidate of candidates) {
      if (limit && written >= limit) break;
      const existing = registry.assets.find(
        (asset) =>
          asset.kind === "club" &&
          asset.county === county.slug &&
          asset.code === code &&
          asset.name.toLowerCase() === candidate.name.toLowerCase(),
      );
      if (!existing && source.skipDuplicates) {
        const duplicate = registry.assets.find(
          (asset) =>
            asset.kind === "club" &&
            asset.county === county.slug &&
            confidentMatch(candidate.name, [
              asset.name,
              ...(asset.aliases ?? []),
            ]),
        );
        if (duplicate) {
          duplicate.aliases = [
            ...new Set([
              ...(duplicate.aliases ?? []),
              candidate.name,
              ...curatedAliasesFor(
                duplicate.county,
                duplicate.code,
                duplicate.name,
              ),
            ]),
          ];
          keep.add(duplicate.id);
          sourceSkipped += 1;
          continue;
        }
      }
      if (existing && !force) {
        existing.aliases = [
          ...new Set(
            [
              ...(existing.aliases ?? []),
              ...aliasesFor(candidate.name, county.name, code),
              aliasFromSlug(candidate.pageUrl ?? candidate.slugHint),
              ...(candidate.aliases ?? []),
              ...curatedAliasesFor(county.slug, code, candidate.name),
            ].filter(Boolean),
          ),
        ];
        keep.add(existing.id);
        sourceSkipped += 1;
        continue;
      }
      const slug = existing
        ? existing.id.replace(/^club:/, "")
        : slugFor(candidate, county, code, taken);
      try {
        const asset = await storeCandidate({
          registry,
          candidate,
          source,
          slug,
          force,
        });
        keep.add(asset.id);
        sourceWritten += 1;
        written += 1;
        log(
          `  + ${asset.name.padEnd(32)} ${asset.sourceFormat} ${asset.sourceWidth}x${asset.sourceHeight} -> ${asset.width}x${asset.height}`,
        );
      } catch (error) {
        const reason =
          error instanceof UnusableImageError
            ? error.message
            : `${candidate.url}: ${error.message}`;
        failures.push(`${county.slug}/${code}/${candidate.name}: ${reason}`);
        log(`  ! ${candidate.name}: ${reason}`);
      }
    }
    skipped += sourceSkipped;
    log(
      `  ${sourceWritten} written, ${sourceSkipped} already registered${limit ? " (limit reached)" : ""}`,
    );

    // Only prune after a complete, clean pass. A failed image or a limited run
    // must never delete a crest that is still valid.
    if (
      !limit &&
      !source.skipDuplicates &&
      failures.every((entry) => !entry.startsWith(`${county.slug}/${code}`))
    ) {
      const runningId = source.id ?? code;
      const removed = removeAssets(
        registry,
        (asset) =>
          asset.kind === "club" &&
          asset.county === county.slug &&
          asset.code === code &&
          assetSourceId(asset, county.sources[code]) === runningId &&
          !keep.has(asset.id),
      );
      for (const asset of removed)
        for (const file of [asset.file, asset.postFile]) {
          if (!file) continue;
          await unlink(
            join(clubsRoot, file.replace("/crests/clubs/", "")),
          ).catch(() => {});
        }
      if (removed.length) log(`  removed ${removed.length} stale entries`);
    }
  }

  if (!dryRun) {
    if (!failures.length) {
      const registered = new Set(
        registry.assets
          .filter((asset) => asset.kind === "club")
          .flatMap((asset) => [asset.file, asset.postFile])
          .filter(Boolean)
          .map((file) => file.replace("/crests/clubs/", "")),
      );
      for (const file of await readdir(clubsRoot).catch(() => [])) {
        if (!file.endsWith(".png") || registered.has(file)) continue;
        await unlink(join(clubsRoot, file));
        log(`  removed orphan ${file}`);
      }
    }
    const saved = await saveRegistry(registry);
    await mkdir(reportsRoot, { recursive: true });
    await writeFile(discoveryPath, JSON.stringify(discovery, null, 2) + "\n");
    const coverage = await computeCoverage(saved, discovery);
    await writeCoverage(coverage);
    await writeDocs(saved, coverage);
    log(
      `\n${written} new crests, ${skipped} already present, ${failures.length} failures.`,
    );
    log(
      `Register: ${saved.counts.clubs} clubs, ${saved.counts.counties} counties.`,
    );
  } else {
    log("\nDry run: nothing was downloaded or written.");
  }

  if (failures.length) {
    log("\nFailures:");
    for (const failure of failures) log(`  - ${failure}`);
    return { written, skipped, failures, registry };
  }
  return { written, skipped, failures, registry };
};

/**
 * Which source owns an asset for pruning. Mirror sources (the Clubinfo.ie
 * archives) are additive: a rescan of the main directory must never delete
 * their assets, and a mirror rescan must never delete the main directory's.
 * Assets stored before source IDs existed are attributed by their source
 * page: a Clubinfo.ie page under a non-Clubinfo main source is a mirror
 * asset.
 */
export const assetSourceId = (asset, mainSource) => {
  if (asset.sourceId) return asset.sourceId;
  if (mainSource?.adapter === "clubinfo-crests") return asset.code;
  if (/clubinfo\.ie/i.test(asset.sourcePage ?? ""))
    return `${asset.code}-clubinfo`;
  return asset.code;
};

export const countySlugs = counties.map((county) => county.slug);
