import { BUILT_IN_SCHOOLS } from "@juviki/core/schools";
import type { JsonValue } from "@juviki/core/site-content/fields";
import { extraPageLink, LINK_TARGETS, schoolLink } from "@juviki/core/site-content/links";
import { parsePageForm, slugify } from "@juviki/core/site-content/pages";
import { parseSectionContent, sectionDef } from "@juviki/core/site-sections";
import { describe, expect, it, vi } from "vitest";

import { resolveLink, shownMenu } from "@/lib/site-links";

// Links to the other school's site depend on the address the visitor is on.
vi.mock("@tanstack/react-start/server", () => ({
  getRequest: () => new Request("http://localhost:8080/"),
  getRequestUrl: () => new URL("http://localhost:8080/"),
}));

const id = "0b0f6a4e-7c1d-4d7e-9a55-0123456789ab";
const text = (en: string) => ({ en, sw: en });
const empty = text("");
const pages = [{ id, slug: "uniform", title: text("Uniform"), is_published: true }];
const UNSAFE = ["javascript:alert(1)", " JavaScript:alert(1)", "data:text/html,x", "//evil.com"];

describe("links staff choose", () => {
  it("every offered target leads somewhere", () => {
    for (const t of LINK_TARGETS.school)
      expect(resolveLink(t.value, { site: "riverside", pages }), t.value).not.toBeNull();
    for (const t of LINK_TARGETS.group)
      expect(resolveLink(t.value, { site: "group", pages }), t.value).not.toBeNull();
  });

  it("only scrolls on the main page and goes back to it from other pages", () => {
    expect(resolveLink("site:why", { site: "group", pages, onMainPage: true })).toEqual({
      href: "#why",
    });
    expect(resolveLink("site:why", { site: "group", pages })).toMatchObject({
      route: { to: "/", hash: "why" },
    });
  });

  it("drops links to pages that are hidden or deleted, and entries left with nothing", () => {
    const child = { label: text("Uniform"), link: extraPageLink(id) };
    const menu = [
      { label: text("Home"), link: "site:home", children: [] },
      { label: text("More"), link: "", children: [child] },
    ];
    const labels = (known: typeof pages) =>
      shownMenu(menu, { site: "riverside", pages: known }).map((m) => m.label.en);
    expect(labels(pages)).toEqual(["Home", "More"]);
    expect(labels([])).toEqual(["Home"]);
  });

  it("drops links to schools that are hidden or deleted", () => {
    const link = schoolLink("riverside");
    const known = { site: "group", pages, schools: BUILT_IN_SCHOOLS };
    expect(resolveLink(link, known)).toMatchObject({
      route: { to: "/$school", params: { school: "riverside" } },
    });
    expect(resolveLink(schoolLink("mafinga"), known)).toBeNull();
    expect(resolveLink(link, { ...known, schools: [] })).toBeNull();
  });

  it("refuses unsafe links in menus and never shows them", () => {
    const menuWith = (link: string): JsonValue => ({
      menu: [{ label: text("x"), link, children: [] }],
      menuButton: { label: text("x"), link: "site:apply" },
    });
    const def = sectionDef("site.menu")!;
    expect(parseSectionContent(def, menuWith("https://example.com"))).not.toBeNull();
    for (const bad of [...UNSAFE, "site:why"]) {
      expect(parseSectionContent(def, menuWith(bad)), bad).toBeNull();
      expect(resolveLink(bad, { site: "riverside", pages }), bad).toBeNull();
    }
  });
});

describe("extra pages", () => {
  const form = (slug: string, buttonLink = "") => ({
    title: text("Uniform"),
    slug,
    lead: empty,
    description: empty,
    banner: "",
    blocks: [
      {
        heading: empty,
        body: empty,
        image: "",
        imageAlt: empty,
        layout: "right",
        buttonLabel: empty,
        buttonLink,
      },
    ],
  });

  it("makes addresses from titles", () => {
    expect(slugify("  Our School's Uniform & kit! ")).toBe("our-schools-uniform-kit");
    expect(slugify("???")).toBe("");
  });

  it("accepts a simple page and refuses bad addresses and unsafe buttons", () => {
    expect(parsePageForm("school", form("school-uniform"))?.slug).toBe("school-uniform");
    for (const bad of ["", "_preview", "a/b", "Caps", "-x"])
      expect(parsePageForm("school", form(bad)), bad).toBeNull();
    for (const bad of UNSAFE) expect(parsePageForm("school", form("ok", bad)), bad).toBeNull();
  });
});
