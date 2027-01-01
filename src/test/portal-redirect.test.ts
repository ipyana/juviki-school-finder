import { portalRedirect } from "@/lib/portal-redirect";

vi.mock("@tanstack/react-start/server", () => ({
  getRequest: () => new Request("http://localhost/"),
}));

describe("portalRedirect", () => {
  it("sends the old staff pages to the portal", () => {
    expect(portalRedirect(new URL("https://juvikischools.ac.tz/auth"))).toBe(
      "https://portal.juvikischools.ac.tz/",
    );
    expect(portalRedirect(new URL("https://juvikischools.ac.tz/staff"))).toBe(
      "https://portal.juvikischools.ac.tz/",
    );
  });

  it("leaves every other page alone", () => {
    expect(portalRedirect(new URL("https://juvikischools.ac.tz/riverside"))).toBeNull();
    expect(portalRedirect(new URL("https://juvikischools.ac.tz/staffroom-news"))).toBeNull();
  });
});
