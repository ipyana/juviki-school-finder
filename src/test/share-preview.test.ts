import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/site-host", () => ({
  siteOrigin: (site: string) => `https://${site}.juvikischools.ac.tz`,
}));

import { sharePreviewMeta } from "@/lib/share-preview";

const preview = (path: string, logo: string) => {
  const meta = sharePreviewMeta({ site: "riverside", siteName: "Riverside", path, logo });
  return Object.fromEntries(meta.map((m) => [m.property ?? m.name, m.content]));
};

describe("shared-link previews", () => {
  it("gives the card and page as full addresses, which preview crawlers need", () => {
    const meta = preview("/riverside/about/", "");
    expect(meta["og:url"]).toBe("https://riverside.juvikischools.ac.tz/riverside/about");
    expect(meta["og:image"]).toBe(
      "https://riverside.juvikischools.ac.tz/share/riverside.jpg?v=crest",
    );
  });
  it("changes the card's address when a new logo is uploaded", () => {
    expect(preview("/riverside", "/media/riverside/a.png")["og:image"]).not.toBe(
      preview("/riverside", "/media/riverside/b.png")["og:image"],
    );
  });
});
