import { load } from "cheerio";
import {
  absoluteUrl,
  cleanName,
  confidentMatch,
  stripSizeSuffix,
} from "./util.mjs";

const NOISE =
  /\b(sponsor|sponsors|tickets?|shop|store|newsletter|health|wellbeing|safeguarding|logo|app|partners?|gallery|facebook|twitter|instagram|youtube|fixtures|results|contact|about|home|login|register|membership|lottery|club kildare|county board|executive|officers|development|coaching|referees?|policies|documents?|forms?)\b/i;

export const isNoiseName = (name, countyName) => {
  const value = cleanName(name);
  if (value.length < 2 || value.length > 80) return true;
  if (/^\d+$/.test(value)) return true;
  if (NOISE.test(value)) return true;
  const lower = value.toLowerCase();
  const county = countyName.toLowerCase();
  if (
    lower === county ||
    lower === `${county} gaa` ||
    lower === `${county} lgfa`
  )
    return true;
  if (lower === "gaa" || lower === "clg" || lower === "lgfa") return true;
  if (lower === `${county} camogie`) return true;
  return false;
};

const imageFrom = ($, element) => {
  const img = $(element);
  const src =
    img.attr("data-src") ||
    img.attr("data-lazy-src") ||
    img.attr("data-original") ||
    img.attr("src") ||
    "";
  if (!src || src.startsWith("data:")) return "";
  return src;
};

const titleName = (value) => {
  const name = cleanName(
    String(value ?? "")
      .replace(/[_-]+/g, " ")
      .replace(/\s*\d+$/, "")
      .replace(/\s+/g, " "),
  );
  // Directory titles sometimes append "_logo" to the file-derived name; drop
  // it when a multi-word club name remains ("Site Logo" stays noise).
  const stripped = name.replace(/\s+logo$/i, "");
  return stripped.includes(" ") ? stripped : name;
};

const nameFromImageUrl = (url) => {
  const file = decodeURIComponent(url.split("/").pop() ?? "").split("?")[0];
  let name = titleName(
    file
      .replace(/\.(png|jpe?g|gif|webp|svg)$/i, "")
      .replace(/-[a-z]\d{8,}$/i, ""),
  );
  if (name && name === name.toLowerCase())
    name = name
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  return name;
};

const pushCandidate = (list, seen, candidate, countyName) => {
  if (!candidate?.name || !candidate?.url) return;
  if (isNoiseName(candidate.name, countyName)) return;
  const original = candidate.url;
  candidate.fallbackUrl = candidate.fallbackUrl ?? original;
  candidate.url = stripSizeSuffix(original);
  if (candidate.url === candidate.fallbackUrl) delete candidate.fallbackUrl;
  const key = `${candidate.name}|${candidate.url}`;
  if (seen.has(key)) return;
  seen.add(key);
  list.push(candidate);
};

const wordpressCards = (html, { pageUrl, countyName }) => {
  const $ = load(html);
  const list = [];
  const seen = new Set();
  $("article, .card").each((_, element) => {
    const image = $(element).find("img.card-img-top").first();
    if (!image.length) return;
    const link = $(element).find('a[href*="/clubs/"]').first();
    const name = cleanName(
      link.attr("title") ||
        image.attr("alt") ||
        $(element).find(".card-text, .card-title").first().text(),
    );
    const src = imageFrom($, image);
    const href = link.attr("href");
    pushCandidate(
      list,
      seen,
      {
        name,
        url: absoluteUrl(src, pageUrl),
        pageUrl: href ? absoluteUrl(href, pageUrl) : pageUrl,
        slugHint: href ? new URL(href, pageUrl).pathname : undefined,
      },
      countyName,
    );
  });
  return list;
};

const wordpressImageTitles = (html, { pageUrl, countyName }) => {
  const $ = load(html);
  const list = [];
  const seen = new Set();
  $("img").each((_, element) => {
    const image = $(element);
    const src = imageFrom($, image);
    if (!src) return;
    const className = String(image.attr("class") ?? "");
    const name =
      titleName(image.attr("title")) ||
      cleanName(image.attr("alt")) ||
      nameFromImageUrl(src);
    if (!className.includes("vc_single_image-img") && !image.attr("title"))
      return;
    pushCandidate(
      list,
      seen,
      { name, url: absoluteUrl(src, pageUrl), pageUrl },
      countyName,
    );
  });
  return list;
};

const wordpressAltImages = (html, { pageUrl, countyName }) => {
  const $ = load(html);
  const list = [];
  const seen = new Set();
  $("img").each((_, element) => {
    const image = $(element);
    const src = imageFrom($, image);
    if (!src) return;
    const alt = cleanName(image.attr("alt"));
    if (!alt) return;
    if (!/wp-content\/uploads/i.test(src)) return;
    pushCandidate(
      list,
      seen,
      {
        name: alt,
        url: absoluteUrl(stripSizeSuffix(src), pageUrl),
        fallbackUrl: absoluteUrl(src, pageUrl),
        pageUrl,
      },
      countyName,
    );
  });
  return list;
};

const sportlomoGrid = (html, { pageUrl, countyName }) => {
  const $ = load(html);
  const list = [];
  const seen = new Set();
  $("li, .card, .club").each((_, element) => {
    const image = $(element)
      .find("img")
      .filter((_, img) =>
        /clubLogos/i.test(
          `${$(img).attr("src") ?? ""} ${$(img).attr("data-src") ?? ""}`,
        ),
      )
      .first();
    if (!image.length) return;
    const src = imageFrom($, image);
    const name = cleanName(
      $(element).find(".title a, a:has(h2), a:has(h3)").first().text() ||
        image.attr("alt") ||
        nameFromImageUrl(src),
    );
    const href = $(element).find("a[href]").first().attr("href");
    pushCandidate(
      list,
      seen,
      {
        name,
        url: absoluteUrl(src, pageUrl),
        pageUrl: href ? absoluteUrl(href, pageUrl) : pageUrl,
      },
      countyName,
    );
  });
  return list;
};

const antrimAssets = (html, { pageUrl, countyName }) => {
  const $ = load(html);
  const list = [];
  const seen = new Set();
  $("img").each((_, element) => {
    const image = $(element);
    const src = imageFrom($, image);
    if (!/\/club-crests\//i.test(src)) return;
    pushCandidate(
      list,
      seen,
      {
        name: cleanName(image.attr("alt")) || nameFromImageUrl(src),
        url: absoluteUrl(src, pageUrl),
        pageUrl,
      },
      countyName,
    );
  });
  return list;
};

/**
 * Dublin GAA publishes a single Next.js all-clubs page. Each club is an
 * <article> with a cloudfront crest and a heading linking to its club page.
 * The source image is the asset before the /m/ transformation path.
 */
/**
 * Some WordPress directories publish crest files without alt text. The
 * filename is the club name; `pathIncludes` narrows the adapter to the club
 * upload folder so sponsor and site artwork is not picked up.
 */
const wordpressImageFilenames = (html, { pageUrl, countyName, source }) => {
  const $ = load(html);
  const list = [];
  const seen = new Set();
  const pathIncludes = source?.pathIncludes ?? "";
  $("img").each((_, element) => {
    const image = $(element);
    const src = imageFrom($, image);
    if (!src) return;
    if (!/wp-content\/uploads/i.test(src)) return;
    if (pathIncludes && !src.includes(pathIncludes)) return;
    if (!/wp-image-\d+/.test(String(image.attr("class") ?? ""))) return;
    const name = nameFromImageUrl(stripSizeSuffix(src));
    pushCandidate(
      list,
      seen,
      {
        name,
        url: absoluteUrl(stripSizeSuffix(src), pageUrl),
        fallbackUrl: absoluteUrl(src, pageUrl),
        pageUrl,
      },
      countyName,
    );
  });
  return list;
};

/** Crests published as CSS background images in WPBakery flip boxes. */
const flipBoxCrests = (html, { pageUrl, countyName }) => {
  const $ = load(html);
  const list = [];
  const seen = new Set();
  $(".ts-flip-back-title").each((_, title) => {
    const element = $(title).closest(".flip-container-main");
    const name = cleanName($(title).text());
    if (!name) return;
    let url = "";
    const image = $(element)
      .find("img.ts-font-icon, img")
      .filter((_, node) =>
        /wp-content\/uploads/i.test(String($(node).attr("src") ?? "")),
      )
      .first();
    if (image.length) url = String(image.attr("src"));
    if (!url)
      $(element)
        .find("[style]")
        .each((__, node) => {
          const style = String($(node).attr("style") ?? "");
          const match = style.match(/url\(["']?([^"')]+)["']?\)/i);
          if (match && /wp-content\/uploads/i.test(match[1])) {
            url = match[1];
            return false;
          }
        });
    pushCandidate(
      list,
      seen,
      { name, url: absoluteUrl(url, pageUrl), pageUrl },
      countyName,
    );
  });
  return list;
};

/** Third-level sides sometimes share the archive; they are not clubs. */
const COLLEGE_SIDES =
  /^(CIT|UCC|UCD|UCG|NUIG|QUB|UU|DCU|TUD|DIT|MTU|SETU|ATU|TUS|MIC|TCD|RCSI)\b/i;

/** Clubinfo.ie's county pages carry crest thumbnails with club names in alt text. */
const clubinfoCrests = (html, { pageUrl, countyName }) => {
  const $ = load(html);
  const list = [];
  const seen = new Set();
  const push = (src, name) => {
    if (!name || COLLEGE_SIDES.test(name)) return;
    pushCandidate(
      list,
      seen,
      { name, url: absoluteUrl(src, pageUrl), pageUrl },
      countyName,
    );
  };
  const largeNames = [];
  $("img").each((_, element) => {
    const image = $(element);
    const src = imageFrom($, image);
    if (!src.includes("/crests/clubs_large/")) return;
    const name = cleanName(image.attr("alt"));
    if (name && !COLLEGE_SIDES.test(name)) largeNames.push(name);
    push(src, name);
  });
  // Smaller hurling-section crests, for clubs without a large crest of their
  // own in the same archive. The archive usually keeps a large variant of a
  // small crest under the same id, so prefer it and fall back to the small
  // file (recent small uploads are thumbnails below the size standard).
  $("img").each((_, element) => {
    const image = $(element);
    const src = imageFrom($, image);
    if (!src.includes("/crests/clubs/")) return;
    const name = cleanName(image.attr("alt"));
    if (
      largeNames.some(
        (large) =>
          large.toLowerCase() === name.toLowerCase() ||
          confidentMatch(name, [large]),
      )
    )
      return;
    if (!name || COLLEGE_SIDES.test(name)) return;
    pushCandidate(
      list,
      seen,
      {
        name,
        url: absoluteUrl(
          src.replace("/crests/clubs/", "/crests/clubs_large/"),
          pageUrl,
        ),
        fallbackUrl: absoluteUrl(src, pageUrl),
        pageUrl,
      },
      countyName,
    );
  });
  return list;
};

const nextClubCards = (html, { pageUrl, countyName }) => {
  const $ = load(html);
  const list = [];
  const seen = new Set();
  $("article").each((_, element) => {
    const image = $(element)
      .find("img")
      .filter((_, img) =>
        /cloudfront\.net\/f\//i.test(
          `${$(img).attr("src") ?? ""} ${$(img).attr("data-src") ?? ""}`,
        ),
      )
      .first();
    const link = $(element).find("h2 a, h3 a").first();
    if (!image.length || !link.length) return;
    const src = imageFrom($, image);
    const name = cleanName(link.text());
    pushCandidate(
      list,
      seen,
      {
        name,
        url: src.split("/m/")[0],
        pageUrl: absoluteUrl(link.attr("href") ?? "", pageUrl),
        slugHint: new URL(link.attr("href") ?? pageUrl, pageUrl).pathname,
      },
      countyName,
    );
  });
  return list;
};

const manual = (html, { source }) =>
  (source.clubs ?? []).map((club) => ({
    name: club.name,
    url: club.url,
    fallbackUrl: club.fallbackUrl,
    aliases: club.aliases ?? [],
    pageUrl: club.pageUrl ?? source.url,
  }));

export const ADAPTERS = {
  "wordpress-cards": wordpressCards,
  "wp-image-title": wordpressImageTitles,
  "wp-alt-images": wordpressAltImages,
  "sportlomo-grid": sportlomoGrid,
  "antrim-assets": antrimAssets,
  "next-club-cards": nextClubCards,
  "wp-image-filenames": wordpressImageFilenames,
  "flip-box-crests": flipBoxCrests,
  "clubinfo-crests": clubinfoCrests,
  manual,
};

export const extractCandidates = (source, html) => {
  const adapter = ADAPTERS[source.adapter];
  if (!adapter)
    throw new Error(`unknown adapter "${source.adapter}" for ${source.url}`);
  return adapter(html, {
    pageUrl: source.url,
    countyName: source.countyName ?? source.county?.name ?? "",
    source,
  });
};
