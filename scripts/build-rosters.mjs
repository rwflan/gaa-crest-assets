/**
 * Build the external club roster used to find gaps.
 *
 * Wikipedia's "List of Gaelic games clubs in Ireland" is a maintained list of
 * affiliated clubs by county. It is not a crest source: it gives us the names
 * we should expect, so `pnpm coverage` can name the clubs still missing from
 * the library even where the county board publishes no crest directory.
 *
 * Usage: node scripts/build-rosters.mjs
 */
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { load } from "cheerio";
import { counties } from "../sources/counties.mjs";
import { fetchText } from "../src/lib/http.mjs";

const url =
  "https://en.wikipedia.org/wiki/List_of_Gaelic_games_clubs_in_Ireland";
const output = join(
  new URL("..", import.meta.url).pathname,
  "sources",
  "rosters.json",
);

const stripCode = (value) =>
  value
    .replace(/s's\b/i, "s")
    .replace(/\s*\((?:F|H|D|HB|C|HC|C)\)\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();

const html = await fetchText(url, { force: true });
const $ = load(html);
const byCounty = new Map();
$("section").each((_, element) => {
  const heading = $(element)
    .children("div")
    .find("h3, h2")
    .first()
    .text()
    .trim();
  const county = counties.find(
    (entry) => entry.name.toLowerCase() === heading.toLowerCase(),
  );
  if (!county || byCounty.has(county.slug)) return;
  const names = $(element)
    .find("div.div-col li")
    .map((__, item) => stripCode($(item).text()))
    .get()
    .filter(
      (name) =>
        name &&
        !/defunct|amalgamation|camogie|ladies|divisional|district/i.test(
          name,
        ) &&
        !name.includes(",") &&
        !/\(.*\)/.test(name),
    );
  if (names.length) byCounty.set(county.slug, names);
});

const rosters = {};
for (const county of counties) {
  const names = byCounty.get(county.slug);
  if (names) rosters[`${county.slug}/gaa`] = names;
}

await writeFile(
  output,
  JSON.stringify(
    { source: url, retrievedAt: new Date().toISOString(), rosters },
    null,
    2,
  ) + "\n",
);
console.log(
  `Wrote ${Object.keys(rosters).length} county rosters (${Object.values(rosters).reduce((total, names) => total + names.length, 0)} clubs) to sources/rosters.json`,
);
