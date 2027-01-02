import { BUILT_IN_SCHOOLS, type SchoolInfo } from "@juviki/core/schools";
import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start/server", () => ({
  getRequest: () => new Request("https://juvikischools.ac.tz/"),
}));

import { sharePreviewMeta } from "@/lib/share-preview";

const added: SchoolInfo = {
  ...BUILT_IN_SCHOOLS[0]!,
  slug: "mafinga",
  name: "Mafinga Hills",
  town: "Mafinga",
  ownAddress: false,
};

const preview = (site: string, path: string, logo = "", schools = BUILT_IN_SCHOOLS) => {
  const meta = sharePreviewMeta({ site, schools, path, logo });
  return Object.fromEntries(meta.map((m) => [m.property ?? m.name, m.content]));
};
const card = (...args: Parameters<typeof preview>) => preview(...args)["og:image"];

describe("shared-link previews", () => {
  it("gives the card and page as full addresses, which preview crawlers need", () => {
    const meta = preview("riverside", "/riverside/about/");
    expect(meta["og:url"]).toBe("https://riverside.juvikischools.ac.tz/riverside/about");
    expect(meta["og:image"]).toBe(
      "https://riverside.juvikischools.ac.tz/share/riverside.jpg?v=crest",
    );
  });
  it("uses the main address for a school without its own", () => {
    const meta = preview("mafinga", "/mafinga", "", [...BUILT_IN_SCHOOLS, added]);
    expect(meta["og:url"]).toBe("https://juvikischools.ac.tz/mafinga");
    expect(meta["og:image"]).toMatch(/^https:\/\/juvikischools\.ac\.tz\/share\/mafinga\.jpg\?v=/);
  });
  it("changes the card's address when its logo or its words change", () => {
    const schools = [...BUILT_IN_SCHOOLS, added];
    const renamed = [...BUILT_IN_SCHOOLS, { ...added, name: "Mafinga Valley" }];
    expect(card("riverside", "/", "/media/riverside/a.png")).not.toBe(
      card("riverside", "/", "/media/riverside/b.png"),
    );
    expect(card("mafinga", "/", "", schools)).not.toBe(card("mafinga", "/", "", renamed));
    // The main site's card names the towns.
    expect(card("group", "/")).not.toBe(card("group", "/", "", schools));
  });
});
