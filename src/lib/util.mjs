import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const repoRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);
export const distRoot = join(repoRoot, "dist");
export const crestRoot = join(distRoot, "crests");
export const clubsRoot = join(crestRoot, "clubs");
export const countiesRoot = join(crestRoot, "counties");
export const fallbackRoot = join(crestRoot, "fallback");
export const registryFile = join(crestRoot, "registry.json");
export const readmeFile = join(crestRoot, "README.md");
export const indexPath = join(distRoot, "index.html");
export const reportsRoot = join(repoRoot, "reports");
export const coverageJson = join(reportsRoot, "coverage.json");
export const coverageMarkdown = join(reportsRoot, "coverage.md");
export const rosterFile = join(repoRoot, "sources", "rosters.json");
export const cacheRoot = join(repoRoot, ".cache");
export const downloadCache = join(cacheRoot, "downloads");

export const STANDARDS = {
  crestMaxPixels: 192,
  postCanvasPixels: 112,
  postArtPixels: 100,
  minSourcePixels: 32,
  backgroundTolerance: 64,
  marginRatio: 0.04,
  format: "png",
};

export const CODES = ["gaa", "lgfa", "camogie"];

export const codeLabel = (code) =>
  code === "gaa" ? "GAA" : code === "lgfa" ? "LGFA" : "Camogie";

export const CREED = [
  "Each crest remains the property of its club or county board, and inclusion",
  "here identifies the team in results coverage only. It does not imply",
  "affiliation or endorsement.",
].join("\n");

export const sha256 = (buffer) =>
  createHash("sha256").update(buffer).digest("hex");

export const slugify = (value) =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const NAME_SUFFIXES = [
  "GAA",
  "GAC",
  "GFC",
  "CLG",
  "HC",
  "LGFA",
  "Camogie",
  "Football",
  "Hurling",
];

/** Strip directory noise without changing the club's own spelling. */
export const cleanName = (value) => {
  let name = String(value ?? "")
    .replace(/\s+/g, " ")
    .replace(/\u00a0/g, " ")
    .trim();
  name = name.replace(/\s*[-–—]\s*$/, "").trim();
  return name;
};

/**
 * Aliases the resolver may see. The qualified forms keep different counties'
 * identically named clubs distinguishable when a caller carries scope.
 */
export const aliasesFor = (name, countyName, code) => {
  const base = cleanName(name);
  const values = [base];
  for (const suffix of NAME_SUFFIXES) {
    const pattern = new RegExp(`\\s+${suffix}$`, "i");
    if (pattern.test(base)) values.push(base.replace(pattern, "").trim());
    const prefix = new RegExp(`^${suffix}\\s+`, "i");
    if (prefix.test(base)) values.push(base.replace(prefix, "").trim());
  }
  values.push(`${base} ${countyName}`);
  values.push(`${base} ${countyName} ${codeLabel(code)}`);
  return [...new Set(values.filter((value) => value.length >= 2))];
};

/** A readable alias from a directory path slug, e.g. "aughlisnafin". */
export const aliasFromSlug = (href) => {
  if (!href) return "";
  const parts = String(href).split("/").filter(Boolean);
  const last = parts[parts.length - 1] ?? "";
  const slug = last.replace(/\.(?:html?|php|aspx?)$/i, "");
  if (!/^[a-z0-9-]+$/i.test(slug) || /^\d+$/.test(slug)) return "";
  if (
    /^(clubs?|club-list|all-clubs|club-directory|club-information|clubs-list)$/i.test(
      slug,
    )
  )
    return "";
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

export const inferCodeFromLabel = (label) => {
  if (/camogie/i.test(label)) return "camogie";
  if (/lgfa|ladies/i.test(label)) return "lgfa";
  return "gaa";
};

export const stripSizeSuffix = (url) =>
  url.replace(/-\d+x\d+(?=(\.(?:png|jpe?g|gif|webp|svg)(?:[?#].*)?$))/i, "");

export const absoluteUrl = (value, base) => {
  try {
    return new URL(value, base).href;
  } catch {
    return value;
  }
};

export const isHttpUrl = (value) => /^https?:\/\//i.test(value ?? "");
