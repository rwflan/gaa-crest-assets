/**
 * Curated club-name aliases.
 *
 * County directories publish short, Irish-language or file-derived names
 * ("Ballyhegan", "Beart", "Crossmaglen") while the external roster and match
 * reports use the club's full name ("Ballyhegan Davitts", "Burt",
 * "Crosmaglen Rangers"). Each entry below was verified by hand against the
 * club's own identity (Irish name, nickname, parish or crest text) before it
 * was added; the scrape merges them into the register so the results-service
 * resolver and the coverage report both see them.
 *
 * `name` is the registry asset name. Keep entries minimal: one alias per
 * verified alternate name, never a guess.
 */
export const aliasOverrides = [
  // Armagh: directory shorts and one file-derived spelling.
  {
    county: "armagh",
    code: "gaa",
    name: "Ballyhegan",
    aliases: ["Ballyhegan Davitts"],
  },
  {
    county: "armagh",
    code: "gaa",
    name: "Clady",
    aliases: ["Clady Sean South's"],
  },
  {
    county: "armagh",
    code: "gaa",
    name: "Dromintee",
    aliases: ["Dromintee St Patrick's"],
  },
  {
    county: "armagh",
    code: "gaa",
    name: "Forkhill",
    aliases: ["Forkhill Peadar Ó Doirnín"],
  },
  {
    county: "armagh",
    code: "gaa",
    name: "Granemore",
    aliases: ["Granemore St Mary's"],
  },
  {
    county: "armagh",
    code: "gaa",
    name: "Maghery Sean MacDiarmada GFC",
    aliases: ["Maghery Sean MacDermott's GAC"],
  },
  {
    county: "armagh",
    code: "gaa",
    name: "Mullaghbawn",
    aliases: ["Mullaghbawn Cuchullian's"],
  },
  {
    county: "armagh",
    code: "gaa",
    name: "Mullabrack GFC",
    aliases: ["Mullabrack O'Donovan Rossa"],
  },
  {
    county: "armagh",
    code: "gaa",
    name: "Tullysaran",
    aliases: ["Tullysaran O'Connell's"],
  },
  // Armagh renames keep their short directory name as well.
  {
    county: "armagh",
    code: "gaa",
    name: "Lurgan Clan na Gael",
    aliases: ["Clan na Gael"],
  },
  {
    county: "armagh",
    code: "gaa",
    name: "Poyntzpass Redmond O'Hanlon's",
    aliases: ["Poyntzpass"],
  },
  {
    county: "armagh",
    code: "gaa",
    name: "Silverbridge Harps",
    aliases: ["Silverbridge"],
  },
  {
    county: "armagh",
    code: "gaa",
    name: "Keady Michael Dwyer's",
    aliases: ["Keady"],
  },
  {
    county: "armagh",
    code: "gaa",
    name: "Crosmaglen Rangers",
    aliases: ["Crossmaglen"],
  },
  {
    county: "armagh",
    code: "gaa",
    name: "Derrynoose St Mochua's",
    aliases: ["Derrynoose"],
  },
  {
    county: "armagh",
    code: "gaa",
    name: "Middletown Eoghan Ruadh",
    aliases: ["Middletown"],
  },
  {
    county: "armagh",
    code: "gaa",
    name: "Grange St Colmcille's",
    aliases: ["Grange"],
  },
  // Antrim parish shorts.
  {
    county: "antrim",
    code: "gaa",
    name: "Cuchullains GAC",
    aliases: ["Dunloy Cuchullain's"],
  },
  {
    county: "antrim",
    code: "gaa",
    name: "Oisin CLG",
    aliases: ["Oisín Glenariff"],
  },
  // Antrim mirror guards: Irish names for already-registered clubs.
  {
    county: "antrim",
    code: "gaa",
    name: "McQuillan GAC",
    aliases: ["Mac Uilin Ballycastle"],
  },
  {
    county: "antrim",
    code: "gaa",
    name: "Naomh Eoin Belfast GFC",
    aliases: ["Naomh Eoin Beal Feirste"],
  },
  // Carlow town hurling club.
  {
    county: "carlow",
    code: "gaa",
    name: "Setanta Ceatharlach",
    aliases: ["Setanta"],
  },
  // Cavan parish short and nickname.
  {
    county: "cavan",
    code: "gaa",
    name: "Drumgoon Eire Og",
    aliases: ["Drumgoon"],
  },
  {
    county: "cavan",
    code: "gaa",
    name: "Mullahoran St Josephs",
    aliases: ["Mullahoran Dreadnoughts"],
  },
  // Cork Irish-language names.
  {
    county: "cork",
    code: "gaa",
    name: "Carraig na bhFear",
    aliases: ["Carrignavar"],
  },
  {
    county: "cork",
    code: "gaa",
    name: "Cill na Martra",
    aliases: ["Kilnamartyra"],
  },
  // Cork archive-only club (Ballynoe).
  {
    county: "cork",
    code: "gaa",
    name: "Erins Own HC Cork",
    aliases: ["Erin's Own", "Erin's Own Ballynoe"],
  },
  // Derry parish shorts (Clubinfo.ie publishes the full names).
  {
    county: "derry",
    code: "gaa",
    name: "St Colm's Ballinascreen GFC",
    aliases: ["Ballinascreen"],
  },
  {
    county: "derry",
    code: "gaa",
    name: "Ballinderry Shamrocks GFC",
    aliases: ["Ballinderry"],
  },
  {
    county: "derry",
    code: "gaa",
    name: "Banagher St Marys GFC",
    aliases: ["Banagher"],
  },
  {
    county: "derry",
    code: "gaa",
    name: "Bellaghy Wolfe Tones GFC",
    aliases: ["Bellaghy"],
  },
  {
    county: "derry",
    code: "gaa",
    name: "Claudy John Mitchel's GFC",
    aliases: ["Claudy"],
  },
  {
    county: "derry",
    code: "gaa",
    name: "Foreglen O'Briens GFC",
    aliases: ["Foreglen"],
  },
  {
    county: "derry",
    code: "gaa",
    name: "St Oliver Plunkett's Greenlough GFC",
    aliases: ["Greenlough"],
  },
  {
    county: "derry",
    code: "gaa",
    name: "Kilrea Pearses GFC",
    aliases: ["Kilrea"],
  },
  {
    county: "derry",
    code: "gaa",
    name: "Magherafelt O'Donovan Rossa GFC",
    aliases: ["Magherafelt"],
  },
  {
    county: "derry",
    code: "gaa",
    name: "Newbridge Sean O' Laoghaire GFC",
    aliases: ["Newbridge"],
  },
  {
    county: "derry",
    code: "gaa",
    name: "Slaughtneil Emmets GFC",
    aliases: ["Slaughtneil"],
  },
  {
    county: "derry",
    code: "gaa",
    name: "Swatragh Davitts GFC",
    aliases: ["Swatragh"],
  },
  {
    county: "derry",
    code: "gaa",
    name: "Erins Own Lavey GFC",
    aliases: ["Lavey"],
  },
  {
    county: "derry",
    code: "gaa",
    name: "Glen Watty Grahams GFC",
    aliases: ["Glen"],
  },
  // Donegal Irish name and hurling club.
  { county: "donegal", code: "gaa", name: "Beart", aliases: ["Burt"] },
  {
    county: "donegal",
    code: "gaa",
    name: "Setanta Iomána",
    aliases: ["Setanta"],
  },
  // Down town and Newry names.
  {
    county: "down",
    code: "gaa",
    name: "Warrenpoint Pheadair Naofa GFC",
    aliases: ["Warrenpoint"],
  },
  {
    county: "down",
    code: "gaa",
    name: "St John Bosco",
    aliases: ["Newry Bosco"],
  },
  {
    county: "down",
    code: "gaa",
    name: "Newry Mitchels",
    aliases: ["John Mitchel"],
  },
  // Dublin mirror guard: archive spelling without the síneadh fada.
  {
    county: "dublin",
    code: "gaa",
    name: "Craobh Chiaráin",
    aliases: ["Craobh Ciaran"],
  },
  // Dublin roster spellings (OCB is O'Connell Boys; O'Dywers a roster typo).
  {
    county: "dublin",
    code: "gaa",
    name: "St. Joseph's O'Connell Boys",
    aliases: ["St Joseph's/OCB Sherrif St-North Wall Dublin 1"],
  },
  {
    county: "dublin",
    code: "gaa",
    name: "Ballinteer St. Johns",
    aliases: ["Ballinteer Saint Johns Dublin 16"],
  },
  {
    county: "dublin",
    code: "gaa",
    name: "O'Dwyers",
    aliases: ["O'Dywers Balbriggan N. Co Dublin"],
  },
  // Kerry town club.
  {
    county: "kerry",
    code: "gaa",
    name: "St Pats Blennerville",
    aliases: ["St. Patrick's Blennerville"],
  },
  // Kerry bare name is the East Kerry hurling club, not Blennerville.
  {
    county: "kerry",
    code: "gaa",
    name: "St Pat’s East Kerry",
    aliases: ["St Patrick's"],
  },
  // Kildare Irish name.
  {
    county: "kildare",
    code: "gaa",
    name: "Kildangan",
    aliases: ["Cill Daingin"],
  },
  // Kilkenny parish.
  {
    county: "kilkenny",
    code: "gaa",
    name: "Fenians",
    aliases: ["Fenians Johnstown"],
  },
  // Kilkenny mirror guard: the Castlecomer club is already registered.
  {
    county: "kilkenny",
    code: "gaa",
    name: "Erins Own",
    aliases: ["Erins Own Castlecomer"],
  },
  // Laois parish.
  {
    county: "laois",
    code: "gaa",
    name: "St Lazerian’s Abbeyleix",
    aliases: ["Abbeyleix"],
  },
  // Limerick archive-only club.
  {
    county: "limerick",
    code: "gaa",
    name: "Blackrock Limerick HC",
    aliases: ["Blackrock"],
  },
  // Monaghan parish shorts.
  {
    county: "monaghan",
    code: "gaa",
    name: "Corduff",
    aliases: ["Corduff Gaels"],
  },
  {
    county: "monaghan",
    code: "gaa",
    name: "Cremartin",
    aliases: ["Cremartin Shamrocks"],
  },
  {
    county: "monaghan",
    code: "gaa",
    name: "Drumhowan",
    aliases: ["Drumhowan Geraldines"],
  },
  {
    county: "monaghan",
    code: "gaa",
    name: "Killanny",
    aliases: ["Killanny Geraldines"],
  },
  {
    county: "monaghan",
    code: "gaa",
    name: "Killeevan Sarsfields GAA",
    aliases: ["Killeevan"],
  },
  // Offaly parish and nickname (Seir Kieran play as Clareen).
  {
    county: "offaly",
    code: "gaa",
    name: "Ballyskenach / Killavilla",
    aliases: ["Ballyskenagh"],
  },
  { county: "offaly", code: "gaa", name: "Seir Kieran", aliases: ["Clareen"] },
  // Tipperary parish shorts.
  {
    county: "tipperary",
    code: "gaa",
    name: "CJ Kickhams Mullinahone",
    aliases: ["Mullinahone"],
  },
  {
    county: "tipperary",
    code: "gaa",
    name: "Templederry Kenyons",
    aliases: ["Templederry"],
  },
  // Tipperary mirror guard: the Annacarty hurling crest would duplicate this.
  {
    county: "tipperary",
    code: "gaa",
    name: "Eire Óg Annacarthy Donohill",
    aliases: ["Eire Og Annacarty"],
  },
  // Tyrone saint-name spelling and single-letter spelling.
  {
    county: "tyrone",
    code: "gaa",
    name: "Aghyaran Saint Davogs",
    aliases: ["Aghyaran St Davog's"],
  },
  {
    county: "tyrone",
    code: "gaa",
    name: "Eskra Emmetts",
    aliases: ["Eskra Emmets"],
  },
  // Waterford Irish names, a short and a roster typo (Afane for Affane).
  {
    county: "waterford",
    code: "gaa",
    name: "Mt Melleray",
    aliases: ["Mount Melleray"],
  },
  {
    county: "waterford",
    code: "gaa",
    name: "An Rinn",
    aliases: ["Rinn Ó gCuanach"],
  },
  {
    county: "waterford",
    code: "gaa",
    name: "An Rinn GFC",
    aliases: ["Rinn Ó gCuanach"],
  },
  {
    county: "waterford",
    code: "gaa",
    name: "Cappoquin Affane",
    aliases: ["Afane Cappoquin"],
  },
  // Waterford Irish name: Déuglán Naofa is Ardmore (St Declan's).
  {
    county: "waterford",
    code: "gaa",
    name: "Deuglán Naofa",
    aliases: ["Ardmore"],
  },
  {
    county: "waterford",
    code: "gaa",
    name: "Colligan Emmetts",
    aliases: ["Colligan–Emmets"],
  },
  // Wexford parish shorts.
  {
    county: "wexford",
    code: "gaa",
    name: "St. Abbans Adamstown",
    aliases: ["Adamstown"],
  },
  {
    county: "wexford",
    code: "gaa",
    name: "Killanerin Ballyfad",
    aliases: ["Ballyfad"],
  },
  {
    county: "wexford",
    code: "gaa",
    name: "Fr. ORegans Craanford",
    aliases: ["Craanford"],
  },
  {
    county: "wexford",
    code: "gaa",
    name: "Gusserane",
    aliases: ["Gusserane O'Rahilly's"],
  },
  // Wexford directory transposes the saint's name (O'Hanarahans).
  {
    county: "wexford",
    code: "gaa",
    name: "Geraldine OHanarahans",
    aliases: ["Geraldine O'Hanrahans"],
  },
  {
    county: "wexford",
    code: "gaa",
    name: "Sarsfields Trans",
    aliases: ["Sarsfields"],
  },
  // Wicklow amalgamation parish and town name.
  {
    county: "wicklow",
    code: "gaa",
    name: "Shillelagh-Coolboy GAA",
    aliases: ["Shillelagh"],
  },
  {
    county: "wicklow",
    code: "gaa",
    name: "Newtown GAA",
    aliases: ["Newtownmountkennedy"],
  },
];

const key = (county, code, name) => `${county}/${code}/${name.toLowerCase()}`;
const index = new Map(
  aliasOverrides.map((entry) => [
    key(entry.county, entry.code, entry.name),
    entry.aliases,
  ]),
);

export const curatedAliasesFor = (county, code, name) =>
  index.get(key(county, code, name ?? "")) ?? [];
