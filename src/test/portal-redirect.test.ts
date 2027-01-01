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

  it("uses the portal on this computer when the site runs locally", () => {
    expect(portalRedirect(new URL("http://localhost:8080/staff"))).toBe("http://localhost:8081/");
  });

  it("leaves every other page alone", () => {
    expect(portalRedirect(new URL("https://juvikischools.ac.tz/riverside"))).toBeNull();
    expect(portalRedirect(new URL("https://juvikischools.ac.tz/staffroom-news"))).toBeNull();
  });
});
