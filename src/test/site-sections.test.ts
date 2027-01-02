import { describe, expect, it } from "vitest";

import { safeWebUrl, type JsonValue } from "@juviki/core/site-content/fields";
import { GROUP_DEFAULTS } from "@juviki/core/site-content/group-defaults";
import { getSchoolDefaults } from "@juviki/core/site-content/school-defaults";
import {
  applySections,
  currentSectionContent,
  draftSectionContent,
  isSectionOn,
  parseSectionContent,
  SECTION_KEYS,
  sectionDef,
  SITE_SECTIONS,
  withContactPhone,
} from "@juviki/core/site-sections";
import { BUILT_IN_SCHOOLS } from "@juviki/core/schools";
import { getSchoolSiteContent } from "@/content/school-site";
import { toSchool } from "@/lib/schools";

const school = toSchool(BUILT_IN_SCHOOLS[0]!);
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

  it("uses the saved contact phone, and the school's own until there is one", () => {
    const def = sectionDef("site.contact")!;
    const { contact } = currentSectionContent(def, defaults, {}) as {
      contact: { [key: string]: JsonValue };
    };
    const { phone: _phone, ...older } = contact;
    const changed = { contact: { ...contact, phone: "+255700000000" } };
    expect(withContactPhone(school, changed).phone).toBe("+255700000000");
    for (const saved of [null, { contact: older }, { contact: { ...contact, phone: "" } }])
      expect(withContactPhone(school, saved).phone).toBe(school.phone);

    // Content and drafts from before the phone was added keep the rest of what staff wrote.
    const edited = { contact: { ...older, email: "new@example.com" } };
    const expected = { contact: { ...contact, email: "new@example.com" } };
    const sections = { "site.contact": { enabled: true, content: edited } };
    expect(currentSectionContent(def, defaults, sections)).toEqual(expected);
    expect(draftSectionContent(def, defaults, edited)).toEqual(expected);
    expect(parseSectionContent(def, { contact: { ...contact, phone: "" } })).toBeNull();
  });

  it("refuses links that could run code", () => {
    const def = sectionDef("site.contact")!;
    const saved = currentSectionContent(def, defaults, {});
    const withLink = (facebook: string) => ({
      ...saved,
      contact: {
        ...(saved["contact"] as object),
        social: { ...(saved["contact"] as { social: object }).social, facebook },
      },
    });
    for (const bad of [
      "javascript:alert(1)",
      "JavaScript:alert(1)",
      " javascript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "vbscript:msgbox(1)",
      "ftp://example.com",
    ]) {
      expect(parseSectionContent(def, withLink(bad)), bad).toBeNull();
      expect(safeWebUrl(bad), bad).toBe("");
    }
    expect(parseSectionContent(def, withLink("https://facebook.com/school"))).not.toBeNull();
    expect(parseSectionContent(def, withLink(""))).not.toBeNull();
    expect(safeWebUrl("https://wa.me/255700000000")).toBe("https://wa.me/255700000000");
  });
});
