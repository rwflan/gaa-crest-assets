import { mkdir, readFile, writeFile } from "node:fs/promises";
import { counties } from "../../sources/counties.mjs";
import {
  codeLabel,
  CODES,
  coverageJson,
  coverageMarkdown,
  reportsRoot,
  rosterFile,
  STANDARDS,
} from "./util.mjs";

const normaliseName = (value) =>
  String(value ?? "")
    .toLowerCase()
    .replace(/['’`]/g, "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const CLUB_SUFFIXES = new Set([
  "gaa",
  "gac",
  "clg",
  "gfc",
  "hc",
  "lgfa",
  "lgfc",
  "camogie",
  "club",
]);

const tokensFor = (value) =>
  normaliseName(value)
    .split(" ")
    .filter((token) => token.length > 1 && !CLUB_SUFFIXES.has(token))
    // "St Mary's" and "St Marys" are the same club in fixture feeds.
    .map((token) =>
      token.length > 2 && !token.endsWith("ss")
        ? token.replace(/s$/, "")
        : token,
    );

/** Match an external roster name against registered names and aliases. */
const rosterMatched = (name, registered) => {
  const left = tokensFor(name);
  if (!left.length) return true;
  return registered.some((candidate) => {
    const right = tokensFor(candidate);
    if (right.length < 2 || left.length < 2) {
      return normaliseName(name) === normaliseName(candidate);
    }
    return (
      left.every((token) => right.includes(token)) ||
      right.every((token) => left.includes(token))
    );
  });
};

const loadRosters = async () => {
  try {
    const payload = JSON.parse(await readFile(rosterFile, "utf8"));
    return payload.rosters ?? {};
  } catch {
    return {};
  }
};

const codeFromWords = (value) => {
  if (/camogie/i.test(value)) return "camogie";
  if (/lgfa|ladies/i.test(value)) return "lgfa";
  return "gaa";
};

export const assetScope = (asset) => {
  if (asset.kind !== "club") return null;
  if (asset.county && asset.code)
    return { county: asset.county, code: asset.code };
  for (const county of counties) {
    for (const code of CODES) {
      if (asset.id.startsWith(`club:${county.slug}-${code}-`))
        return { county: county.slug, code };
    }
  }
  const haystack = `${asset.name ?? ""} ${(asset.aliases ?? []).join(" ")} ${asset.sourceLabel ?? ""}`;
  for (const county of counties) {
    const named = new RegExp(`\\b${county.name}\\b`, "i").test(haystack);
    if (!named) continue;
    // "Roscommon GAA club directory" is the label for the county's own
    // football and hurling clubs; a "LGFA" or "CAMOGIE" label wins otherwise.
    return {
      county: county.slug,
      code: codeFromWords(asset.sourceLabel ?? asset.name),
    };
  }
  return null;
};

const registeredByScope = (registry) => {
  const map = new Map();
  const unscoped = [];
  for (const asset of registry.assets) {
    const scope = assetScope(asset);
    if (!scope) {
      if (asset.kind === "club") unscoped.push(asset);
      continue;
    }
    const key = `${scope.county}/${scope.code}`;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(asset);
  }
  return { map, unscoped };
};

export const computeCoverage = async (registry, discovery = {}) => {
  const { map, unscoped } = registeredByScope(registry);
  const rosters = await loadRosters();
  const rows = counties.map((county) => {
    const countyNames = (map.get(`${county.slug}/gaa`) ?? [])
      .concat(
        map.get(`${county.slug}/lgfa`) ?? [],
        map.get(`${county.slug}/camogie`) ?? [],
      )
      .flatMap((asset) => [asset.name, ...(asset.aliases ?? [])]);
    const codes = {};
    for (const code of CODES) {
      const source = county.sources[code];
      const registered = map.get(`${county.slug}/${code}`) ?? [];
      const captured = discovery[`${county.slug}/${code}`];
      const roster =
        source?.status === "imported"
          ? []
          : (rosters[`${county.slug}/${code}`] ?? []);
      const discoveredNames = [
        ...new Set([...(captured?.names ?? []), ...roster]),
      ];
      const registeredNames = registered.flatMap((asset) => [
        asset.name,
        ...(asset.aliases ?? []),
      ]);
      const missing = discoveredNames.filter(
        (name) =>
          !rosterMatched(name, registeredNames) &&
          !rosterMatched(name, countyNames),
      );
      const discoveredSet = new Set(discoveredNames.map(normaliseName));
      const extra = registered
        .filter((asset) => !discoveredSet.has(normaliseName(asset.name)))
        .map((asset) => asset.name);
      codes[code] = {
        status: source?.status ?? "pending",
        note: source?.note,
        partial: Boolean(source?.partial),
        source: source?.url,
        adapter: source?.adapter,
        registered: registered.length,
        discovered: discoveredNames.length || registered.length,
        missing: source?.status === "imported" ? [] : missing,
        rosterCount: roster.length,
        extra: source?.status === "ready" ? extra : [],
        capturedAt: captured?.capturedAt,
      };
    }
    return {
      county: county.slug,
      name: county.name,
      province: county.province,
      codes,
    };
  });

  const totals = {
    clubs: registry.counts.clubs,
    counties: registry.counts.counties,
    fallback: registry.counts.fallback,
    byCode: Object.fromEntries(
      CODES.map((code) => [
        code,
        rows.reduce((total, row) => total + row.codes[code].registered, 0),
      ]),
    ),
    readySources: rows.reduce(
      (total, row) =>
        total +
        CODES.filter((code) => row.codes[code].status === "ready").length,
      0,
    ),
    pendingSources: rows.reduce(
      (total, row) =>
        total +
        CODES.filter((code) => row.codes[code].status === "pending").length,
      0,
    ),
    gaps: rows.reduce(
      (total, row) =>
        total +
        CODES.reduce((sum, code) => sum + row.codes[code].missing.length, 0),
      0,
    ),
    unscopedClubs: unscoped.length,
  };

  return {
    generatedAt: new Date().toISOString(),
    standards: STANDARDS,
    totals,
    counties: rows,
  };
};

const cell = (entry) => {
  if (entry.status === "pending") return "pending";
  if (entry.status === "blocked") return "blocked";
  if (entry.status === "imported") return `${entry.registered} imported`;
  const gap = entry.missing.length ? ` (${entry.missing.length} gap)` : "";
  const partial = entry.partial ? " (partial)" : "";
  return `${entry.registered}/${entry.discovered}${gap}${partial}`;
};

export const renderCoverageMarkdown = (coverage) => {
  const header = [
    "| County | Province | GAA | LGFA | Camogie |",
    "| ------ | -------- | --- | ---- | ------- |",
  ];
  const rows = coverage.counties.map(
    (county) =>
      `| ${county.name} | ${county.province} | ${CODES.map((code) => cell(county.codes[code])).join(" | ")} |`,
  );
  const details = [];
  for (const county of coverage.counties) {
    for (const code of CODES) {
      const entry = county.codes[code];
      if (
        entry.status !== "ready" &&
        entry.status !== "pending" &&
        entry.status !== "blocked"
      )
        continue;
      details.push(
        `- **${county.name} ${codeLabel(code)}** — ${entry.status}${
          entry.note ? `: ${entry.note}` : ""
        }${entry.source ? ` (<${entry.source}>)` : ""}` +
          (entry.missing.length
            ? `\n  - missing: ${entry.missing.join(", ")}`
            : "") +
          (entry.extra.length
            ? `\n  - registered but no longer in the source: ${entry.extra.join(", ")}`
            : ""),
      );
    }
  }
  return [
    "# Crest coverage",
    "",
    `Generated ${coverage.generatedAt}.`,
    "",
    `${coverage.totals.clubs} club crests, ${coverage.totals.counties} county crests and ${coverage.totals.fallback} fallback.`,
    "",
    `GAA ${coverage.totals.byCode.gaa}, LGFA ${coverage.totals.byCode.lgfa}, camogie ${coverage.totals.byCode.camogie}.`,
    `${coverage.totals.readySources} sources ready, ${coverage.totals.pendingSources} pending, ${coverage.totals.gaps} known gaps.`,
    "",
    ...header,
    ...rows,
    "",
    "`registered/discovered` counts what the register holds against what the",
    "official directory published when it was last read. `pending` means no",
    "usable directory has been identified yet. `imported` is the original",
    "service library, which predates this source register.",
    "",
    "## Source detail",
    "",
    ...(details.length ? details : ["No ready or pending sources."]),
    "",
  ].join("\n");
};

export const writeCoverage = async (coverage) => {
  await mkdir(reportsRoot, { recursive: true });
  await writeFile(coverageJson, JSON.stringify(coverage, null, 2) + "\n");
  await writeFile(coverageMarkdown, renderCoverageMarkdown(coverage));
};

export const printCoverage = (coverage) => {
  const rows = coverage.counties.map((county) => ({
    County: county.name,
    Province: county.province,
    GAA: cell(county.codes.gaa),
    LGFA: cell(county.codes.lgfa),
    Camogie: cell(county.codes.camogie),
  }));
  console.table(rows);
  console.log(
    `\n${coverage.totals.clubs} club crests · GAA ${coverage.totals.byCode.gaa} · LGFA ${coverage.totals.byCode.lgfa} · camogie ${coverage.totals.byCode.camogie}`,
  );
  console.log(
    `${coverage.totals.readySources} ready sources · ${coverage.totals.pendingSources} pending · ${coverage.totals.gaps} known gaps`,
  );
  console.log("Full report: reports/coverage.md");
};
