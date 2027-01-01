import { describe, expect, it } from "vitest";

import { applySiteSections, getSchoolSiteContent } from "@/content/school-site";
import { getSchool } from "@/lib/schools";
import { isSectionOn, SECTION_KEYS } from "@juviki/core/site-sections";

const school = getSchool("riverside")!;
const builtIn = getSchoolSiteContent(school);

describe("site sections", () => {
  it("shows every section until staff switch it off", () => {
    expect(isSectionOn({}, "home.gallery")).toBe(true);
    expect(isSectionOn({ "home.gallery": { enabled: false, content: null } }, "home.gallery")).toBe(
      false,
    );
  });

  it("keeps section keys unique", () => {
    expect(new Set(SECTION_KEYS).size).toBe(SECTION_KEYS.length);
  });

  it("keeps the built-in text when nothing is saved", () => {
    expect(applySiteSections(builtIn, {})).toEqual(builtIn);
  });

  it("applies saved wording and splits the welcome message into paragraphs", () => {
    const site = applySiteSections(builtIn, {
      "home.welcome": {
        enabled: true,
        content: {
          name: "Mwl. A",
          role_en: "Head",
          role_sw: "Mkuu",
          message_en: "One.\n\nTwo.",
          message_sw: "Moja.\n\nMbili.",
          sign_off_en: "",
          sign_off_sw: "",
        },
      },
      "home.stats": { enabled: true, content: { pupils: 1, teachers: 2, years: 3, pass_rate: 4 } },
    });
    expect(site.welcome.name).toBe("Mwl. A");
    expect(site.welcome.paragraphs).toEqual([
      { en: "One.", sw: "Moja." },
      { en: "Two.", sw: "Mbili." },
    ]);
    expect(site.stats.map((s) => s.value)).toEqual([1, 2, 3, 4]);
  });

  it("ignores saved wording in the wrong shape", () => {
    const site = applySiteSections(builtIn, {
      "site.contact": { enabled: true, content: { email: "not an email" } },
    });
    expect(site.contact).toEqual(builtIn.contact);
  });
});
