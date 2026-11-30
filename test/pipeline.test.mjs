import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { extractCandidates, isNoiseName } from "../src/lib/extract.mjs";
import { normaliseCrest } from "../src/lib/image.mjs";
import { confidentMatch, namesMatch, normaliseName } from "../src/lib/util.mjs";
import {
  aliasFromSlug,
  aliasesFor,
  slugify,
  stripSizeSuffix,
} from "../src/lib/util.mjs";
import { assetScope } from "../src/lib/coverage.mjs";
import { assetSourceId } from "../src/lib/scrape.mjs";

const crestSvg = (width = 300, height = 360) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <path d="M150 10 L285 60 L285 250 Q285 330 150 350 Q15 330 15 250 L15 60 Z" fill="#0a6"/>
      <circle cx="150" cy="170" r="50" fill="#fff"/>
    </svg>`,
  );

test("slugify strips accents and punctuation", () => {
  assert.equal(slugify("Naomh Bríd (Clonegal)"), "naomh-brid-clonegal");
  assert.equal(slugify("O'Donovan Rossa"), "o-donovan-rossa");
  assert.equal(slugify("  St. Mary’s  "), "st-mary-s");
});

test("size suffixes are removed from thumbnails", () => {
  assert.equal(
    stripSizeSuffix("https://example.test/Arva-150x150.png"),
    "https://example.test/Arva.png",
  );
  assert.equal(
    stripSizeSuffix("https://example.test/Ardfinnan-Crest-2-640x332.png"),
    "https://example.test/Ardfinnan-Crest-2.png",
  );
  assert.equal(
    stripSizeSuffix("https://example.test/crest.png"),
    "https://example.test/crest.png",
  );
});

test("aliases include county and code scope", () => {
  const aliases = aliasesFor("St Mary’s GAA", "Down", "gaa");
  assert.ok(aliases.includes("St Mary’s GAA"));
  assert.ok(aliases.includes("St Mary’s"));
  assert.ok(aliases.includes("St Mary’s GAA Down GAA"));
});

test("a directory slug gives a readable English alias", () => {
  assert.equal(
    aliasFromSlug("https://example.test/clubs/aughlisnafin/"),
    "Aughlisnafin",
  );
  assert.equal(
    aliasFromSlug("https://example.test/clubs/aghaderg-ballyvarley/"),
    "Aghaderg Ballyvarley",
  );
  assert.equal(aliasFromSlug("https://example.test/clubprofile/2863"), "");
});

test("wordpress club cards are extracted and thumbnails upgraded", () => {
  const html = `
    <article class="col-6">
      <a href="https://example.test/clubs/arva/" title="Arva">
        <img src="https://example.test/wp-content/uploads/Arva-150x150.png"
             alt="Arva" class="card-img-top p-4">
      </a>
    </article>
    <article class="col-6">
      <a href="https://example.test/clubs/kilbride/" title="Kilbride">
        <img src="https://example.test/wp-content/uploads/Kilbride-150x150.jpg"
             alt="Kilbride" class="card-img-top p-4">
      </a>
    </article>
    <article class="col-6">
      <a href="https://example.test/tickets/" title="Tickets">
        <img src="https://example.test/tickets.jpg" class="card-img-top p-4">
      </a>
    </article>`;
  const candidates = extractCandidates(
    {
      adapter: "wordpress-cards",
      url: "https://example.test/clubs/",
      countyName: "Cavan",
    },
    html,
  );
  assert.deepEqual(
    candidates.map((entry) => entry.name),
    ["Arva", "Kilbride"],
  );
  assert.equal(
    candidates[0].url,
    "https://example.test/wp-content/uploads/Arva.png",
  );
  assert.equal(
    candidates[0].fallbackUrl,
    "https://example.test/wp-content/uploads/Arva-150x150.png",
  );
});

test("sportlomo grids pair the club title with the crest", () => {
  const html = `
    <ul>
      <li>
        <a href="https://example.test/clubprofile/2863">
          <img data-src="https://sportlomo-userupload.s3.amazonaws.com/clubLogos/2863/adrigole.gif" src="data:image/svg+xml;base64,AA==">
        </a>
        <div class="title"><a href="https://example.test/clubprofile/2863">Adrigole</a></div>
      </li>
    </ul>`;
  const candidates = extractCandidates(
    {
      adapter: "sportlomo-grid",
      url: "https://example.test/clubs/",
      countyName: "Cork",
    },
    html,
  );
  assert.equal(candidates.length, 1);
  assert.equal(candidates[0].name, "Adrigole");
  assert.match(candidates[0].url, /clubLogos\/2863\/adrigole\.gif$/);
});

test("noise names are rejected", () => {
  assert.ok(isNoiseName("Tickets", "Kildare"));
  assert.ok(isNoiseName("Main Sponsors", "Kildare"));
  assert.ok(isNoiseName("Kildare GAA", "Kildare"));
  assert.ok(!isNoiseName("Kilbride", "Carlow"));
});

test("a crest is normalised to 192px and a 112px forum square", async () => {
  const result = await normaliseCrest(crestSvg());
  assert.ok(result.crest.width <= 192 && result.crest.height <= 192);
  assert.equal(Math.max(result.crest.width, result.crest.height), 192);
  assert.equal(result.post.width, 112);
  assert.equal(result.post.height, 112);
  assert.equal(result.source.format, "svg");
});

test("an opaque jpeg background is removed from the corners", async () => {
  const crest = await sharp(crestSvg(150, 150)).png().toBuffer();
  const jpeg = await sharp({
    create: { width: 200, height: 200, channels: 3, background: "#ffffff" },
  })
    .composite([{ input: crest, left: 25, top: 25 }])
    .jpeg()
    .toBuffer();
  const result = await normaliseCrest(jpeg);
  const raw = await sharp(result.crest.buffer).ensureAlpha().raw().toBuffer();
  const alpha = (x, y, width) => raw[(y * width + x) * 4 + 3];
  assert.equal(alpha(0, 0, result.crest.width), 0);
  assert.equal(alpha(result.crest.width - 1, 0, result.crest.width), 0);
  assert.equal(result.post.width, 112);
});

test("legacy register identifiers still resolve to a county and code", () => {
  assert.deepEqual(
    assetScope({ kind: "club", id: "club:galway-camogie-abbeyknockmoy" }),
    {
      county: "galway",
      code: "camogie",
    },
  );
  assert.deepEqual(
    assetScope({ kind: "club", id: "club:sligo-lgfa-ballymote" }),
    {
      county: "sligo",
      code: "lgfa",
    },
  );
  assert.deepEqual(
    assetScope({
      kind: "club",
      id: "club:athleague",
      name: "Athleague",
      sourceLabel: "Roscommon GAA club directory",
    }),
    { county: "roscommon", code: "gaa" },
  );
});

test("Next.js all-clubs pages pair a cloudfront crest with the club heading", () => {
  const html = `
    <article>
      <img alt="St. Brigids crest" src="https://cdn.cloudfront.net/f/311724/100x99/abc/st-brigids.png/m/1920x0/filters:quality(75)" />
      <h2><a href="/clubs/st-brigids">St. Brigids</a></h2>
    </article>
    <article>
      <img alt="Dublin GAA crest" src="https://cdn.cloudfront.net/f/311724/logo/dublin.png" />
      <h2><a href="/about">Dublin GAA</a></h2>
    </article>`;
  const candidates = extractCandidates(
    {
      adapter: "next-club-cards",
      url: "https://www.dublingaa.ie/mens-football/all-clubs",
      countyName: "Dublin",
    },
    html,
  );
  assert.equal(candidates.length, 1);
  assert.equal(candidates[0].name, "St. Brigids");
  assert.equal(
    candidates[0].url,
    "https://cdn.cloudfront.net/f/311724/100x99/abc/st-brigids.png",
  );
});

test("upload images without alt text yield a readable club name", () => {
  const html = `
    <img class="wp-image-535 size-thumbnail" src="https://longfordlgfa.ie/wp-content/uploads/2025/01/ballymore-lgfa-150x150.jpg" />
    <img class="wp-image-84 size-thumbnail" src="https://longfordlgfa.ie/wp-content/uploads/2025/01/clonguish-lgfa-e1738171551211-150x150.jpg" />`;
  const candidates = extractCandidates(
    {
      adapter: "wp-image-filenames",
      url: "https://longfordlgfa.ie/our-clubs/",
      countyName: "Longford",
      pathIncludes: "/wp-content/uploads/202",
    },
    html,
  );
  assert.deepEqual(
    candidates.map((entry) => entry.name),
    ["Ballymore Lgfa", "Clonguish Lgfa"],
  );
  assert.equal(
    candidates[0].url,
    "https://longfordlgfa.ie/wp-content/uploads/2025/01/ballymore-lgfa.jpg",
  );
});

test("Clubinfo county pages pair crest thumbnails with club names", () => {
  const html = `<img src="/crests/clubs_large/197.jpg" alt="Cooley Kickhams GFC" />`;
  const candidates = extractCandidates(
    {
      adapter: "clubinfo-crests",
      url: "https://www.clubinfo.ie/county/louth/",
      countyName: "Louth",
    },
    html,
  );
  assert.equal(candidates.length, 1);
  assert.equal(candidates[0].name, "Cooley Kickhams GFC");
  assert.equal(
    candidates[0].url,
    "https://www.clubinfo.ie/crests/clubs_large/197.jpg",
  );
});

test("flip boxes expose a crest image and a club heading", () => {
  const html = `
    <div class="flip-container-main">
      <img src="https://longfordgaa.ie/wp-content/uploads/Abbeylara.png" class="ts-font-icon" />
      <h2 class="ts-flip-back-title">Abbeylara</h2>
    </div>`;
  const candidates = extractCandidates(
    {
      adapter: "flip-box-crests",
      url: "https://longfordgaa.ie/longford-clubs/",
      countyName: "Longford",
    },
    html,
  );
  assert.deepEqual(
    candidates.map((entry) => entry.name),
    ["Abbeylara"],
  );
  assert.match(candidates[0].url, /Abbeylara\.png$/);
});

test("a longer external name is recognised as the same club", () => {
  assert.ok(confidentMatch("Ballybay Pearse Brothers GFC", ["Ballybay"]));
  assert.ok(!confidentMatch("Newtown Blues", ["St Mary's"]));
});

test("roster names tolerate punctuation, spacing and single typos", () => {
  assert.equal(normaliseName("Fr. O'Neills"), "fr o neills");
  assert.ok(namesMatch("Fr. O'Neills", ["Fr O Neills"]));
  assert.ok(namesMatch("Tadhg MacCarthaigh", ["Tadhg Mac Carthaigh"]));
  assert.ok(namesMatch("Twomilehouse", ["Two Mile House"]));
  assert.ok(namesMatch("McQuillan's", ["McQuillan GAC"]));
  assert.ok(namesMatch("Gaultier", ["Gaultier GAA Club"]));
  assert.ok(namesMatch("Capagh", ["Cappagh"]));
  assert.ok(namesMatch("Kilanerin–Ballyfad", ["Killanerin Ballyfad"]));
  assert.ok(namesMatch("Éire Óg Annacarty", ["Eire Óg Annacarthy Donohill"]));
});

test("roster matching keeps neighbouring clubs apart", () => {
  assert.ok(!namesMatch("Ballinure", ["Ballinora"]));
  assert.ok(!namesMatch("Ahane", ["Adare GFC"]));
  assert.ok(!namesMatch("Ardmore", ["Micheal MacCraith Tramore"]));
  assert.ok(!namesMatch("Burt", ["Beart"]));
  assert.ok(!namesMatch("Crossmaglen Geraldines", ["Crossmaglen"]));
  assert.ok(!namesMatch("Crossmaglen Geraldines", ["Crosmaglen Rangers"]));
  assert.ok(!namesMatch("Parnells Coolock Dublin 5", ["Pobal Parnell"]));
  assert.ok(!namesMatch("Ballyneale", ["Grangemockler-Ballyneale"]));
  assert.ok(!namesMatch("St Nicholas'", ["St Nicks"]));
  // Short tokens stay exact: these need a curated alias instead.
  assert.ok(!namesMatch("Eskra Emmets", ["Eskra Emmetts"]));
  assert.ok(!namesMatch("Afane Cappoquin", ["Cappoquin Affane"]));
});

test("image titles with a logo suffix keep the club name", () => {
  const html = `
    <img class="vc_single_image-img" data-src="https://example.test/clonmore.png"
         title="Clonmore_Robert_Emmet's_GFC_logo" />
    <img class="vc_single_image-img" data-src="https://example.test/site.png"
         title="Site Logo" />`;
  const candidates = extractCandidates(
    {
      adapter: "wp-image-title",
      url: "https://example.test/clubs/",
      countyName: "Armagh",
    },
    html,
  );
  assert.deepEqual(
    candidates.map((entry) => entry.name),
    ["Clonmore Robert Emmet's GFC"],
  );
});

test("clubinfo small crests fill gaps and skip colleges", () => {
  const html = `
    <img src="/crests/clubs_large/5.jpg" alt="Adare GFC" />
    <img src="/crests/clubs/9.jpg" alt="Adare HC" />
    <img src="/crests/clubs/10.jpg" alt="Ahane HC" />
    <img src="/crests/clubs/11.jpg" alt="UCC HC" />`;
  const candidates = extractCandidates(
    {
      adapter: "clubinfo-crests",
      url: "https://www.clubinfo.ie/county/limerick/",
      countyName: "Limerick",
    },
    html,
  );
  assert.deepEqual(
    candidates.map((entry) => entry.name),
    ["Adare GFC", "Ahane HC"],
  );
  assert.equal(
    candidates[1].url,
    "https://www.clubinfo.ie/crests/clubs_large/10.jpg",
  );
  assert.equal(
    candidates[1].fallbackUrl,
    "https://www.clubinfo.ie/crests/clubs/10.jpg",
  );
});

test("pruning attributes assets to their own source", () => {
  const main = { adapter: "wordpress-cards" };
  assert.equal(
    assetSourceId(
      { code: "gaa", sourcePage: "https://armaghgaa.net/clubs/" },
      main,
    ),
    "gaa",
  );
  assert.equal(
    assetSourceId(
      { code: "gaa", sourcePage: "https://www.clubinfo.ie/county/armagh/" },
      main,
    ),
    "gaa-clubinfo",
  );
  assert.equal(
    assetSourceId(
      { code: "gaa", sourcePage: "https://www.clubinfo.ie/county/derry/" },
      { adapter: "clubinfo-crests" },
    ),
    "gaa",
  );
  assert.equal(
    assetSourceId({ code: "gaa", sourceId: "gaa-clubinfo" }, main),
    "gaa-clubinfo",
  );
});
