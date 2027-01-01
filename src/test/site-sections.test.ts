import { describe, expect, it } from "vitest";

import { GROUP_DEFAULTS } from "@juviki/core/site-content/group-defaults";
import { getSchoolDefaults } from "@juviki/core/site-content/school-defaults";
import {
  applySections,
  currentSectionContent,
  isSectionOn,
  parseSectionContent,
  SECTION_KEYS,
  sectionDef,
  SITE_SECTIONS,
} from "@juviki/core/site-sections";
import { getSchoolSiteContent } from "@/content/school-site";
import { getSchool } from "@/lib/schools";

const school = getSchool("riverside")!;
const defaults = getSchoolDefaults(school);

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

  it("describes the built-in content correctly, so every editor opens with valid values", () => {
    for (const def of SITE_SECTIONS.filter((d) => d.fields.length > 0)) {
      const source = def.scope === "group" ? GROUP_DEFAULTS : defaults;
      const current = currentSectionContent(def, source, {});
      expect(parseSectionContent(def, current), def.key).not.toBeNull();
    }
  });

  it("keeps the built-in content when nothing is saved", () => {
    expect(applySections(defaults, {}, "school")).toEqual(defaults);
  });

  it("applies saved content over the built-in version", () => {
    const programmes = [
      {
        image: "/media/riverside/assets/x.jpg",
        title: { en: "Nursery", sw: "Chekechea" },
        ages: { en: "3-5", sw: "3-5" },
        body: { en: "Play.", sw: "Michezo." },
      },
    ];
    const site = applySections(
      defaults,
      { "home.programmes": { enabled: true, content: { programmes } } },
      "school",
    );
    expect(site.programmes).toEqual(programmes);
    expect(site.features).toEqual(defaults.features);
  });

  it("ignores saved content that doesn't fit, and unsafe picture addresses", () => {
    const bad = {
      programmes: [
        {
          image: "javascript:alert(1)",
          title: { en: "x", sw: "x" },
          ages: { en: "x", sw: "x" },
          body: { en: "x", sw: "x" },
        },
      ],
    };
    expect(parseSectionContent(sectionDef("home.programmes")!, bad)).toBeNull();
    const site = applySections(
      defaults,
      { "home.programmes": { enabled: true, content: bad } },
      "school",
    );
    expect(site.programmes).toEqual(defaults.programmes);
  });

  it("reads content saved by the first portal release", () => {
    const site = applySections(
      defaults,
      {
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
        "home.stats": {
          enabled: true,
          content: { pupils: 1, teachers: 2, years: 3, pass_rate: 4 },
        },
      },
      "school",
    );
    expect(site.welcome.name).toBe("Mwl. A");
    expect(site.welcome.paragraphs).toEqual([
      { en: "One.", sw: "Moja." },
      { en: "Two.", sw: "Mbili." },
    ]);
    expect(site.stats.map((s) => s.value)).toEqual([1, 2, 3, 4]);
  });

  it("turns built-in picture names into real addresses", () => {
    const site = getSchoolSiteContent(school);
    expect(JSON.stringify(site)).not.toContain("builtin:");
  });
});
