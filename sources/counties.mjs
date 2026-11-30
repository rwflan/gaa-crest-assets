/**
 * The county/code source register.
 *
 * One entry per county. Each code points at the official directory that
 * publishes club crests, the adapter that understands that directory, and a
 * status:
 *   ready    - configured; scrape it
 *   pending  - no usable directory identified yet (recorded as a gap)
 *   blocked  - directory exists but publishes no crest artwork
 *   imported - already collected by the original service library
 *
 * `legacyPrefix` tells the coverage report how to recognise older register
 * entries that predate the explicit `county`/`code` fields.
 */
const source = (adapter, url, label, extra = {}) => ({
  adapter,
  url,
  label,
  status: "ready",
  ...extra,
});
const pending = (note) => ({ status: "pending", note });
const imported = (note) => ({ status: "imported", note });

export const counties = [
  {
    slug: "antrim",
    name: "Antrim",
    aliases: ["Aontroim"],
    province: "Ulster",
    legacyPrefix: "antrim",
    sources: {
      gaa: source(
        "antrim-assets",
        "https://antrim.gaa.ie/clubs/",
        "Antrim GAA club directory",
      ),
      lgfa: source(
        "antrim-assets",
        "https://antrimlgfa.ie/clubs/",
        "Antrim LGFA club directory",
      ),
      camogie: pending("Official Antrim camogie domain not yet identified."),
    },
  },
  {
    slug: "armagh",
    name: "Armagh",
    aliases: ["Ard Mhacha"],
    province: "Ulster",
    legacyPrefix: "armagh",
    sources: {
      gaa: source(
        "wp-image-title",
        "https://armaghgaa.net/clubs/",
        "Armagh GAA club directory",
        {
          // Two directory images are not club crests (a TV logo and a
          // duplicate scenic crop); the rest below are kept under their
          // verified club names via extraClubs instead of file-derived titles.
          exclude: [
            "Armagh TV Mono Orange@4x",
            "Rectangle",
            "clans crest",
            "THUMBNAIL REDMOND",
            "SILVERBRIDGE bg",
            "Keady (1)",
            "Crossmaglen",
            "DERRYNOOSE GAC",
            "culloville blues gac 250x",
            "MiddletownCrest",
            "grange",
          ],
          extraClubs: [
            {
              name: "Lurgan Clan na Gael",
              url: "https://armaghgaa.net/wp-content/uploads/2022/04/clans-crest-01.png",
            },
            {
              name: "Poyntzpass Redmond O'Hanlon's",
              url: "https://armaghgaa.net/wp-content/uploads/2022/04/THUMBNAIL-REDMOND.png",
            },
            {
              name: "Silverbridge Harps",
              url: "https://armaghgaa.net/wp-content/uploads/2022/04/SILVERBRIDGE-bg.png",
            },
            {
              name: "Keady Michael Dwyer's",
              url: "https://armaghgaa.net/wp-content/uploads/2022/04/Keady-1.png",
            },
            {
              name: "Crosmaglen Rangers",
              url: "https://armaghgaa.net/wp-content/uploads/2022/04/Crossmaglen.png",
            },
            {
              name: "Derrynoose St Mochua's",
              url: "https://armaghgaa.net/wp-content/uploads/2022/04/DERRYNOOSE-GAC.png",
            },
            {
              name: "Culloville Blues",
              url: "https://armaghgaa.net/wp-content/uploads/2022/04/culloville-blues-gac-250x250-1.png",
            },
            {
              name: "Middletown Eoghan Ruadh",
              url: "https://armaghgaa.net/wp-content/uploads/2022/04/MiddletownCrest.png",
            },
            {
              name: "Grange St Colmcille's",
              url: "https://armaghgaa.net/wp-content/uploads/2022/04/grange.png",
            },
          ],
        },
      ),
      lgfa: pending("Official Armagh LGFA domain not yet identified."),
      camogie: pending("Armagh camogie directory does not publish crests."),
    },
  },
  {
    slug: "carlow",
    name: "Carlow",
    aliases: ["Ceatharlach"],
    province: "Leinster",
    legacyPrefix: "carlow",
    sources: {
      gaa: source(
        "wp-alt-images",
        "https://carlowgaa.ie/clubs/",
        "Carlow GAA club directory",
        {
          pages: [
            "https://carlowgaa.ie/clubs/page/2/?et_blog",
            "https://carlowgaa.ie/clubs/page/3/?et_blog",
            "https://carlowgaa.ie/clubs/page/4/?et_blog",
          ],
        },
      ),
      lgfa: pending("Official Carlow LGFA domain not yet identified."),
      camogie: pending("Official Carlow camogie domain not yet identified."),
    },
  },
  {
    slug: "cavan",
    name: "Cavan",
    aliases: ["An Cabhán"],
    province: "Ulster",
    legacyPrefix: "cavan",
    sources: {
      gaa: source(
        "wordpress-cards",
        "https://cavangaa.ie/clubs/",
        "Cavan GAA club directory",
      ),
      lgfa: pending("Official Cavan LGFA domain not yet identified."),
      camogie: pending("Official Cavan camogie domain not yet identified."),
    },
  },
  {
    slug: "clare",
    name: "Clare",
    aliases: ["An Clár"],
    province: "Munster",
    legacyPrefix: "clare",
    sources: {
      gaa: source(
        "wordpress-cards",
        "https://clare.gaa.ie/clubs/",
        "Clare GAA club directory",
      ),
      lgfa: pending("Official Clare LGFA domain not yet identified."),
      camogie: pending("Official Clare camogie domain not yet identified."),
    },
  },
  {
    slug: "cork",
    name: "Cork",
    aliases: ["Corcaigh"],
    province: "Munster",
    legacyPrefix: "cork",
    sources: {
      gaa: source(
        "sportlomo-grid",
        "https://corkgaa.ie/clubs/",
        "Cork GAA club directory",
      ),
      lgfa: pending("Official Cork LGFA domain not yet identified."),
      camogie: pending("Official Cork camogie domain not yet identified."),
    },
  },
  {
    slug: "derry",
    name: "Derry",
    aliases: ["Doire"],
    province: "Ulster",
    legacyPrefix: "derry",
    sources: {
      gaa: source(
        "clubinfo-crests",
        "https://www.clubinfo.ie/county/derry/",
        "Clubinfo.ie Derry club crest directory",
        {
          note: "Third-party crest archive; each asset records its exact source image.",
        },
      ),
      lgfa: pending("Official Derry LGFA domain not yet identified."),
      camogie: pending("Official Derry camogie domain not yet identified."),
    },
  },
  {
    slug: "donegal",
    name: "Donegal",
    aliases: ["Dún na nGall"],
    province: "Ulster",
    legacyPrefix: "donegal",
    sources: {
      gaa: source(
        "wordpress-cards",
        "https://donegalgaa.ie/clubs/",
        "Donegal GAA club directory",
      ),
      lgfa: pending("Official Donegal LGFA domain not yet identified."),
      camogie: pending("Official Donegal camogie domain not yet identified."),
    },
  },
  {
    slug: "down",
    name: "Down",
    aliases: ["An Dún"],
    province: "Ulster",
    legacyPrefix: "down",
    sources: {
      gaa: source(
        "wordpress-cards",
        "https://downgaa.net/clubs/",
        "Down GAA club directory",
      ),
      lgfa: pending("Official Down LGFA domain not yet identified."),
      camogie: pending("Official Down camogie domain not yet identified."),
    },
  },
  {
    slug: "dublin",
    name: "Dublin",
    aliases: ["Baile Átha Cliath"],
    province: "Leinster",
    legacyPrefix: "dublin",
    sources: {
      gaa: source(
        "next-club-cards",
        "https://www.dublingaa.ie/mens-football/all-clubs",
        "Dublin GAA all-clubs directory",
      ),
      lgfa: pending(
        "Dublin LGFA clubs share the GAA crest directory indexed under dublin-gaa.",
      ),
      camogie: pending(
        "Dublin camogie clubs share the GAA crest directory indexed under dublin-gaa.",
      ),
    },
  },
  {
    slug: "fermanagh",
    name: "Fermanagh",
    aliases: ["Fear Manach"],
    province: "Ulster",
    legacyPrefix: "fermanagh",
    sources: {
      gaa: source(
        "wordpress-cards",
        "https://fermanagh.gaa.ie/clubs/",
        "Fermanagh GAA club directory",
      ),
      lgfa: pending("Official Fermanagh LGFA domain not yet identified."),
      camogie: pending("Official Fermanagh camogie domain not yet identified."),
    },
  },
  {
    slug: "galway",
    name: "Galway",
    aliases: ["Gaillimh"],
    province: "Connacht",
    legacyPrefix: "galway",
    sources: {
      gaa: imported("Imported from the service Connacht GAA register."),
      lgfa: imported("Imported from the service Connacht LGFA register."),
      camogie: imported("Imported from the service camogie register."),
    },
  },
  {
    slug: "kerry",
    name: "Kerry",
    aliases: ["Ciarraí"],
    province: "Munster",
    legacyPrefix: "kerry",
    sources: {
      gaa: source(
        "wordpress-cards",
        "https://kerrygaa.ie/clubs/",
        "Kerry GAA club directory",
      ),
      lgfa: pending("Official Kerry LGFA domain not yet identified."),
      camogie: pending("Official Kerry camogie domain not yet identified."),
    },
  },
  {
    slug: "kildare",
    name: "Kildare",
    aliases: ["Cill Dara"],
    province: "Leinster",
    legacyPrefix: "kildare",
    sources: {
      gaa: source(
        "wordpress-cards",
        "https://kildaregaa.ie/clubs/",
        "Kildare GAA club directory",
      ),
      lgfa: source(
        "wordpress-cards",
        "https://kildarelgfa.ie/clubs/",
        "Kildare LGFA club directory",
      ),
      camogie: source(
        "wordpress-cards",
        "https://kildarecamogie.ie/clubs/",
        "Kildare camogie club directory",
      ),
    },
  },
  {
    slug: "kilkenny",
    name: "Kilkenny",
    aliases: ["Cill Chainnigh"],
    province: "Leinster",
    legacyPrefix: "kilkenny",
    sources: {
      gaa: source(
        "wordpress-cards",
        "https://kilkennygaa.ie/clubs/",
        "Kilkenny GAA club directory",
      ),
      lgfa: pending("Official Kilkenny LGFA domain not yet identified."),
      camogie: source(
        "wordpress-cards",
        "https://kilkennycamogie.ie/clubs/",
        "Kilkenny camogie club directory",
      ),
    },
  },
  {
    slug: "laois",
    name: "Laois",
    aliases: ["Laoighis"],
    province: "Leinster",
    legacyPrefix: "laois",
    sources: {
      gaa: source(
        "wordpress-cards",
        "https://laoisgaa.ie/clubs/",
        "Laois GAA club directory",
      ),
      lgfa: source(
        "wordpress-cards",
        "https://laoislgfa.ie/clubs/",
        "Laois LGFA club directory",
      ),
      camogie: pending("Official Laois camogie domain not yet identified."),
    },
  },
  {
    slug: "leitrim",
    name: "Leitrim",
    aliases: ["Liatroim"],
    province: "Connacht",
    legacyPrefix: "leitrim",
    sources: {
      gaa: imported("Imported from the service Connacht GAA register."),
      lgfa: imported("Imported from the service Connacht LGFA register."),
      camogie: imported("Imported from the service camogie register."),
    },
  },
  {
    slug: "limerick",
    name: "Limerick",
    aliases: ["Luimneach"],
    province: "Munster",
    legacyPrefix: "limerick",
    sources: {
      gaa: source(
        "clubinfo-crests",
        "https://www.clubinfo.ie/county/limerick/",
        "Clubinfo.ie Limerick club crest directory",
        {
          note: "Third-party crest archive; each asset records its exact source image.",
        },
      ),
      lgfa: pending("Official Limerick LGFA domain not yet identified."),
      camogie: pending("Official Limerick camogie domain not yet identified."),
    },
  },
  {
    slug: "longford",
    name: "Longford",
    aliases: ["An Longfort"],
    province: "Leinster",
    legacyPrefix: "longford",
    sources: {
      gaa: source(
        "flip-box-crests",
        "https://longfordgaa.ie/longford-clubs/",
        "Longford GAA club directory",
      ),
      lgfa: source(
        "wp-image-filenames",
        "https://longfordlgfa.ie/our-clubs/",
        "Longford LGFA club directory",
        { pathIncludes: "/wp-content/uploads/202" },
      ),
      camogie: pending("Official Longford camogie domain not yet identified."),
    },
  },
  {
    slug: "louth",
    name: "Louth",
    aliases: ["Lú"],
    province: "Leinster",
    legacyPrefix: "louth",
    sources: {
      gaa: source(
        "clubinfo-crests",
        "https://www.clubinfo.ie/county/louth/",
        "Clubinfo.ie Louth club crest directory",
        {
          note: "Third-party crest archive; each asset records its exact source image.",
        },
      ),
      lgfa: pending("Official Louth LGFA domain not yet identified."),
      camogie: pending("Official Louth camogie domain not yet identified."),
    },
  },
  {
    slug: "mayo",
    name: "Mayo",
    aliases: ["Maigh Eo"],
    province: "Connacht",
    legacyPrefix: "mayo",
    sources: {
      gaa: imported("Imported from the service Mayo GAA register."),
      lgfa: imported("Imported from the service Mayo LGFA register."),
      camogie: imported("Imported from the service camogie register."),
    },
  },
  {
    slug: "meath",
    name: "Meath",
    aliases: ["An Mhí"],
    province: "Leinster",
    legacyPrefix: "meath",
    sources: {
      gaa: source(
        "wordpress-cards",
        "https://meath.gaa.ie/clubs/",
        "Meath GAA club directory",
      ),
      lgfa: source(
        "sportlomo-grid",
        "https://meathlgfa.ie/clubloc/",
        "Meath LGFA club locator",
      ),
      camogie: pending("Official Meath camogie domain not yet identified."),
    },
  },
  {
    slug: "monaghan",
    name: "Monaghan",
    aliases: ["Muineachán"],
    province: "Ulster",
    legacyPrefix: "monaghan",
    sources: {
      gaa: source(
        "wordpress-cards",
        "https://monaghangaa.ie/clubs/",
        "Monaghan GAA club directory",
      ),
      lgfa: pending("Official Monaghan LGFA domain not yet identified."),
      camogie: pending("Official Monaghan camogie domain not yet identified."),
    },
  },
  {
    slug: "offaly",
    name: "Offaly",
    aliases: ["Uíbh Fhailí"],
    province: "Leinster",
    legacyPrefix: "offaly",
    sources: {
      gaa: source(
        "wordpress-cards",
        "https://offaly.gaa.ie/clubs/",
        "Offaly GAA club directory",
      ),
      lgfa: pending("Official Offaly LGFA domain not yet identified."),
      camogie: pending("Official Offaly camogie domain not yet identified."),
    },
  },
  {
    slug: "roscommon",
    name: "Roscommon",
    aliases: ["Ros Comáin"],
    province: "Connacht",
    legacyPrefix: "roscommon",
    sources: {
      gaa: imported("Imported from the service Roscommon GAA register."),
      lgfa: imported("Imported from the service Roscommon LGFA register."),
      camogie: imported("Imported from the service camogie register."),
    },
  },
  {
    slug: "sligo",
    name: "Sligo",
    aliases: ["Sligeach"],
    province: "Connacht",
    legacyPrefix: "sligo",
    sources: {
      gaa: imported("Imported from the service Connacht GAA register."),
      lgfa: imported("Imported from the service Connacht LGFA register."),
      camogie: imported("Imported from the service camogie register."),
    },
  },
  {
    slug: "tipperary",
    name: "Tipperary",
    aliases: ["Tiobraid Árann"],
    province: "Munster",
    legacyPrefix: "tipperary",
    sources: {
      gaa: source(
        "wordpress-cards",
        "https://tipperary.gaa.ie/clubs/",
        "Tipperary GAA club directory",
      ),
      lgfa: pending("Official Tipperary LGFA domain not yet identified."),
      camogie: pending("Official Tipperary camogie domain not yet identified."),
    },
  },
  {
    slug: "tyrone",
    name: "Tyrone",
    aliases: ["Tír Eoghain"],
    province: "Ulster",
    legacyPrefix: "tyrone",
    sources: {
      gaa: source(
        "wordpress-cards",
        "https://tyronegaa.ie/clubs/",
        "Tyrone GAA club directory",
      ),
      lgfa: pending("Official Tyrone LGFA domain not yet identified."),
      camogie: pending("Official Tyrone camogie domain not yet identified."),
    },
  },
  {
    slug: "waterford",
    name: "Waterford",
    aliases: ["Port Láirge"],
    province: "Munster",
    legacyPrefix: "waterford",
    sources: {
      gaa: source(
        "sportlomo-grid",
        "https://www.waterfordgaa.ie/club-map/",
        "Waterford GAA club map",
      ),
      lgfa: pending("Official Waterford LGFA domain not yet identified."),
      camogie: pending("Official Waterford camogie domain not yet identified."),
    },
  },
  {
    slug: "westmeath",
    name: "Westmeath",
    aliases: ["An Iarmhí"],
    province: "Leinster",
    legacyPrefix: "westmeath",
    sources: {
      gaa: source(
        "wordpress-cards",
        "https://westmeathgaa.ie/clubs/",
        "Westmeath GAA club directory",
      ),
      lgfa: pending("Official Westmeath LGFA domain not yet identified."),
      camogie: pending("Official Westmeath camogie domain not yet identified."),
    },
  },
  {
    slug: "wexford",
    name: "Wexford",
    aliases: ["Loch Garman"],
    province: "Leinster",
    legacyPrefix: "wexford",
    sources: {
      gaa: source(
        "wp-image-filenames",
        "https://wexfordgaa.ie/clubs/",
        "Wexford GAA club directory",
        {
          pathIncludes: "/2022/09/",
          extraClubs: [
            {
              name: "Clonee",
              url: "https://wexfordgaa.ie/wp-content/uploads/2023/02/Clonee-1.png",
            },
            {
              name: "Naomh Eanna",
              url: "https://wexfordgaa.ie/wp-content/uploads/jet-form-builder/36e131af7d4e74aed508a7b6c625f2de/2023/03/Naomh-Eanna.png",
            },
            {
              name: "Rapparees Starlights",
              url: "https://wexfordgaa.ie/wp-content/uploads/2023/02/Rapparees-Starlights.png",
            },
            {
              name: "Shelmaliers",
              url: "https://wexfordgaa.ie/wp-content/uploads/2023/02/Shelmaliers.png",
            },
            {
              name: "St. Abbans Adamstown",
              url: "https://wexfordgaa.ie/wp-content/uploads/2023/02/St.-Abbans-Adamstown.png",
            },
            {
              name: "St. Johns Volunteers",
              url: "https://wexfordgaa.ie/wp-content/uploads/2023/02/St.-Johns-Volunteers.png",
            },
          ],
        },
      ),
      lgfa: pending("Official Wexford LGFA domain not yet identified."),
      camogie: pending("Official Wexford camogie domain not yet identified."),
    },
  },
  {
    slug: "wicklow",
    name: "Wicklow",
    aliases: ["Cill Mhantáin"],
    province: "Leinster",
    legacyPrefix: "wicklow",
    sources: {
      gaa: source(
        "wordpress-cards",
        "https://officialwicklowgaa.ie/clubs/",
        "Wicklow GAA club directory",
      ),
      lgfa: pending("Official Wicklow LGFA domain not yet identified."),
      camogie: pending("Official Wicklow camogie domain not yet identified."),
    },
  },
  {
    slug: "london",
    name: "London",
    aliases: ["Londain"],
    province: "Britain and overseas",
    legacyPrefix: "london",
    sources: {
      gaa: pending("London GAA club directory URL not yet identified."),
      lgfa: pending("Official London LGFA directory not yet identified."),
      camogie: pending("Official London camogie directory not yet identified."),
    },
  },
  {
    slug: "new-york",
    name: "New York",
    aliases: ["Nua-Eabhrac"],
    province: "Britain and overseas",
    legacyPrefix: "new-york",
    sources: {
      gaa: pending("New York GAA club directory URL not yet identified."),
      lgfa: pending("Official New York LGFA directory not yet identified."),
      camogie: pending(
        "Official New York camogie directory not yet identified.",
      ),
    },
  },
  {
    slug: "lancashire",
    name: "Lancashire",
    aliases: [],
    province: "Britain and overseas",
    legacyPrefix: "lancashire",
    sources: {
      gaa: pending("Lancashire GAA club directory URL not yet identified."),
      lgfa: pending("Official Lancashire LGFA directory not yet identified."),
      camogie: pending(
        "Official Lancashire camogie directory not yet identified.",
      ),
    },
  },
  {
    slug: "warwickshire",
    name: "Warwickshire",
    aliases: [],
    province: "Britain and overseas",
    legacyPrefix: "warwickshire",
    sources: {
      gaa: pending("Warwickshire GAA club directory URL not yet identified."),
      lgfa: pending("Official Warwickshire LGFA directory not yet identified."),
      camogie: pending(
        "Official Warwickshire camogie directory not yet identified.",
      ),
    },
  },
];

const clubinfoMirrorSlugs = [
  "antrim",
  "armagh",
  "carlow",
  "cavan",
  "clare",
  "cork",
  "donegal",
  "down",
  "dublin",
  "fermanagh",
  "kildare",
  "kerry",
  "laois",
  "meath",
  "monaghan",
  "offaly",
  "tipperary",
  "tyrone",
  "waterford",
  "wexford",
  "westmeath",
  "wicklow",
];

for (const county of counties) {
  if (!clubinfoMirrorSlugs.includes(county.slug)) continue;
  county.mirrors = [
    {
      code: "gaa",
      id: "gaa-clubinfo",
      mirror: true,
      mirror: true,
      ...source(
        "clubinfo-crests",
        `https://www.clubinfo.ie/county/${county.slug}/`,
        `Clubinfo.ie ${county.name} club crest directory`,
        {
          skipDuplicates: true,
          note: "Third-party crest archive; duplicates of register entries are skipped.",
        },
      ),
    },
  ];
}

// Hurling-section crests whose club is already registered under a short name
// the duplicate check cannot see ("St Galls HC" beside "St Galls GAC").
const mirrorExcludes = {
  antrim: ["St Galls HC"],
  clare: ["Ruan HC", "Eire Og Ennis HC"],
  dublin: ["St Judes HC"],
  kildare: ["Naas HC"],
  meath: ["Trim HC"],
  offaly: ["Birr HC"],
  tipperary: ["Drom and Inch HC"],
  waterford: ["An Rinn HC"],
};
for (const county of counties) {
  const excluded = mirrorExcludes[county.slug];
  if (excluded && county.mirrors?.length) county.mirrors[0].exclude = excluded;
}

export const countyBySlug = new Map(
  counties.map((county) => [county.slug, county]),
);

export const configuredSources = () => [
  ...counties.flatMap((county) =>
    Object.entries(county.sources)
      .filter(([, entry]) => entry?.status === "ready")
      .map(([code, entry]) => ({ ...entry, county, code, id: code })),
  ),
  ...counties.flatMap((county) =>
    (county.mirrors ?? []).map((entry) => ({ ...entry, county })),
  ),
];
