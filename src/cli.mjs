#!/usr/bin/env node
import {
  computeCoverage,
  printCoverage,
  writeCoverage,
} from "./lib/coverage.mjs";
import { loadRegistry, writeDocs } from "./lib/registry.mjs";
import { scrape } from "./lib/scrape.mjs";
import { CODES } from "./lib/util.mjs";
import { validate } from "./lib/validate.mjs";

const [command = "coverage", ...rest] = process.argv.slice(2);

const flag = (name) => rest.includes(`--${name}`);
const value = (name) => {
  const entry = rest.find((item) => item.startsWith(`--${name}=`));
  return entry ? entry.slice(name.length + 3) : undefined;
};
const list = (name) =>
  (value(name) ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const usage = `Usage:
  pnpm scrape [--county=<slug[,slug]>] [--code=<gaa|lgfa|camogie>] [--force]
              [--dry-run] [--limit=<n>] [--quiet]
  pnpm validate
  pnpm coverage
  pnpm report

Codes: ${CODES.join(", ")}`;

const main = async () => {
  if (command === "scrape") {
    const result = await scrape({
      countySlugs: list("county"),
      codes: list("code"),
      force: flag("force"),
      dryRun: flag("dry-run"),
      limit: Number(value("limit") ?? 0),
      quiet: flag("quiet"),
    });
    if (result.failures.length) process.exitCode = 1;
    return;
  }
  if (command === "validate") {
    const result = await validate();
    for (const warning of result.warnings) console.warn(`warning: ${warning}`);
    if (result.problems.length) {
      console.error("Validation failed:");
      for (const problem of result.problems) console.error(`  - ${problem}`);
      process.exitCode = 1;
      return;
    }
    console.log(
      `Validation passed: ${result.counts.clubs} clubs, ${result.counts.counties} counties, ${result.counts.fallback} fallback.`,
    );
    if (result.warnings.length)
      console.log(`${result.warnings.length} warning(s).`);
    return;
  }
  if (command === "coverage" || command === "report") {
    const registry = await loadRegistry();
    let discovery = {};
    try {
      discovery = JSON.parse(
        await (
          await import("node:fs/promises")
        ).readFile(
          new URL("../reports/discovery.json", import.meta.url),
          "utf8",
        ),
      );
    } catch {
      discovery = {};
    }
    const coverage = await computeCoverage(registry, discovery);
    await writeCoverage(coverage);
    if (command === "report") await writeDocs(registry, coverage);
    printCoverage(coverage);
    return;
  }
  console.error(usage);
  process.exitCode = 1;
};

await main();
