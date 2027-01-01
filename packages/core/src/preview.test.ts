import { describe, expect, it } from "vitest";

import { EMPTY_CONTENT, type NewsItem, type SchoolContent } from "./cms-types";
import { previewSchoolContent } from "./preview";

const news = (id: string, published_on: string, is_published = true): NewsItem => ({
  id,
  title_en: id,
  title_sw: id,
  body_en: "",
  body_sw: "",
  published_on,
  is_published,
});

const all: SchoolContent = {
  ...EMPTY_CONTENT,
  news: [news("b", "2027-01-02"), news("secret", "2027-01-02", false), news("a", "2027-01-01")],
};

describe("previewSchoolContent", () => {
  it("leaves out other hidden items", () => {
    const shown = previewSchoolContent(all, { kind: "news", item: news("new", "2026-12-01") });
    expect(shown.news.map((n) => n.id)).toEqual(["b", "a", "new"]);
  });

  it("shows the edited item in its new place, even when it is hidden", () => {
    const item = { ...news("a", "2027-01-03", false), title_en: "Changed" };
    const shown = previewSchoolContent(all, { kind: "news", item });
    expect(shown.news.map((n) => n.title_en)).toEqual(["Changed", "b"]);
  });

  it("shows an edited section that is switched off and keeps the others", () => {
    const sections = {
      "home.hero": { enabled: false, content: null },
      "home.news": { enabled: false, content: null },
    };
    const shown = previewSchoolContent(
      { ...all, sections },
      { kind: "section", key: "home.hero", content: { title: "x" } },
    );
    expect(shown.sections).toEqual({
      "home.hero": { enabled: true, content: { title: "x" } },
      "home.news": { enabled: false, content: null },
    });
  });
});
