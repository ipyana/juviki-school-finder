import {
  BUILT_IN_SCHOOLS,
  findSchool,
  listInWords,
  SCHOOL_COLORS,
  schoolOrigin,
  schoolTowns,
  type SchoolInfo,
} from "@juviki/core/schools";
import { emptyObject, type JsonValue } from "@juviki/core/site-content/fields";
import { getSchoolDefaults } from "@juviki/core/site-content/school-defaults";
import {
  isReservedSchoolSlug,
  NEW_SCHOOL_FIELDS,
  parseNewSchool,
  parseSchoolDetails,
} from "@juviki/core/site-content/school-form";
import {
  currentSectionContent,
  parseSectionContent,
  SITE_SECTIONS,
} from "@juviki/core/site-sections";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const text = (en: string) => ({ en, sw: `${en} (sw)` });
const form = (changes: { [key: string]: JsonValue } = {}): { [key: string]: JsonValue } => ({
  ...emptyObject(NEW_SCHOOL_FIELDS),
  name: "Mafinga Hills Pre and Primary School",
  shortName: "Mafinga Hills",
  slug: "mafinga",
  town: "Mafinga",
  region: "Iringa",
  phone: "+255700000001",
  email: "office@example.com",
  address: text("Near the market"),
  tagline: text("Learning with joy"),
  intro: text("A school for Mafinga."),
  color: "purple",
  ...changes,
});
const added: SchoolInfo = {
  ...parseNewSchool(form())!.details,
  slug: "mafinga",
  ownAddress: false,
};

describe("the first two schools", () => {
  it("keep their own phone numbers", () => {
    expect(findSchool(BUILT_IN_SCHOOLS, "riverside")?.phone).toBe("+255765408208");
    expect(findSchool(BUILT_IN_SCHOOLS, "juviki")?.phone).toBe("+255655408208");
  });
  it("keep the wording the main site had for them", () => {
    const towns = schoolTowns(BUILT_IN_SCHOOLS);
    expect(towns.join(" · ")).toBe("Mbeya · Makambako");
    expect(listInWords(towns)).toEqual({
      en: "Mbeya and Makambako",
      sw: "Mbeya na Makambako",
    });
  });
});

describe("adding a school", () => {
  it("accepts a complete form and refuses what would break its site", () => {
    expect(parseNewSchool(form())?.slug).toBe("mafinga");
    const bad: { [key: string]: JsonValue }[] = [
      { slug: "" },
      { slug: "Mafinga" },
      { slug: "a/b" },
      { slug: "x".repeat(31) },
      { name: "" },
      { phone: "" },
      { phone: "call me" },
      { email: "" },
      { color: "pink" },
      { tagline: { en: "Only English", sw: "" } },
    ];
    for (const change of bad)
      expect(parseNewSchool(form(change)), JSON.stringify(change)).toBeNull();
  });
  it("keeps the addresses the system uses for itself", () => {
    for (const slug of ["group", "portal", "www", "media", "share", "pages", "site-check"])
      expect(isReservedSchoolSlug(slug), slug).toBe(true);
    expect(isReservedSchoolSlug("mafinga")).toBe(false);
  });
  it("only takes photos from the library or the built-in ones", () => {
    const { email: _email, address: _address, ...details } = added;
    const parse = (imageRef: string) =>
      parseSchoolDetails({ ...(details as unknown as { [key: string]: JsonValue }), imageRef });
    expect(parse("/media/mafinga/library/a.jpg")).not.toBeNull();
    for (const bad of ["", "https://evil.example/x.jpg", "javascript:alert(1)"])
      expect(parse(bad), bad).toBeNull();
  });
  it("works at the main address until its own one is set up", () => {
    expect(schoolOrigin(added)).toBe("https://juvikischools.ac.tz");
    expect(schoolOrigin({ ...added, ownAddress: true })).toBe(
      "https://mafinga.juvikischools.ac.tz",
    );
  });
});

describe("a new school's site", () => {
  const defaults = getSchoolDefaults(added);
  it("opens every editor with valid values", () => {
    for (const def of SITE_SECTIONS.filter((d) => d.scope === "school" && d.fields.length > 0)) {
      const current = currentSectionContent(def, defaults, {});
      expect(parseSectionContent(def, current), def.key).not.toBeNull();
    }
  });
  it("claims nothing nobody has checked: no figures, quotes, news, or other schools' facts", () => {
    const { stats, testimonials, sampleNews, events, gallery } = defaults;
    expect([stats, testimonials, sampleNews, events, gallery].flat()).toEqual([]);
    const words = JSON.stringify(defaults);
    for (const other of ["Mbeya", "Makambako", "Riverside", "two pre-primary"])
      expect(words, other).not.toContain(other);
  });
});

it("every school colour has its tokens in the website's stylesheet", () => {
  const css = readFileSync("src/styles.css", "utf8");
  for (const color of Object.keys(SCHOOL_COLORS)) expect(css).toContain(`[data-color="${color}"]`);
});
